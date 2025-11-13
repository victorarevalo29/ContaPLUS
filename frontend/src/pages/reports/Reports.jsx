import { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText, Download } from 'lucide-react';
import html2pdf from 'html2pdf.js';
import api from '../../services/apiClient.js';
import DataTable from '../../components/DataTable.jsx';

const sections = [
  { key: 'trial', label: 'Balance de comprobación' },
  { key: 'income', label: 'Estado de resultados' },
  { key: 'balance', label: 'Balance general' }
];

const formatCurrency = (value) => {
  if (typeof value !== 'number' || Number.isNaN(value)) return 'S/ 0.00';
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

const formatPercent = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return `${new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  }).format(value)} %`;
};

const formatDecimal = (value) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};

const reportConfig = {
  trial: {
    endpoint: 'trial-balance',
    params: ({ to }) => ({ date: to }),
    columns: [
      { key: 'code', title: 'Código' },
      { key: 'name', title: 'Cuenta' },
      { key: 'debit', title: 'Debe', render: (value) => formatCurrency(value) },
      { key: 'credit', title: 'Haber', render: (value) => formatCurrency(value) },
      { key: 'balance', title: 'Saldo', render: (value) => formatCurrency(value) },
      {
        key: 'balanceType',
        title: 'Naturaleza',
        render: (value) => (value === 'deudor' ? 'Deudor' : value === 'acreedor' ? 'Acreedor' : '—')
      }
    ],
    transform: (response) => {
      const safeRows = Array.isArray(response?.rows) ? response.rows : [];
      return {
        rows: safeRows.map((row) => ({
          id: row.accountId,
          code: row.code,
          name: row.name,
          debit: row.debit,
          credit: row.credit,
          balance: row.balance,
          balanceType: row.balanceType
        })),
        meta: {
          totals: {
            debit: response?.totals?.debit ?? 0,
            credit: response?.totals?.credit ?? 0,
            balanceDebit: response?.totals?.balanceDebit ?? 0,
            balanceCredit: response?.totals?.balanceCredit ?? 0
          }
        }
      };
    },
    summary: (meta) => [
      { label: 'Total debe', value: formatCurrency(meta?.totals?.debit ?? 0) },
      { label: 'Total haber', value: formatCurrency(meta?.totals?.credit ?? 0) },
      { label: 'Saldo deudor', value: formatCurrency(meta?.totals?.balanceDebit ?? 0) },
      { label: 'Saldo acreedor', value: formatCurrency(meta?.totals?.balanceCredit ?? 0) }
    ],
  initialData: { rows: [], meta: { totals: { debit: 0, credit: 0, balanceDebit: 0, balanceCredit: 0 } } }
  },
  income: {
    endpoint: 'income-statement',
    params: ({ from, to }) => ({ start: from, end: to }),
    columns: [
      {
        key: 'name',
        title: 'Cuenta',
        render: (value, row) => `${row.code ? `${row.code} · ` : ''}${value}`
      },
      { key: 'category', title: 'Categoría' },
      { key: 'amount', title: 'Monto', render: (value) => formatCurrency(value) }
    ],
    transform: (response) => {
      const incomeRows = Array.isArray(response?.income)
        ? response.income.map((item) => ({
          id: `income-${item.accountId}`,
          code: item.code,
          name: item.name,
          category: 'Ingresos',
          amount: item.amount
        }))
        : [];

      const expenseRows = Array.isArray(response?.expenses)
        ? response.expenses.map((item) => ({
          id: `expense-${item.accountId}`,
          code: item.code,
          name: item.name,
          category: 'Gastos',
          amount: item.amount
        }))
        : [];

      const summaryRows = [
        {
          id: 'total-income',
          code: '',
          name: 'Total ingresos',
          category: 'Resumen',
          amount: response?.totalIncome ?? 0
        },
        {
          id: 'total-expense',
          code: '',
          name: 'Total gastos',
          category: 'Resumen',
          amount: response?.totalExpense ?? 0
        },
        {
          id: 'net-income',
          code: '',
          name: 'Resultado neto',
          category: 'Resultado',
          amount: response?.netIncome ?? 0
        }
      ];

      return {
        rows: [...incomeRows, ...expenseRows, ...summaryRows],
        meta: {
          totalIncome: response?.totalIncome ?? 0,
          totalExpense: response?.totalExpense ?? 0,
          netIncome: response?.netIncome ?? 0,
          supplementary: response?.supplementary ?? null
        }
      };
    },
    summary: (meta) => {
      const supplementary = meta?.supplementary;
      return [
        { label: 'Total ingresos', value: formatCurrency(meta?.totalIncome ?? 0) },
        { label: 'Total gastos', value: formatCurrency(meta?.totalExpense ?? 0) },
        {
          label: 'Resultado neto',
          value: formatCurrency(meta?.netIncome ?? 0),
          highlight: true
        },
        supplementary
          ? { label: 'Margen neto', value: formatPercent(supplementary.grossMarginPercent) }
          : null,
        supplementary
          ? { label: 'Gastos/Ingresos', value: formatPercent(supplementary.expenseToIncomePercent) }
          : null,
        supplementary?.endingInventory
          ? {
              label: 'Inventario final',
              value: formatCurrency(supplementary.endingInventory.totalValue ?? 0)
            }
          : null
      ].filter(Boolean);
    },
    initialData: {
      rows: [],
      meta: { totalIncome: 0, totalExpense: 0, netIncome: 0, supplementary: null }
    }
  },
  balance: {
    endpoint: 'balance-sheet',
    params: ({ to }) => ({ date: to }),
    columns: [
      {
        key: 'name',
        title: 'Cuenta',
        render: (value, row) => `${row.code ? `${row.code} · ` : ''}${value}`
      },
      { key: 'group', title: 'Grupo' },
      { key: 'balance', title: 'Saldo', render: (value) => formatCurrency(value) }
    ],
    transform: (response) => {
      const toRows = (list, group) => (Array.isArray(list) ? list : []).map((item) => ({
        id: `${group}-${item.accountId}`,
        code: item.code,
        name: item.name,
        group,
        balance: item.balance
      }));

      const summaryRows = [
        {
          id: 'total-assets',
          code: '',
          name: 'Total activos',
          group: 'Resumen',
          balance: response?.totalAssets ?? 0
        },
        {
          id: 'total-liabilities',
          code: '',
          name: 'Total pasivos',
          group: 'Resumen',
          balance: response?.totalLiabilities ?? 0
        },
        {
          id: 'total-equity',
          code: '',
          name: 'Total patrimonio',
          group: 'Resumen',
          balance: response?.totalEquity ?? 0
        }
      ];

      return {
        rows: [
          ...toRows(response?.assets, 'Activos'),
          ...toRows(response?.liabilities, 'Pasivos'),
          ...toRows(response?.equity, 'Patrimonio'),
          ...summaryRows
        ],
        meta: {
          totalAssets: response?.totalAssets ?? 0,
          totalLiabilities: response?.totalLiabilities ?? 0,
          totalEquity: response?.totalEquity ?? 0,
          checks: response?.checks ?? null,
          supplementary: response?.supplementary ?? null
        }
      };
    },
    summary: (meta) => {
      const supplementary = meta?.supplementary;
      return [
        { label: 'Total activos', value: formatCurrency(meta?.totalAssets ?? 0) },
        { label: 'Total pasivos', value: formatCurrency(meta?.totalLiabilities ?? 0) },
        { label: 'Total patrimonio', value: formatCurrency(meta?.totalEquity ?? 0) },
        supplementary
          ? { label: 'Resultado del ejercicio', value: formatCurrency(supplementary.netIncome ?? 0) }
          : null,
        supplementary
          ? { label: 'Capital de trabajo', value: formatCurrency(supplementary.workingCapital ?? 0) }
          : null,
        supplementary
          ? { label: 'Inventario final', value: formatCurrency(supplementary.endingInventory?.totalValue ?? 0) }
          : null,
        supplementary
          ? { label: 'Razón corriente', value: formatDecimal(supplementary.currentRatio) }
          : null,
        supplementary
          ? { label: 'Razón ácida', value: formatDecimal(supplementary.quickRatio) }
          : null,
        meta?.checks
          ? {
              label: '¿Balanceado?',
              value: meta.checks.balanced
                ? 'Sí'
                : `${formatCurrency(meta.checks.difference)} de diferencia`
            }
          : null
      ].filter(Boolean);
    },
    initialData: {
      rows: [],
      meta: { totalAssets: 0, totalLiabilities: 0, totalEquity: 0, supplementary: null, checks: null }
    }
  }
};

const ReportsPage = () => {
  const [section, setSection] = useState('trial');
  const [range, setRange] = useState({ from: '2025-01-01', to: '2025-12-31' });
  const reportRef = useRef(null);

  const currentConfig = useMemo(() => reportConfig[section] ?? reportConfig.trial, [section]);

  const { data = currentConfig.initialData } = useQuery({
    queryKey: ['reports', section, range],
    queryFn: async () => {
      const params = currentConfig.params(range);
      const { data: response } = await api.get(`/reports/${currentConfig.endpoint}`, { params });
      return currentConfig.transform(response);
    },
    initialData: currentConfig.initialData
  });

  const summaryItems = useMemo(() => currentConfig.summary(data?.meta || {}), [currentConfig, data?.meta]);
  const supplementary = data?.meta?.supplementary;
  const suggestedEntries = section === 'income' ? supplementary?.inventoryAdjustments?.suggestedEntries ?? [] : [];

  const exportPdf = () => {
    if (!reportRef.current) return;
    html2pdf().set({ margin: 10, filename: `${section}-${Date.now()}.pdf` }).from(reportRef.current).save();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Reportes financieros</h1>
          <p className="text-xs text-slate-400">Genera reportes clave con filtros y exportación PDF.</p>
        </div>
        <div className="flex flex-wrap gap-2 rounded-full border border-white/10 bg-slate-900/70 p-1">
          {sections.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setSection(item.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                item.key === section ? 'bg-[var(--accent)] text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_auto]">
        <div className="rounded-[28px] border border-white/10 bg-slate-900/70 p-5">
          <p className="text-sm font-semibold text-white">Rango de fechas</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-xs text-slate-300">
              Desde
              <input
                type="date"
                value={range.from}
                onChange={(event) => setRange((prev) => ({ ...prev, from: event.target.value }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-sm text-white focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
            <label className="text-xs text-slate-300">
              Hasta
              <input
                type="date"
                value={range.to}
                onChange={(event) => setRange((prev) => ({ ...prev, to: event.target.value }))}
                className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2 text-sm text-white focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
          </div>
        </div>
        <button
          type="button"
          onClick={exportPdf}
          className="flex items-center justify-center gap-2 rounded-[28px] border border-white/10 bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500"
        >
          <Download className="h-4 w-4" />
          Exportar PDF
        </button>
      </div>

      <div ref={reportRef} className="space-y-4 rounded-[32px] border border-white/10 bg-slate-900/70 p-6">
        <div className="flex items-center gap-3">
          <FileText className="h-5 w-5 text-[var(--accent)]" />
          <div>
            <h2 className="text-xl font-semibold text-white">{sections.find((item) => item.key === section)?.label}</h2>
            <p className="text-xs text-slate-400">
              Periodo: {new Date(range.from).toLocaleDateString()} - {new Date(range.to).toLocaleDateString()}
            </p>
          </div>
        </div>
        <DataTable columns={currentConfig.columns} data={data.rows} total={data.rows?.length ?? 0} page={1} pageSize={20} />
        {section === 'income' && suggestedEntries.length > 0 && (
          <div className="rounded-3xl border border-emerald-500/20 bg-emerald-900/15 p-4 text-xs text-emerald-100">
            <p className="text-sm font-semibold text-white">Asientos sugeridos para inventario final</p>
            <ul className="mt-2 space-y-2">
              {suggestedEntries.map((entry) => (
                <li key={entry.reference} className="rounded-2xl border border-white/10 bg-slate-900/50 p-3">
                  <p className="text-xs font-semibold text-emerald-200">{entry.reference}</p>
                  <p className="mt-1 text-xs text-slate-200">
                    Debe: {entry.debitAccount?.code || '—'} · {entry.debitAccount?.name || '—'}
                  </p>
                  <p className="text-xs text-slate-200">
                    Haber: {entry.creditAccount?.code || '—'} · {entry.creditAccount?.name || '—'}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-white">Monto sugerido: {formatCurrency(entry.amount)}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        {summaryItems.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-3">
            {summaryItems.map((item) => (
              <div
                key={item.label}
                className={`rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-xs ${
                  item.highlight ? 'border-[var(--accent)]/50 text-white' : 'text-slate-300'
                }`}
              >
                <p className="uppercase tracking-wide text-[11px] text-slate-500">{item.label}</p>
                <p className="mt-1 text-sm font-semibold text-white">{item.value}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportsPage;
