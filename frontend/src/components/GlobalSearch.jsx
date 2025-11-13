import { useCallback, useEffect, useMemo, useRef, useState, cloneElement } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ArrowRight, History, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../services/apiClient.js';

const quickActions = [
  { label: 'Ir al Dashboard', href: '/dashboard' },
  { label: 'Registrar compra', href: '/purchases' },
  { label: 'Consultar kardex', href: '/inventory' },
  { label: 'Manual de ayuda', href: '/manual' }
];

const SAVED_QUERIES_KEY = 'contaplus_saved_queries';

const buildParams = (query) => {
  const trimmed = query.trim();
  if (!trimmed) {
    return {};
  }
  return { q: trimmed };
};

const useSavedQueries = () => {
  const [savedQueries, setSavedQueries] = useState([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(SAVED_QUERIES_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        setSavedQueries(parsed.filter((item) => typeof item === 'string'));
      }
    } catch (error) {
      // Ignored: fall back to empty history when parsing fails.
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SAVED_QUERIES_KEY, JSON.stringify(savedQueries.slice(0, 8)));
    } catch (error) {
      // Ignored: browsers may deny storage quota in private mode.
    }
  }, [savedQueries]);

  const rememberQuery = useCallback((value) => {
    const normalized = typeof value === 'string' ? value.trim() : '';
    if (!normalized) return;
    setSavedQueries((current) => {
      const next = [normalized, ...current.filter((item) => item !== normalized)];
      return next.slice(0, 8);
    });
  }, []);

  const clearQueries = useCallback(() => {
    setSavedQueries([]);
  }, []);

  return { savedQueries, rememberQuery, clearQueries };
};

const GlobalSearch = ({ children }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { savedQueries, rememberQuery, clearQueries } = useSavedQueries();

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('open-global-search', handler);
    return () => window.removeEventListener('open-global-search', handler);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isFetching, isError } = useQuery({
    queryKey: ['global-search', debouncedQuery],
    queryFn: async () => {
      const params = buildParams(debouncedQuery);
      const response = await api.get('/search', { params });
      return response.data;
    },
    enabled: open,
    staleTime: 60_000
  });

  const moduleOptions = useMemo(() => {
    const modules = Array.isArray(data?.modules) ? data.modules : [];
    const total = typeof data?.total === 'number' ? data.total : 0;
    const prepared = modules.map((module) => ({
      key: module.key,
      label: module.label,
      count: module.count || 0
    }));
    return [{ key: 'all', label: 'Todo', count: total }, ...prepared];
  }, [data?.modules, data?.total]);

  const currentModuleLabel = useMemo(() => {
    if (moduleFilter === 'all') return null;
    const current = moduleOptions.find((option) => option.key === moduleFilter);
    return current?.label ?? moduleFilter;
  }, [moduleFilter, moduleOptions]);

  const visibleItems = useMemo(() => {
    const items = Array.isArray(data?.results) ? data.results : [];
    if (moduleFilter === 'all') return items;
    return items.filter((item) => item.module === moduleFilter);
  }, [data?.results, moduleFilter]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex((current) => {
      if (!visibleItems.length) return 0;
      return Math.min(current, visibleItems.length - 1);
    });
  }, [visibleItems.length, open]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
  }, [debouncedQuery, moduleFilter, open]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setModuleFilter('all');
    setActiveIndex(0);
  }, []);

  const handleSelect = useCallback(
    (item) => {
      if (!item) return;
      rememberQuery(query || item.title);
      navigate(item.href);
      close();
    },
    [close, navigate, query, rememberQuery]
  );

  const handleOpenSavedQuery = useCallback((value) => {
    setModuleFilter('all');
    setQuery(value);
    setActiveIndex(0);
    inputRef.current?.focus();
  }, []);

  const onKeyDown = useCallback(
    (event) => {
      if (!open) return;
      if (visibleItems.length && event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % visibleItems.length);
      }
      if (visibleItems.length && event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) => (prev - 1 + visibleItems.length) % visibleItems.length);
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        if (visibleItems.length) {
          handleSelect(visibleItems[activeIndex]);
          return;
        }
        if (query.trim()) {
          rememberQuery(query);
          close();
        }
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
    },
    [activeIndex, close, handleSelect, open, query, rememberQuery, visibleItems]
  );

  useEffect(() => {
    if (!open) return;
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onKeyDown, open]);

  const statusMessage = useMemo(() => {
    if (isFetching) return 'Buscando resultados...';
    if (isError) return 'No fue posible recuperar los resultados. Inténtalo nuevamente.';
    if (!visibleItems.length) {
      if (moduleFilter !== 'all') {
        return currentModuleLabel
          ? `Sin coincidencias en ${currentModuleLabel}.`
          : 'Sin coincidencias en el módulo seleccionado.';
      }
      if (query.trim()) {
        return 'Sin coincidencias con la búsqueda ingresada.';
      }
      return 'Empieza escribiendo para encontrar módulos o documentos.';
    }
    return null;
  }, [currentModuleLabel, isError, isFetching, moduleFilter, query, visibleItems.length]);

  return (
    <>
      {children && cloneElement(children, { onClick: () => setOpen(true) })}
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[10000] flex items-start justify-center bg-slate-950/80 px-4 pt-24"
              role="dialog"
              aria-modal="true"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="w-full max-w-3xl rounded-[28px] border border-white/10 bg-slate-900/95 p-5 shadow-2xl shadow-emerald-500/10"
              >
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900 px-4 py-2 text-sm text-slate-300">
                  <Search className="h-4 w-4" />
                  <input
                    ref={inputRef}
                    autoFocus
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Buscar módulos, documentos o acciones"
                    className="flex-1 bg-transparent text-sm text-white outline-none"
                  />
                  {isFetching && <Loader2 className="h-4 w-4 animate-spin text-slate-500" />}
                  <button onClick={close} type="button" className="text-xs text-slate-500">Esc</button>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {moduleOptions.map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => {
                        setModuleFilter(option.key);
                        setActiveIndex(0);
                      }}
                      className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs transition ${
                        moduleFilter === option.key
                          ? 'border border-[var(--accent)]/60 bg-[var(--accent)]/20 text-[var(--accent)]'
                          : 'border border-white/10 text-slate-300 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <span>{option.label}</span>
                      <span className="rounded-full bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-200">{option.count}</span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
                  <div className="space-y-2">
                    <p className="text-xs uppercase tracking-wide text-slate-500">Resultados</p>
                    {statusMessage ? (
                      <div className="rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-6 text-sm text-slate-400">
                        {statusMessage}
                      </div>
                    ) : (
                      <ul className="space-y-1">
                        {visibleItems.map((item, index) => (
                          <li key={`${item.module}-${item.id}`}>
                            <button
                              type="button"
                              onClick={() => handleSelect(item)}
                              className={`flex w-full items-center justify-between rounded-2xl border border-transparent px-4 py-3 text-left text-sm transition ${
                                index === activeIndex
                                  ? 'border-[var(--accent)]/30 bg-[var(--accent)]/5 text-white'
                                  : 'text-slate-300 hover:border-white/10 hover:bg-white/5'
                              }`}
                            >
                              <div>
                                <p className="text-sm font-medium text-white">{item.title}</p>
                                <p className="text-xs text-slate-400">{item.subtitle || item.moduleLabel}</p>
                                <p className="mt-1 text-[11px] uppercase tracking-wide text-[var(--accent)]">{item.moduleLabel}</p>
                              </div>
                              <ArrowRight className="h-4 w-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-xs text-slate-400">
                      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Acciones rápidas</p>
                      <ul className="space-y-2">
                        {quickActions.map((action) => (
                          <li key={action.href}>
                            <button
                              type="button"
                              onClick={() => {
                                navigate(action.href);
                                close();
                              }}
                              className="w-full rounded-xl border border-white/10 px-3 py-2 text-left text-white transition hover:border-[var(--accent)]/40 hover:bg-[var(--accent)]/10"
                            >
                              {action.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-xs text-slate-400">
                      <div className="mb-3 flex items-center justify-between">
                        <p className="font-semibold uppercase tracking-wide text-slate-500">Consultas guardadas</p>
                        {savedQueries.length > 0 && (
                          <button
                            type="button"
                            onClick={clearQueries}
                            className="text-[11px] text-slate-400 underline-offset-2 hover:text-white hover:underline"
                          >
                            Limpiar
                          </button>
                        )}
                      </div>
                      {savedQueries.length ? (
                        <ul className="space-y-2">
                          {savedQueries.map((item) => (
                            <li key={item}>
                              <button
                                type="button"
                                onClick={() => handleOpenSavedQuery(item)}
                                className="flex w-full items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-left text-white transition hover:border-[var(--accent)]/40 hover:bg-[var(--accent)]/10"
                              >
                                <History className="h-3.5 w-3.5 text-[var(--accent)]" />
                                {item}
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] text-slate-500">Tus últimas búsquedas aparecerán aquí para un acceso rápido.</p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};

export default GlobalSearch;
