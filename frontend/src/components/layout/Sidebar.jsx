import { NavLink } from 'react-router-dom';
import { useMemo } from 'react';
import {
  LayoutDashboard,
  Users,
  Boxes,
  BookOpen,
  ReceiptText,
  ShoppingBag,
  BarChart3,
  Settings,
  HelpCircle,
  FileSpreadsheet,
  Building2,
  History
} from 'lucide-react';
import useAuth from '../../hooks/useAuth.js';
import useCompany from '../../hooks/useCompany.js';
import { useTranslation } from '../../context/PreferencesContext.jsx';

const ADMIN_ROLES = ['Administrador', 'SuperAdmin'];

const links = [
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/admin/users', labelKey: 'nav.users', icon: Users, roles: ADMIN_ROLES },
  { to: '/admin/activity', labelKey: 'nav.activity', icon: History, roles: ADMIN_ROLES },
  { to: '/inventory', labelKey: 'nav.inventory', icon: Boxes },
  { to: '/accounts', labelKey: 'nav.accounts', icon: BookOpen },
  { to: '/journal', labelKey: 'nav.journal', icon: ReceiptText },
  { to: '/purchases', labelKey: 'nav.purchases', icon: ShoppingBag },
  { to: '/sales', labelKey: 'nav.sales', icon: BarChart3 },
  { to: '/suppliers', labelKey: 'nav.suppliers', icon: Building2 },
  { to: '/reports', labelKey: 'nav.reports', icon: FileSpreadsheet },
  { to: '/settings', labelKey: 'nav.settings', icon: Settings, roles: ADMIN_ROLES },
  { to: '/manual', labelKey: 'nav.manual', icon: HelpCircle }
];

const Sidebar = ({ collapsed, onSelect }) => {
  const { user } = useAuth();
  const { data: company } = useCompany();
  const { t } = useTranslation();
  const companyName = company?.companyName || 'ContaPlus';
  const companyLogo = company?.logoUrl;
  const companySubtitle = company?.currency
    ? t('sidebar.baseCurrency', { currency: company.currency })
    : t('sidebar.defaultSubtitle');
  const companyInitials = useMemo(() => {
    return companyName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join('');
  }, [companyName]);
  const allowedLinks = useMemo(
    () =>
      links.filter((link) => {
        if (!link.roles || link.roles.length === 0) return true;
        if (!user?.role) return false;
        return link.roles.includes(user.role);
      }),
    [user?.role]
  );

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-white/5 bg-slate-950 transition-transform duration-300 lg:translate-x-0 ${collapsed ? '-translate-x-full' : 'translate-x-0'}`}
      aria-label="Navegación principal"
    >
      <div className="flex items-center gap-3 px-6 py-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-slate-900">
          {companyLogo ? (
            <img
              src={companyLogo}
              alt={companyName}
              className="h-10 w-10 rounded-xl object-cover"
            />
          ) : (
            <span className="text-base font-semibold text-white">{companyInitials}</span>
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{companyName}</p>
          <span className="text-xs text-slate-400">{companySubtitle}</span>
        </div>
      </div>
      <nav className="flex-1 space-y-2 overflow-y-auto px-4 pb-4">
        {allowedLinks.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onSelect}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition ${
                isActive
                  ? 'bg-[var(--accent)]/15 text-white shadow-inner shadow-[var(--accent)]/25'
                  : 'text-slate-300 hover:bg-slate-900/30 hover:text-white'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{t(labelKey)}</span>
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/5 px-6 py-4 text-xs text-slate-500">
        {t('sidebar.systemStatus')}: <span className="text-[var(--accent)]">{t('sidebar.operational')}</span>
      </div>
    </aside>
  );
};

export default Sidebar;
