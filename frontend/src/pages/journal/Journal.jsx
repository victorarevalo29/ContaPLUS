import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { PlusCircle } from 'lucide-react';
import api from '../../services/apiClient.js';
import Modal from '../../components/Modal.jsx';
import JournalLinesEditor from '../../components/JournalLinesEditor.jsx';
import FormField from '../../components/FormField.jsx';
import DataTable from '../../components/DataTable.jsx';
import { useToast } from '../../components/Toast.jsx';
import useCompany from '../../hooks/useCompany.js';

const schema = yup.object({
  date: yup.string().required('Fecha requerida'),
  description: yup.string().required('Descripción obligatoria'),
  includeVat: yup.boolean().optional(),
  lines: yup
    .array()
    .of(
      yup.object({
        account: yup.string().required('Cuenta obligatoria'),
        description: yup.string().nullable(),
        debit: yup.number().min(0).required('Debe requerido'),
        credit: yup.number().min(0).required('Haber requerido')
      })
    )
    .min(2, 'Debe tener al menos dos líneas'),
  isBalanced: yup.boolean().oneOf([true], 'Debe ser un asiento balanceado')
});

const JournalPage = () => {
  const toast = useToast();
  const { data: company } = useCompany();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('journal');
  const [ledgerFilters, setLedgerFilters] = useState({
    accountId: 'all',
    from: '',
    to: ''
  });

  const { data = { entries: [], total: 0, page: 1, pageSize: 10 } } = useQuery({
    queryKey: ['journal'],
    queryFn: async () => {
      const { data: response } = await api.get('/journal');
      return response;
    },
    initialData: {
      entries: [
        {
          id: 'JV-2025-0001',
          date: '2025-10-01',
          description: 'Cierre de ventas septiembre',
          total: 18500
        }
      ],
      total: 1
    }
  });

  const { data: accountsData = [] } = useQuery({
    queryKey: ['accounts-flat'],
    queryFn: async () => {
      const { data: response } = await api.get('/accounts');
      return response;
    },
    initialData: [
      { id: 'acc-1', code: '10', name: 'Caja general', type: 'Activo' },
      { id: 'acc-2', code: '70', name: 'Ventas', type: 'Ingreso' }
    ]
  });

  const accounts = Array.isArray(accountsData) ? accountsData : [];

  const accountMap = useMemo(() => {
    const map = {};
    accounts.forEach((account) => {
      map[account.id] = account;
    });
    return map;
  }, [accounts]);

  const accountOptions = useMemo(
    () => [
      { value: 'all', label: 'Todas las cuentas' },
      ...accounts.map((account) => ({
        value: account.id,
        label: `${account.code} · ${account.name}`
      }))
    ],
    [accounts]
  );

  const vatDisplay = useMemo(() => {
    const percentage = Number(company?.vatPercentage ?? 0);
    if (!Number.isFinite(percentage) || percentage <= 0) {
      return null;
    }
    return Number.isInteger(percentage) ? percentage.toFixed(0) : percentage.toFixed(2);
  }, [company?.vatPercentage]);

  const vatLinesDefaults = useMemo(() => {
    const labelSuffix = vatDisplay ? ` (${vatDisplay}% IVA)` : '';
    return [
      {
        account: '',
        description: `IVA débito fiscal${labelSuffix}`,
        debit: 0,
        credit: 0,
        isVatLine: true,
        vatRole: 'debit'
      },
      {
        account: '',
        description: `IVA crédito fiscal${labelSuffix}`,
        debit: 0,
        credit: 0,
        isVatLine: true,
        vatRole: 'credit'
      }
    ];
  }, [vatDisplay]);

  const {
    data: ledgerData = { entries: [], total: { debit: 0, credit: 0 } },
    isFetching: ledgerLoading
  } = useQuery({
    queryKey: ['ledger', ledgerFilters],
    enabled: activeTab === 'ledger',
    queryFn: async () => {
      const params = new URLSearchParams();
      if (ledgerFilters.accountId && ledgerFilters.accountId !== 'all') {
        params.append('accountId', ledgerFilters.accountId);
      }
      if (ledgerFilters.from) {
        params.append('from', ledgerFilters.from);
      }
      if (ledgerFilters.to) {
        params.append('to', ledgerFilters.to);
      }
      const queryString = params.toString();
      const { data: response } = await api.get(`/ledger${queryString ? `?${queryString}` : ''}`);
      return response;
    }
  });

  const ledgerEntries = Array.isArray(ledgerData?.entries) ? ledgerData.entries : [];
  const ledgerTotals = {
    debit: Number(ledgerData?.total?.debit ?? 0),
    credit: Number(ledgerData?.total?.credit ?? 0)
  };
  const ledgerBalance = ledgerTotals.debit - ledgerTotals.credit;

  const ledgerSummary = useMemo(() => {
    if (ledgerEntries.length === 0) return [];
    const groups = new Map();
    ledgerEntries.forEach((entry) => {
      const key = entry.accountId || 'sin-cuenta';
      if (!groups.has(key)) {
        groups.set(key, {
          accountId: entry.accountId || null,
          debit: 0,
          credit: 0,
          balance: Number(entry.balanceAfter ?? 0)
        });
      }
      const bucket = groups.get(key);
      bucket.debit += Number(entry.debit || 0);
      bucket.credit += Number(entry.credit || 0);
      bucket.balance = Number(entry.balanceAfter ?? bucket.balance);
    });
    return Array.from(groups.entries())
      .map(([accountId, group]) => ({
        id: accountId,
        accountId,
        accountCode: accountMap[accountId]?.code ?? '--',
        accountName: accountMap[accountId]?.name ?? 'Cuenta no identificada',
        debit: group.debit,
        credit: group.credit,
        balance: group.balance
      }))
      .sort((a, b) => (a.accountCode || '').localeCompare(b.accountCode || ''));
  }, [ledgerEntries, accountMap]);

  const selectedAccountId = ledgerFilters.accountId !== 'all' ? ledgerFilters.accountId : null;
  const selectedAccount = selectedAccountId ? accountMap[selectedAccountId] : null;

  const formatCurrency = (value) => `S/ ${Number(value ?? 0).toFixed(2)}`;
  const formatDate = (value) => {
    if (!value) return '';
    if (typeof value === 'string') return value.slice(0, 10);
    try {
      return new Date(value).toISOString().slice(0, 10);
    } catch (error) {
      return '';
    }
  };

  const ledgerSummaryColumns = [
    {
      key: 'accountSummary',
      title: 'Cuenta',
      render: (_, row) => `${row.accountCode} · ${row.accountName}`
    },
    {
      key: 'debit',
      title: 'Total Debe',
      render: (value) => formatCurrency(value)
    },
    {
      key: 'credit',
      title: 'Total Haber',
      render: (value) => formatCurrency(value)
    },
    {
      key: 'balance',
      title: 'Saldo final',
      render: (value) => formatCurrency(value)
    }
  ];

  const ledgerDetailColumns = [
    {
      key: 'date',
      title: 'Fecha',
      render: (value) => formatDate(value)
    },
    {
      key: 'journalEntryId',
      title: 'Asiento',
      render: (value) => (value ? `#${String(value).slice(-6).toUpperCase()}` : '--')
    },
    {
      key: 'debit',
      title: 'Debe',
      render: (value) => formatCurrency(value)
    },
    {
      key: 'credit',
      title: 'Haber',
      render: (value) => formatCurrency(value)
    },
    {
      key: 'balanceAfter',
      title: 'Saldo',
      render: (value) => formatCurrency(value)
    }
  ];

  const updateLedgerFilter = (field, value) => {
    setLedgerFilters((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const resetLedgerFilters = () => {
    setLedgerFilters({ accountId: 'all', from: '', to: '' });
  };

  const { control, handleSubmit, reset, setValue, formState, watch, getValues } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      description: '',
      includeVat: false,
      lines: [
        { account: '', description: '', debit: 0, credit: 0 },
        { account: '', description: '', debit: 0, credit: 0 }
      ],
      isBalanced: true
    }
  });

  const includeVat = watch('includeVat');

  useEffect(() => {
    const currentLines = getValues('lines') || [];
    const hasVatLines = currentLines.some((line) => line?.isVatLine);
    if (includeVat && hasVatLines) {
      let changed = false;
      const syncedLines = currentLines.map((line) => {
        if (!line?.isVatLine) {
          return line;
        }
        const match = vatLinesDefaults.find((item) => item.vatRole === line.vatRole);
        if (!match) {
          return line;
        }
        if (line.description === match.description) {
          return line;
        }
        changed = true;
        return {
          ...line,
          description: match.description
        };
      });
      if (changed) {
        setValue('lines', syncedLines, { shouldDirty: true, shouldValidate: true });
        return;
      }
    }
    if (includeVat && !hasVatLines) {
      setValue('lines', [...currentLines, ...vatLinesDefaults], { shouldDirty: true, shouldValidate: true });
    } else if (!includeVat && hasVatLines) {
      setValue(
        'lines',
        currentLines.filter((line) => !line?.isVatLine),
        { shouldDirty: true, shouldValidate: true }
      );
    }
  }, [includeVat, getValues, setValue, vatLinesDefaults]);

  const mutation = useMutation({
    mutationFn: async (values) =>
      api.post('/journal', {
        date: values.date,
        description: values.description,
        lines: values.lines.map((line) => ({
          accountId: line.account,
          description: line.description,
          debit: Number(line.debit || 0),
          credit: Number(line.credit || 0)
        }))
      }),
    onSuccess: () => {
      toast.success('Asiento creado');
      setModalOpen(false);
      reset();
      queryClient.invalidateQueries({ queryKey: ['journal'] });
      queryClient.invalidateQueries({ queryKey: ['ledger'] });
    },
    onError: () => toast.error('No fue posible registrar el asiento')
  });

  const onSubmit = (values) => mutation.mutate(values);

  const entries = data?.entries ?? [];
  const totalEntries = data?.total ?? entries.length;

  const columns = [
    { key: 'id', title: 'Número' },
    { key: 'date', title: 'Fecha' },
    { key: 'description', title: 'Descripción' },
    {
      key: 'total',
      title: 'Total',
      render: (value) => `S/ ${Number(value).toFixed(2)}`
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-4">
          <div>
            <h1 className="text-2xl font-semibold text-white">Libro contable</h1>
            <p className="text-xs text-slate-400">Registra asientos o revisa el mayor acumulado por cuenta.</p>
          </div>
          <div className="inline-flex rounded-full border border-white/10 bg-slate-900/70 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('journal')}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                activeTab === 'journal'
                  ? 'bg-[var(--accent)] text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Diario
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ledger')}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                activeTab === 'ledger'
                  ? 'bg-[var(--accent)] text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Mayorizacion
            </button>
          </div>
        </div>
        {activeTab === 'journal' && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500"
          >
            <PlusCircle className="h-4 w-4" />
            Nuevo asiento
          </button>
        )}
      </div>

      {activeTab === 'journal' ? (
        <>
          <DataTable columns={columns} data={entries} total={totalEntries} page={1} pageSize={10} />

          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Nuevo asiento contable"
            description="Registra débitos y créditos en tu diario."
            footer={[
              <button
                key="cancel"
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:border-white/20 hover:text-white"
              >
                Cancelar
              </button>,
              <button
                key="save"
                type="button"
                onClick={handleSubmit(onSubmit)}
                className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500"
              >
                Guardar asiento
              </button>
            ]}
          >
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <FormField control={control} name="date" label="Fecha" type="date" />
                <FormField control={control} name="description" label="Descripción" />
              </div>
              <Controller
                control={control}
                name="includeVat"
                render={({ field }) => {
                  const isActive = Boolean(field.value);
                  return (
                    <div className="flex flex-col gap-3 rounded-[28px] border border-white/10 bg-slate-900/70 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-slate-200">¿Agregar líneas de IVA?</p>
                          <p className="text-xs text-slate-400">
                            Se añadirán líneas para registrar IVA débito y crédito
                            {vatDisplay ? ` (${vatDisplay}% configurado)` : ''}.
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isActive}
                          onClick={() => field.onChange(!isActive)}
                          className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${
                            isActive ? 'bg-[var(--accent)]' : 'bg-slate-700'
                          }`}
                        >
                          <span
                            className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-slate-950 transition ${
                              isActive ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                      {isActive && (
                        <p className="text-[11px] text-slate-500">
                          Las líneas de IVA se agregan al final del asiento. Completa las cuentas y montos antes de guardar.
                        </p>
                      )}
                    </div>
                  );
                }}
              />
              <JournalLinesEditor control={control} setValue={setValue} accounts={accounts} />
              {formState.errors.isBalanced && (
                <p className="text-xs text-rose-400">{formState.errors.isBalanced.message}</p>
              )}
            </div>
          </Modal>
        </>
      ) : (
        <div className="space-y-6">
          <div className="rounded-[28px] border border-white/10 bg-slate-900/70 p-5">
            <div className="grid gap-4 md:grid-cols-4">
              <label className="space-y-1 text-xs text-slate-400">
                Cuenta
                <select
                  value={ledgerFilters.accountId}
                  onChange={(event) => updateLedgerFilter('accountId', event.target.value)}
                  className="h-10 w-full rounded-full border border-white/10 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none transition focus:border-[var(--accent)]/60"
                >
                  {accountOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs text-slate-400">
                Desde
                <input
                  type="date"
                  value={ledgerFilters.from}
                  onChange={(event) => updateLedgerFilter('from', event.target.value)}
                  className="h-10 w-full rounded-full border border-white/10 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none transition focus:border-[var(--accent)]/60"
                />
              </label>
              <label className="space-y-1 text-xs text-slate-400">
                Hasta
                <input
                  type="date"
                  value={ledgerFilters.to}
                  onChange={(event) => updateLedgerFilter('to', event.target.value)}
                  className="h-10 w-full rounded-full border border-white/10 bg-slate-950/60 px-3 text-sm text-slate-100 outline-none transition focus:border-[var(--accent)]/60"
                />
              </label>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={resetLedgerFilters}
                  className="w-full rounded-full border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:border-white/20 hover:text-white"
                >
                  Limpiar filtros
                </button>
              </div>
            </div>
            {ledgerLoading && (
              <p className="mt-3 text-xs text-slate-400">Actualizando movimientos del mayor...</p>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-slate-300">
              <span className="block text-xs uppercase tracking-wide text-slate-400">Total Debe</span>
              <span className="text-lg font-semibold text-white">{formatCurrency(ledgerTotals.debit)}</span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-slate-300">
              <span className="block text-xs uppercase tracking-wide text-slate-400">Total Haber</span>
              <span className="text-lg font-semibold text-white">{formatCurrency(ledgerTotals.credit)}</span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-slate-300">
              <span className="block text-xs uppercase tracking-wide text-slate-400">Saldo</span>
              <span className={`text-lg font-semibold ${ledgerBalance >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                {formatCurrency(ledgerBalance)}
              </span>
            </div>
          </div>

          {selectedAccount ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Movimientos del mayor para {selectedAccount.code} · {selectedAccount.name}
              </p>
              <DataTable
                columns={ledgerDetailColumns}
                data={ledgerEntries}
                total={ledgerEntries.length}
                page={1}
                pageSize={ledgerEntries.length || 10}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">Resumen del mayor agrupado por cuenta.</p>
              <DataTable
                columns={ledgerSummaryColumns}
                data={ledgerSummary}
                total={ledgerSummary.length}
                page={1}
                pageSize={ledgerSummary.length || 10}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default JournalPage;
