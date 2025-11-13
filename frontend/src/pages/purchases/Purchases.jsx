import { useEffect, useMemo, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, FilePlus, Eye } from 'lucide-react';
import api from '../../services/apiClient.js';
import FormField from '../../components/FormField.jsx';
import Modal from '../../components/Modal.jsx';
import DataTable from '../../components/DataTable.jsx';
import { useToast } from '../../components/Toast.jsx';
import useCompany from '../../hooks/useCompany.js';
import { usePreferences, useTranslation } from '../../context/PreferencesContext.jsx';

const lineSchema = yup.object({
  itemId: yup.string().required('Producto requerido'),
  quantity: yup
    .number()
    .typeError('Cantidad inválida')
    .min(0.01, 'Cantidad inválida')
    .required('Cantidad requerida'),
  unitCost: yup
    .number()
    .typeError('Costo inválido')
    .min(0, 'Costo inválido')
    .required('Costo requerido'),
  applyVat: yup.boolean().default(true)
});

const schema = yup.object({
  supplierId: yup.string().required('Proveedor requerido'),
  invoiceNumber: yup.string().required('Número de factura requerido'),
  date: yup.string().required('Fecha requerida'),
  currency: yup.string().required('Moneda requerida'),
  autoJournal: yup.boolean().default(true),
  lines: yup.array().of(lineSchema).min(1, 'Agrega al menos un ítem')
});

const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

const computeBreakdown = (lines, vatPercentage) => {
  const breakdowns = (lines || []).map((line) => {
    const quantity = Number(line.quantity || 0);
    const unitCost = Number(line.unitCost || 0);
    const base = round2(quantity * unitCost);
    const applyVat = line.applyVat !== false;
    const vat = applyVat ? round2(base * (vatPercentage / 100)) : 0;
    const total = round2(base + vat);
    return {
      net: base,
      vat,
      total,
      applyVat
    };
  });

  const summary = breakdowns.reduce(
    (acc, item) => ({
      net: round2(acc.net + item.net),
      vat: round2(acc.vat + item.vat),
      total: round2(acc.total + item.total)
    }),
    { net: 0, vat: 0, total: 0 }
  );

  return { breakdowns, summary };
};

const buildInitialValues = (currency) => ({
  supplierId: '',
  invoiceNumber: '',
  date: new Date().toISOString().slice(0, 10),
  currency: currency || 'PEN',
  autoJournal: true,
  lines: [{ itemId: '', quantity: 1, unitCost: 0, applyVat: true }]
});

const PurchasesPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: company } = useCompany();
  const vatPercentage = company?.vatPercentage ?? 0;
  const { locale } = usePreferences();
  const { t } = useTranslation();

  const [modalOpen, setModalOpen] = useState(false);
  const [previewState, setPreviewState] = useState({ open: false, loading: false, payload: null, data: null });

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    register,
    formState: { errors }
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: buildInitialValues(company?.currency)
  });

  useEffect(() => {
    if (company?.currency) {
      setValue('currency', company.currency, { shouldDirty: true });
    }
  }, [company?.currency, setValue]);

  useEffect(() => {
    if (!modalOpen) {
      setPreviewState({ open: false, loading: false, payload: null, data: null });
    }
  }, [modalOpen]);

  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });

  const purchasesQuery = useQuery({
    queryKey: ['purchases'],
    queryFn: async () => {
      const { data } = await api.get('/purchases');
      if (Array.isArray(data)) return data;
      return data?.records ?? [];
    },
    initialData: [
      {
        id: 'stub-1',
        invoiceNumber: 'OC-2025-001',
        supplierId: 'sup-1',
        date: '2025-10-15',
        total: 18500,
        status: 'aprobado',
        currency: 'PEN'
      }
    ]
  });

  const suppliersQuery = useQuery({
    queryKey: ['suppliers-select'],
    queryFn: async () => {
      const { data } = await api.get('/suppliers');
      return Array.isArray(data) ? data : data?.records ?? [];
    },
    initialData: [
      { id: 'sup-1', name: 'Tech Import SAC' },
      { id: 'sup-2', name: 'Distribuidora Andina' }
    ]
  });

  const productsQuery = useQuery({
    queryKey: ['inventory-select'],
    queryFn: async () => {
      const { data } = await api.get('/inventory/items');
      return Array.isArray(data) ? data : data?.items ?? [];
    },
    initialData: [
      { id: 'item-1', name: 'Laptop Pro 14"', unitCost: 1200 },
      { id: 'item-2', name: 'Mouse Inalámbrico', unitCost: 20 }
    ]
  });

  const purchases = useMemo(() => purchasesQuery.data ?? [], [purchasesQuery.data]);
  const suppliers = useMemo(() => suppliersQuery.data ?? [], [suppliersQuery.data]);
  const products = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);

  const supplierById = useMemo(
    () =>
      suppliers.reduce((acc, supplier) => {
        acc[supplier.id] = supplier.name;
        return acc;
      }, {}),
    [suppliers]
  );

  const watchedLines = watch('lines');
  const { breakdowns, summary } = useMemo(() => computeBreakdown(watchedLines, vatPercentage), [watchedLines, vatPercentage]);

  const buildPayload = (values) => ({
    supplierId: values.supplierId,
    invoiceNumber: values.invoiceNumber,
    date: values.date,
    currency: values.currency,
    autoJournal: values.autoJournal,
    lines: values.lines.map((line) => ({
      itemId: line.itemId,
      quantity: Number(line.quantity || 0),
      unitCost: Number(line.unitCost || 0),
      applyVat: line.applyVat !== false
    }))
  });

  const mutation = useMutation({
    mutationFn: async (payload) => {
      await api.post('/purchases', payload);
    },
    onSuccess: () => {
      toast.success(t('purchases.toast.success'));
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      setModalOpen(false);
      setPreviewState({ open: false, loading: false, payload: null, data: null });
      reset(buildInitialValues(company?.currency));
    },
    onError: () => toast.error(t('purchases.toast.error'))
  });

  const generatePreview = handleSubmit(async (values) => {
    const payload = buildPayload(values);
    setPreviewState({ open: false, loading: true, payload, data: null });
    try {
      const { data } = await api.post('/journal/preview', { type: 'purchase', data: payload });
      setPreviewState({ open: true, loading: false, payload, data });
    } catch (error) {
      toast.error(t('purchases.toast.previewError'));
      setPreviewState({ open: false, loading: false, payload: null, data: null });
    }
  });

  const confirmSave = () => {
    if (!previewState.payload || mutation.isLoading) return;
    mutation.mutate(previewState.payload);
  };

  const selectedCurrency = watch('currency');

  const formatMoney = useMemo(
    () =>
      (amount, currencyCode) => {
        const code = currencyCode || selectedCurrency || company?.currency || 'PEN';
        try {
          return new Intl.NumberFormat(locale || 'es-PE', {
            style: 'currency',
            currency: code
          }).format(Number(amount || 0));
        } catch (error) {
          return `${code} ${Number(amount || 0).toFixed(2)}`;
        }
      },
    [company?.currency, locale, selectedCurrency]
  );

  const columns = useMemo(
    () => [
      { key: 'invoiceNumber', title: t('purchases.table.document') },
      {
        key: 'supplierId',
        title: t('purchases.table.supplier'),
        render: (value) => supplierById[value] || t('generic.none')
      },
      { key: 'date', title: t('purchases.table.date') },
      { key: 'status', title: t('purchases.table.status') },
      {
        key: 'total',
        title: t('purchases.table.total'),
        render: (value, row) => formatMoney(value, row.currency)
      }
    ],
    [formatMoney, supplierById, t]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">{t('purchases.title')}</h1>
          <p className="text-xs text-slate-400">{t('purchases.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            reset(buildInitialValues(company?.currency));
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500"
        >
          <FilePlus className="h-4 w-4" />
          {t('purchases.actions.new')}
        </button>
      </div>

      <DataTable columns={columns} data={purchases} total={purchases.length} page={1} pageSize={10} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('purchases.modal.title')}
        description={t('purchases.modal.description')}
        footer={[
          <button
            key="cancel"
            type="button"
            onClick={() => setModalOpen(false)}
            className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:border-white/20 hover:text-white"
          >
            {t('common.cancel')}
          </button>,
          <button
            key="preview"
            type="button"
            onClick={generatePreview}
            disabled={previewState.loading || mutation.isLoading}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Eye className="h-4 w-4" />
            {previewState.loading ? t('purchases.modal.preview.loading') : t('purchases.modal.preview')}
          </button>
        ]}
      >
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-slate-300">
              <span>{t('purchases.fields.supplier')}</span>
              <select
                {...register('supplierId')}
                className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="">{t('purchases.fields.selectSupplier')}</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
              {errors.supplierId && <p className="mt-1 text-xs text-rose-400">{errors.supplierId.message}</p>}
            </label>
            <FormField control={control} name="invoiceNumber" label={t('purchases.fields.invoice')} />
            <FormField control={control} name="date" label={t('purchases.fields.date')} type="date" />
            <FormField control={control} name="currency" label={t('purchases.fields.currency')} />
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" {...register('autoJournal')} />
              {t('purchases.fields.autoJournal')}
            </label>
          </div>

          <div className="rounded-[28px] border border-white/10 bg-slate-900/70 p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-white">{t('purchases.items.title')}</p>
              <button
                type="button"
                onClick={() => append({ itemId: '', quantity: 1, unitCost: 0, applyVat: true })}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-xs text-white transition hover:border-white/20 hover:text-[var(--accent)]"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('purchases.items.add')}
              </button>
            </div>
            <div className="space-y-4">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-3 rounded-2xl border border-white/5 bg-slate-900/70 p-4 md:grid-cols-[2fr_1fr_1fr_1fr_170px_auto]"
                >
                  <label className="text-sm text-slate-300">
                    <span>{t('purchases.items.product')}</span>
                    <select
                      {...register(`lines.${index}.itemId`)}
                      className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white focus:border-[var(--accent)] focus:outline-none"
                      onChange={(event) => {
                        const value = event.target.value;
                        setValue(`lines.${index}.itemId`, value);
                        const product = products.find((item) => item.id === value);
                        if (product && typeof product.unitCost !== 'undefined') {
                          setValue(`lines.${index}.unitCost`, product.unitCost);
                        }
                      }}
                    >
                      <option value="">{t('purchases.items.selectProduct')}</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                    {errors.lines?.[index]?.itemId && (
                      <p className="mt-1 text-xs text-rose-400">{errors.lines[index].itemId.message}</p>
                    )}
                  </label>
                  <FormField control={control} name={`lines.${index}.quantity`} label={t('purchases.items.quantity')} type="number" />
                  <FormField control={control} name={`lines.${index}.unitCost`} label={t('purchases.items.unitCost')} type="number" />
                  <label className="mt-7 flex items-center gap-2 text-xs text-slate-300">
                    <input type="checkbox" {...register(`lines.${index}.applyVat`)} />
                    {t('purchases.items.applyVat')}
                  </label>
                  <div className="rounded-xl border border-white/10 bg-slate-900/60 p-3 text-xs text-slate-300">
                    <p>
                      {t('purchases.items.base')}: <span className="text-white">{formatMoney(breakdowns[index]?.net)}</span>
                    </p>
                    <p>
                      {t('purchases.items.vat')} ({vatPercentage}%): <span className="text-white">{formatMoney(breakdowns[index]?.vat)}</span>
                    </p>
                    <p>
                      {t('purchases.items.lineTotal')}: <span className="font-semibold text-white">{formatMoney(breakdowns[index]?.total)}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="mt-6 rounded-full border border-white/10 px-3 py-1 text-xs text-rose-300 transition hover:border-rose-400"
                  >
                    {t('purchases.items.remove')}
                  </button>
                </div>
              ))}

              {errors.lines?.message && <p className="text-xs text-rose-400">{errors.lines.message}</p>}

              <div className="flex flex-wrap items-center justify-end gap-4 rounded-2xl border border-white/10 bg-slate-900/60 px-5 py-4 text-sm text-slate-300">
                <div>
                  {t('purchases.summary.net')}:
                  <span className="ml-2 text-white">{formatMoney(summary.net)}</span>
                </div>
                <div>
                  {t('purchases.summary.vat')} ({vatPercentage}%):
                  <span className="ml-2 text-white">{formatMoney(summary.vat)}</span>
                </div>
                <div className="text-white">
                  {t('purchases.summary.total')}:
                  <span className="ml-2 text-lg font-semibold">{formatMoney(summary.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={previewState.open}
        onClose={() => setPreviewState((prev) => ({ ...prev, open: false }))}
        title={t('purchases.preview.title')}
        description={t('purchases.preview.description')}
        footer={[
          <button
            key="close"
            type="button"
            onClick={() => setPreviewState((prev) => ({ ...prev, open: false }))}
            className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:border-white/20 hover:text-white"
          >
            {t('purchases.preview.back')}
          </button>,
          <button
            key="confirm"
            type="button"
            onClick={confirmSave}
            disabled={mutation.isLoading}
            className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {mutation.isLoading ? t('purchases.preview.saving') : t('purchases.preview.confirm')}
          </button>
        ]}
      >
        {previewState.data && (
          <div className="space-y-6 text-sm text-slate-200">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-400">{t('purchases.preview.summaryTitle')}</p>
              <div className="mt-3 grid gap-4 md:grid-cols-3">
                <div>
                  <p className="text-slate-400">{t('purchases.preview.summary.net')}</p>
                  <p className="text-lg font-semibold text-white">
                    {formatMoney(previewState.data.amounts?.subtotal, previewState.data.amounts?.currency ?? previewState.payload?.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">{t('purchases.preview.summary.vat')}</p>
                  <p className="text-lg font-semibold text-white">
                    {formatMoney(previewState.data.amounts?.vatAmount, previewState.data.amounts?.currency ?? previewState.payload?.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400">{t('purchases.preview.summary.total')}</p>
                  <p className="text-lg font-semibold text-white">
                    {formatMoney(previewState.data.amounts?.total, previewState.data.amounts?.currency ?? previewState.payload?.currency)}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
              <div className="mb-4 flex items-center justify-between">
                <p className="text-xs uppercase tracking-wide text-slate-400">{t('purchases.preview.journalTitle')}</p>
                <span
                  className={`rounded-full px-3 py-1 text-xs ${
                    previewState.data.journal?.totals?.balanced
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'bg-rose-500/10 text-rose-300'
                  }`}
                >
                  {previewState.data.journal?.totals?.balanced
                    ? t('purchases.preview.journal.balanced')
                    : t('purchases.preview.journal.unbalanced')}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-white/5 text-left text-xs">
                  <thead className="text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-medium">{t('purchases.preview.journal.account')}</th>
                      <th className="px-3 py-2 font-medium">{t('purchases.preview.journal.debit')}</th>
                      <th className="px-3 py-2 font-medium">{t('purchases.preview.journal.credit')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-slate-200">
                    {previewState.data.journal?.lines?.map((line) => (
                      <tr key={`${line.accountId}-${line.debit}-${line.credit}`}>
                        <td className="px-3 py-2">
                          <p className="font-medium text-white">{line.accountName || t('purchases.preview.journal.account')}</p>
                          <p className="text-xs text-slate-400">{line.accountCode}</p>
                        </td>
                        <td className="px-3 py-2">
                          {formatMoney(line.debit, previewState.data.amounts?.currency ?? previewState.payload?.currency)}
                        </td>
                        <td className="px-3 py-2">
                          {formatMoney(line.credit, previewState.data.amounts?.currency ?? previewState.payload?.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-white/10 text-slate-200">
                      <td className="px-3 py-2 font-semibold">{t('purchases.preview.journal.totals')}</td>
                      <td className="px-3 py-2 font-semibold">
                        {formatMoney(previewState.data.journal?.totals?.debit, previewState.data.amounts?.currency ?? previewState.payload?.currency)}
                      </td>
                      <td className="px-3 py-2 font-semibold">
                        {formatMoney(previewState.data.journal?.totals?.credit, previewState.data.amounts?.currency ?? previewState.payload?.currency)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PurchasesPage;
