import { useEffect, useCallback, useRef, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command, Search, Bell, Menu, LogOut, ChevronDown, User, Settings as SettingsIcon } from 'lucide-react';
import GlobalSearch from '../GlobalSearch.jsx';
import useAuth from '../../hooks/useAuth.js';
import { clearSession } from '../../services/apiClient.js';
import { useToast } from '../Toast.jsx';
import { useTranslation } from '../../context/PreferencesContext.jsx';

const Navbar = ({ onToggleSidebar }) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handler = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        const openEvent = new CustomEvent('open-global-search');
        window.dispatchEvent(openEvent);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleLogout = useCallback(() => {
    clearSession();
    toast.success(t('navbar.sessionClosed'));
    navigate('/auth/login', { replace: true });
  }, [navigate, t, toast]);

  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  const toggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => !prev);
  }, []);

  const handleNavigate = useCallback(
    (path) => {
      closeMenu();
      navigate(path);
    },
    [closeMenu, navigate]
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const userInitials = (user?.name || 'CP')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

  const roleLabel = useMemo(() => {
    if (!user?.role) {
      return t('roles.default');
    }
    return t(`roles.${user.role}`, {}, user.role);
  }, [t, user?.role]);

  const displayName = user?.name || t('user.guest');
  const displayEmail = user?.email;

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b border-white/5 bg-slate-900/70 px-6 backdrop-blur">
      <button
        type="button"
        onClick={onToggleSidebar}
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-200 transition hover:border-white/20 hover:text-white lg:hidden"
        aria-label={t('navbar.toggleMenu')}
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="hidden items-center gap-2 text-sm text-slate-400 lg:flex">
        <Command className="h-4 w-4 text-[var(--accent)]" />
        {t('navbar.shortcutHint')}
      </div>
      <div className="relative ml-auto flex items-center gap-3">
        <GlobalSearch>
          <button
            type="button"
            className="hidden items-center gap-2 rounded-2xl border border-white/10 bg-slate-900 px-4 py-2 text-sm text-slate-300 transition hover:border-white/20 hover:text-white md:flex"
            aria-label={t('navbar.search')}
          >
            <Search className="h-4 w-4" />
            {t('navbar.search')}
            <span className="rounded-full border border-white/10 px-2 py-0.5 text-xs text-slate-500">Ctrl + K</span>
          </button>
        </GlobalSearch>
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-slate-900 text-slate-200 transition hover:border-white/20 hover:text-white"
          aria-label={t('navbar.notifications')}
        >
          <Bell className="h-5 w-5" />
        </button>
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={toggleMenu}
            className="flex h-10 items-center gap-3 rounded-2xl border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-100 transition hover:border-white/20 hover:text-white"
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
            aria-label={t('navbar.menuLabel')}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--accent)]/10 text-[var(--accent)]">
              {userInitials}
            </div>
            <div className="hidden flex-col leading-tight text-left sm:flex">
              <span className="font-semibold text-white">{displayName}</span>
              <span className="text-xs text-slate-400">{roleLabel}</span>
            </div>
            <ChevronDown className={`h-4 w-4 transition ${isMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isMenuOpen && (
            <div
              className="absolute right-0 top-full mt-2 w-60 overflow-hidden rounded-2xl border border-white/10 bg-slate-900/95 text-sm text-slate-200 shadow-xl backdrop-blur"
              role="menu"
              aria-label={t('navbar.menuLabel')}
            >
              <div className="border-b border-white/5 px-4 py-3">
                <p className="truncate text-xs uppercase tracking-wide text-slate-500">{t('navbar.activeSession')}</p>
                <p className="truncate text-sm font-semibold text-white">{displayName}</p>
                {displayEmail && <p className="truncate text-xs text-slate-400">{displayEmail}</p>}
              </div>
              <button
                type="button"
                onClick={() => handleNavigate('/settings?section=perfil')}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/5"
                role="menuitem"
              >
                <User className="h-4 w-4 text-[var(--accent)]" />
                {t('navbar.myProfile')}
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('/settings?section=preferencias')}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/5"
                role="menuitem"
              >
                <SettingsIcon className="h-4 w-4 text-[var(--accent)]" />
                {t('navbar.preferences')}
              </button>
              <button
                type="button"
                onClick={() => {
                  closeMenu();
                  handleLogout();
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-rose-300 transition hover:bg-white/5 hover:text-rose-200"
                role="menuitem"
              >
                <LogOut className="h-4 w-4" />
                {t('navbar.logout')}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
