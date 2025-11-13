import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { History, RefreshCw } from 'lucide-react';
import api from '../../services/apiClient.js';
import DataTable from '../../components/DataTable.jsx';
import { usePreferences, useTranslation } from '../../context/PreferencesContext.jsx';

const toSentence = (value) => {
  if (typeof value !== 'string' || value.length === 0) return '—';
  return value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const ActivityPage = () => {
  const { locale } = usePreferences();
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const limit = 10;

  const dateTimeFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale || 'es-PE', {
        dateStyle: 'medium',
        timeStyle: 'short'
      }),
    [locale]
  );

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
    [t]
  );

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['admin-activity', page],
    queryFn: async () => {
      const { data: response } = await api.get('/admin/activity', {
        params: { page, limit }
      });
      return response;
    },
    keepPreviousData: true,
    initialData: { results: [], total: 0, page: 1, limit }
  });

  const results = data?.results ?? [];
  const total = data?.total ?? 0;
  const pageSize = data?.limit ?? limit;

  const columns = useMemo(
    () => [
      {
        key: 'timestamp',
        title: t('activity.columns.date'),
        render: (value) => (value ? dateTimeFormatter.format(new Date(value)) : t('generic.none'))
      },
      {
        key: 'user',
        title: t('activity.columns.user'),
        render: (_, row) => row?.user?.name || row?.user?.email || t('generic.system')
      },
      {
        key: 'module',
        title: t('activity.columns.module'),
        render: (value) => (value ? toSentence(value) : t('generic.none'))
      },
      {
        key: 'summary',
        title: t('activity.columns.summary'),
        render: (_, row) => <span className="text-sm text-slate-200">{summarizeActivity(row)}</span>
      }
    ],
    [dateTimeFormatter, summarizeActivity, t]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-slate-900/80 text-[var(--accent)]">
            <History className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-white">{t('activity.title')}</h1>
            <p className="text-xs text-slate-400">{t('activity.subtitle')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          {t('activity.refresh')}
        </button>
      </div>

      {isError && (
        <div className="rounded-3xl border border-rose-500/30 bg-rose-900/20 p-4 text-sm text-rose-200">
          {t('activity.error')}
        </div>
      )}

      <DataTable
        columns={columns}
        data={results}
        total={total}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
      />
    </div>
  );
};

export default ActivityPage;
