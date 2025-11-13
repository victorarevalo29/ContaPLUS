import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { TrendingUp, Receipt, Activity, Calendar } from 'lucide-react';
import api from '../services/apiClient.js';
import ActivityTimeline from '../components/ActivityTimeline.jsx';
import useCompany from '../hooks/useCompany.js';
import { usePreferences, useTranslation } from '../context/PreferencesContext.jsx';

const DashboardPage = () => {
  const [period, setPeriod] = useState('month');
  const { locale } = usePreferences();
  const { t } = useTranslation();
  const { data: company } = useCompany();

  const uiLocale = locale || 'es-PE';
  const currencyCode = company?.currency || 'PEN';

  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat(uiLocale, {
        style: 'currency',
        currency: currencyCode,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }),
    [currencyCode, uiLocale]
  );

  const percentFormatter = useMemo(
    () =>
      new Intl.NumberFormat(uiLocale, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
      }),
    [uiLocale]
  );

  const turnoverFormatter = useMemo(
    () =>
      new Intl.NumberFormat(uiLocale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }),
    [uiLocale]
  );

  const timeFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(uiLocale, {
        hour: '2-digit',
        minute: '2-digit'
      }),
    [uiLocale]
  );

  const toSentence = useCallback((value) => {
    if (typeof value !== 'string' || value.length === 0) return '';
    return value
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }, []);

  const summarizeActivity = useCallback(
    (row) => {
      const action = row?.action;
      const details = row?.details ?? {};
      const module = row?.module;
      const readableModule = module ? toSentence(module) : null;

      switch (action) {
        case 'REGISTER':
          return details?.companyName
            ? t('activity.summary.register', { company: details.companyName })
            : t('activity.summary.register.generic');
        case 'LOGIN':
          return t('activity.summary.login');
        case 'CREATE_USER':
          return details?.role
            ? t('activity.summary.createUser.role', { role: toSentence(details.role) })
            : t('activity.summary.createUser');
        case 'UPDATE_USER':
          return details?.role
            ? t('activity.summary.updateUser.role', { role: toSentence(details.role) })
            : t('activity.summary.updateUser');
        case 'ACTIVATE_USER':
          return t('activity.summary.activateUser');
        case 'DEACTIVATE_USER':
          return t('activity.summary.deactivateUser');
        case 'CREATE_PRODUCT':
          return t('activity.summary.createProduct');
        case 'UPDATE_PRODUCT':
          return t('activity.summary.updateProduct');
        case 'DELETE_PRODUCT':
          return t('activity.summary.deleteProduct');
        case 'CREATE_INVENTORY_ADJUSTMENT':
          return t('activity.summary.createAdjustment');
        case 'CREATE_PURCHASE':
          return t('activity.summary.createPurchase');
        case 'UPDATE_PURCHASE':
          return t('activity.summary.updatePurchase');
        case 'DELETE_PURCHASE':
          return t('activity.summary.deletePurchase');
        case 'CREATE_SALE':
          return t('activity.summary.createSale');
        case 'UPDATE_SALE':
          return t('activity.summary.updateSale');
        case 'DELETE_SALE':
          return t('activity.summary.deleteSale');
        case 'CREATE_JOURNAL_ENTRY':
          return t('activity.summary.createJournalEntry');
        case 'UPDATE_JOURNAL_ENTRY':
          return t('activity.summary.updateJournalEntry');
        case 'POST_JOURNAL_ENTRY':
          return t('activity.summary.postJournalEntry');
        case 'GENERATE_REPORT':
          return t('activity.summary.generateReport');
        default:
          if (action) {
            const base = toSentence(action);
            return readableModule
              ? t('activity.summary.genericAction', { action: base, module: readableModule })
              : t('activity.summary.generic', { action: base });
          }
          if (readableModule) {
            return t('activity.summary.genericModule', { module: readableModule });
          }
          return t('activity.summary.default');
      }
    },
    [t, toSentence]
  );

  const formatTime = useCallback(
    (value) => {
      if (!value) return '—';
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '—';
      return timeFormatter.format(date);
    },
    [timeFormatter]
  );

  const formatCurrency = useCallback(
    (value) => currencyFormatter.format(Number(value) || 0),
    [currencyFormatter]
  );

  const formatPercent = useCallback(
    (value) => `${percentFormatter.format(Number(value) || 0)}%`,
    [percentFormatter]
  );

  const formatTurnover = useCallback(
    (value) => `${turnoverFormatter.format(Number(value) || 0)} veces`,
    [turnoverFormatter]
  );

  const formatDeltaLabel = useCallback(
    (delta) => {
      if (typeof delta !== 'number' || Number.isNaN(delta)) {
        return 'Sin comparativo';
      }
      const sign = delta > 0 ? '+' : '';
      return `${sign}${percentFormatter.format(delta)}% vs periodo anterior`;
    },
    [percentFormatter]
  );

  const {
    data: kpis,
    isLoading: kpisLoading,
    isError: kpisError
  } = useQuery({
    queryKey: ['dashboard-kpis', period],
    queryFn: async () => {
      const { data } = await api.get('/analytics/kpi', { params: { period } });
      return data;
    },
    staleTime: 60 * 1000,
    keepPreviousData: true,
    retry: false
  });

  const kpiValues = useMemo(
    () => ({
      revenue: Number(kpis?.revenue ?? 0),
      revenueDelta: typeof kpis?.revenueDelta === 'number' ? kpis.revenueDelta : null,
      expenses: Number(kpis?.expenses ?? 0),
      expensesDelta: typeof kpis?.expensesDelta === 'number' ? kpis.expensesDelta : null,
      margin: typeof kpis?.margin === 'number' ? kpis.margin : 0,
      marginDelta: typeof kpis?.marginDelta === 'number' ? kpis.marginDelta : null,
      inventoryTurnover: typeof kpis?.inventoryTurnover === 'number' ? kpis.inventoryTurnover : 0,
      inventoryTurnoverDelta:
        typeof kpis?.inventoryTurnoverDelta === 'number' ? kpis.inventoryTurnoverDelta : null
    }),
    [kpis]
  );

  const hasKpiData = Boolean(kpis);

  const cards = useMemo(
    () => [
      {
        icon: TrendingUp,
        label: 'Ingresos del periodo',
        value: hasKpiData ? formatCurrency(kpiValues.revenue) : '—',
        delta: hasKpiData ? formatDeltaLabel(kpiValues.revenueDelta) : 'Sin datos'
      },
      {
        icon: Receipt,
        label: 'Gastos',
        value: hasKpiData ? formatCurrency(kpiValues.expenses) : '—',
        delta: hasKpiData ? formatDeltaLabel(kpiValues.expensesDelta) : 'Sin datos'
      },
      {
        icon: Activity,
        label: 'Margen operativo',
        value: hasKpiData ? formatPercent(kpiValues.margin) : '—',
        delta: hasKpiData ? formatDeltaLabel(kpiValues.marginDelta) : 'Sin datos'
      },
      {
        icon: Calendar,
        label: 'Rotación de inventario',
        value: hasKpiData ? formatTurnover(kpiValues.inventoryTurnover) : '—',
        delta: hasKpiData ? formatDeltaLabel(kpiValues.inventoryTurnoverDelta) : 'Sin datos'
      }
    ],
    [formatCurrency, formatDeltaLabel, formatPercent, formatTurnover, hasKpiData, kpiValues]
  );

  const { data: activityRaw } = useQuery({
    queryKey: ['dashboard-activity'],
    queryFn: async () => {
      try {
        const { data } = await api.get('/activity', { params: { limit: 6 } });
        if (Array.isArray(data)) return data;
        if (Array.isArray(data?.results)) return data.results;
        if (Array.isArray(data?.records)) return data.records;
        return [];
      } catch (error) {
        if (error?.response?.status === 403) {
          return [];
        }
        throw error;
      }
    },
    staleTime: 60 * 1000,
    retry: false
  });

  const activityEvents = useMemo(() => {
    if (!Array.isArray(activityRaw)) return [];
    return activityRaw.slice(0, 6).map((item, index) => {
      const time = formatTime(item.timestamp || item.createdAt);
      const actor = item?.user?.name || item?.user?.email || t('generic.system');
      const moduleLabel = toSentence(item?.module);
      const description = [actor, moduleLabel].filter(Boolean).join(' · ');
      const id =
        item?.id ||
        (typeof item?._id === 'string'
          ? item._id
          : item?._id?.toString?.() || `${item?.action || 'event'}-${index}`);

      return {
        id,
        time,
        title: summarizeActivity(item),
        description
      };
    });
  }, [activityRaw, formatTime, summarizeActivity, t, toSentence]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-white">Panel de control</h1>
          <p className="text-sm text-slate-400">Resumen financiero y operativo en un vistazo.</p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-slate-900/80 p-1">
          {[
            { key: 'week', label: 'Semana' },
            { key: 'month', label: 'Mes' },
            { key: 'quarter', label: 'Trimestre' }
          ].map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setPeriod(option.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                option.key === period
                  ? 'bg-[var(--accent)] text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <motion.div
            key={card.label}
            whileHover={{ translateY: -3 }}
            className="rounded-[28px] border border-white/10 bg-slate-900/70 p-5 shadow-inner shadow-emerald-500/10"
          >
            <card.icon className="h-5 w-5 text-[var(--accent)]" aria-hidden="true" />
            <p className="mt-4 text-xs uppercase tracking-wide text-slate-400">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold text-white">{card.value}</p>
            <p className="text-xs text-slate-500">{card.delta}</p>
          </motion.div>
        ))}
      </div>

      {kpisError && (
        <div className="rounded-3xl border border-rose-500/20 bg-rose-900/20 p-4 text-sm text-rose-200">
          No fue posible cargar los indicadores del periodo.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[32px] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-emerald-500/10"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-white">Flujo de ingresos vs egresos</h2>
              <p className="text-xs text-slate-400">Comparativo acumulado del periodo seleccionado.</p>
            </div>
            <button
              type="button"
              className="rounded-full border border-white/10 px-4 py-2 text-xs text-slate-300 transition hover:border-white/20 hover:text-white"
            >
              Exportar CSV
            </button>
          </div>
          <div className="mt-6 h-64 rounded-3xl border border-white/5 bg-gradient-to-br from-slate-900/80 via-slate-900/40 to-slate-900/80">
            {hasKpiData ? (
              <div className="flex h-full flex-col justify-center gap-4 px-6 text-sm">
                <div className="flex items-center justify-between text-slate-300">
                  <span>Ingresos</span>
                  <span className="font-semibold text-emerald-300">{formatCurrency(kpiValues.revenue)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>Egresos</span>
                  <span className="font-semibold text-rose-300">{formatCurrency(kpiValues.expenses)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Margen</span>
                  <span className="font-semibold text-slate-100">{formatPercent(kpiValues.margin)}</span>
                </div>
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                {kpisLoading ? 'Cargando indicadores…' : 'Sin datos disponibles'}
              </div>
            )}
          </div>
        </motion.div>

        <ActivityTimeline events={activityEvents} />
      </div>
    </div>
  );
};

export default DashboardPage;
