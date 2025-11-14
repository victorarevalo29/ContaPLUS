import { useMemo, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Rocket, CheckCircle } from 'lucide-react';
import api from '../../services/apiClient.js';
import DataTable from '../../components/DataTable.jsx';
import FormField from '../../components/FormField.jsx';
import Modal from '../../components/Modal.jsx';
import { useToast } from '../../components/Toast.jsx';

const schema = yup.object({
  customerName: yup.string().required('Cliente requerido'),
  documentNumber: yup.string().required('Documento requerido'),
  date: yup.string().required('Fecha requerida'),
  currency: yup.string().required('Moneda requerida'),
  lines: yup
    .array()
    .of(
      yup.object({
        itemId: yup.string().required('Producto requerido'),
        quantity: yup.number().min(0.01).required('Cantidad requerida'),
        unitPrice: yup.number().min(0).required('Precio requerido'),
        applyVat: yup.boolean().default(true)
      })
    )
    .min(1, 'Agrega al menos un producto'),
  expenses: yup
    .array()
    .of(
      yup.object({
        concept: yup.string().required('Concepto requerido'),
        amount: yup.number().min(0, 'Monto no puede ser negativo').required('Monto requerido'),
        accountId: yup.string().nullable()
      })
    )
    .default([]),
  autoJournal: yup.boolean().default(true)
});

const SalesPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);

  const { data: salesData = { records: [], total: 0 } } = useQuery({
    queryKey: ['sales'],
    queryFn: async () => {
      const { data: response } = await api.get('/sales');
      return response;
    },
    initialData: {
      records: [
        {
          id: 'INV-2025-045',
          customer: 'RetailPlus',
          date: '2025-10-18',
          total: 21500,
          totalExpenses: 1250,
          status: 'Emitido'
        }
      ],
      total: 1
    }
  });

  const salesRecords = Array.isArray(salesData)
    ? salesData
    : salesData?.records ?? [];
  const salesTotal = Array.isArray(salesData)
    ? salesData.length
    : salesData?.total ?? salesRecords.length;

  const { data: productsResponse = { items: [] } } = useQuery({
    queryKey: ['products-select'],
    queryFn: async () => {
      const { data } = await api.get('/inventory/items', { params: { pageSize: 100 } });
      if (Array.isArray(data)) return data;
      return data?.items ?? [];
    },
    initialData: {
      items: [
        { id: 'p-1', name: 'Laptop Pro 14"', price: 1600 },
        { id: 'p-2', name: 'Mouse Inalámbrico', price: 35 }
      ]
    }
  });

  const products = Array.isArray(productsResponse) ? productsResponse : productsResponse?.items ?? [];

  const { data: accountsResponse = [] } = useQuery({
    queryKey: ['accounts-expense'],
    queryFn: async () => {
      const { data } = await api.get('/accounts');
      return data;
    },
    initialData: [
      { id: 'acc-sales-expense', code: '6-001', name: 'Gastos de Venta', type: 'Gasto' }
    ]
  });

  const accounts = Array.isArray(accountsResponse) ? accountsResponse : [];

  const expenseAccounts = useMemo(
    () => accounts.filter((account) => account.type === 'Gasto'),
    [accounts]
  );

  const expenseAccountOptions = useMemo(
    () =>
      expenseAccounts.map((account) => ({
        value: account.id,
        label: `${account.code} · ${account.name}`
      })),
    [expenseAccounts]
  );

  const { control, register, handleSubmit, reset, watch, setValue } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      customerName: '',
      documentNumber: '',
      date: new Date().toISOString().slice(0, 10),
      currency: 'PEN',
      autoJournal: true,
      lines: [{ itemId: '', quantity: 1, unitPrice: 0, applyVat: true }],
      expenses: []
    }
  });

  const {
    fields: productFields,
    append: appendProduct,
    remove: removeProduct
  } = useFieldArray({ control, name: 'lines' });

  const {
    fields: expenseFields,
    append: appendExpense,
    remove: removeExpense
  } = useFieldArray({ control, name: 'expenses' });

  const mutation = useMutation({
    mutationFn: async (values) => {
      const payload = {
        customerName: values.customerName,
        documentNumber: values.documentNumber,
        date: values.date,
        currency: values.currency,
        autoJournal: values.autoJournal,
        lines: values.lines.map((line) => ({
          itemId: line.itemId,
          quantity: Number(line.quantity || 0),
          unitPrice: Number(line.unitPrice || 0),
          applyVat: line.applyVat !== false
        })),
        expenses: (values.expenses || [])
          .filter((expense) => expense && expense.concept && Number(expense.amount || 0) >= 0)
          .map((expense) => ({
            concept: expense.concept,
            amount: Number(expense.amount || 0),
            accountId: expense.accountId || null
          }))
      };

      await api.post('/sales', payload);
    },
    onSuccess: () => {
      toast.success('Venta registrada');
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      setModalOpen(false);
      reset({
        customerName: '',
        documentNumber: '',
        date: new Date().toISOString().slice(0, 10),
        currency: 'PEN',
        autoJournal: true,
        lines: [{ itemId: '', quantity: 1, unitPrice: 0, applyVat: true }],
        expenses: []
      });
    },
    onError: () => toast.error('No fue posible registrar la venta')
  });

  const onSubmit = (values) => mutation.mutate(values);

  const productLines = watch('lines') || [];
  const expenseLines = watch('expenses') || [];
  const total = productLines.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0);
  const totalExpenses = expenseLines.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const estimatedNet = total - totalExpenses;

  const tableRecords = useMemo(
    () =>
      salesRecords.map((record) => ({
        ...record,
        customer: record.customer ?? record.customerName ?? record.customer_name ?? '—'
      })),
    [salesRecords]
  );

  const columns = [
    { key: 'id', title: 'Comprobante' },
    { key: 'customer', title: 'Cliente' },
    { key: 'date', title: 'Fecha' },
    { key: 'status', title: 'Estado' },
    {
      key: 'totalExpenses',
      title: 'Gasto venta',
      render: (value) => `S/ ${Number(value || 0).toFixed(2)}`
    },
    {
      key: 'total',
      title: 'Total',
      render: (value) => `S/ ${Number(value).toFixed(2)}`
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Ventas</h1>
          <p className="text-xs text-slate-400">Emite comprobantes y genera kardex de salidas automáticamente.</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500"
        >
          <Rocket className="h-4 w-4" />
          Registrar venta
        </button>
      </div>

  <DataTable columns={columns} data={tableRecords} total={salesTotal} page={1} pageSize={10} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar venta"
        description="Selecciona productos y genera la salida en kardex."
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
            Guardar venta
          </button>
        ]}
      >
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <FormField control={control} name="customerName" label="Cliente" />
            <FormField control={control} name="documentNumber" label="Comprobante" />
            <FormField control={control} name="date" label="Fecha" type="date" />
            <FormField control={control} name="currency" label="Moneda" />
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" {...register('autoJournal')} />
              Generar asiento contable automático
            </label>
          </div>

          <div className="rounded-[28px] border border-white/10 bg-slate-900/70 p-4">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-white">Productos</p>
              <button
                type="button"
                onClick={() => appendProduct({ itemId: '', quantity: 1, unitPrice: 0, applyVat: true })}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-xs text-white transition hover:border-white/20 hover:text-[var(--accent)]"
              >
                Agregar
              </button>
            </div>
            <div className="space-y-4">
              {productFields.map((field, index) => (
                <div key={field.id} className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_80px]">
                  <label className="text-sm text-slate-300">
                    <span>Producto</span>
                    <select
                      {...register(`lines.${index}.itemId`)}
                      className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white focus:border-[var(--accent)] focus:outline-none"
                      onChange={(event) => {
                        setValue(`lines.${index}.itemId`, event.target.value);
                        const product = products.find((item) => item.id === event.target.value);
                        if (product) {
                          setValue(`lines.${index}.unitPrice`, product.price ?? 0);
                        }
                      }}
                    >
                      <option value="">Selecciona producto</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <FormField control={control} name={`lines.${index}.quantity`} label="Cantidad" type="number" min="0" step="0.01" />
                  <FormField control={control} name={`lines.${index}.unitPrice`} label="Precio unitario" type="number" min="0" step="0.01" />
                  <button
                    type="button"
                    onClick={() => removeProduct(index)}
                    className="mt-7 rounded-full border border-white/10 px-3 py-1 text-xs text-rose-300 transition hover:border-rose-400"
                  >
                    Quitar
                  </button>
                </div>
              ))}
              <div className="flex items-center justify-end gap-3 rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-slate-300">
                <CheckCircle className="h-4 w-4 text-[var(--accent)]" />
                Total a cobrar: <span className="text-lg font-semibold text-white">S/ {total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-[28px] border border-white/10 bg-slate-900/70 p-4">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-white">Gastos de venta</p>
              <button
                type="button"
                onClick={() => appendExpense({ concept: '', amount: 0, accountId: '' })}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-xs text-white transition hover:border-white/20 hover:text-[var(--accent)]"
              >
                Registrar gasto
              </button>
            </div>
            {expenseFields.length === 0 ? (
              <p className="text-xs text-slate-400">Añade cargos como comisiones, fletes o marketing asociados a esta venta.</p>
            ) : (
              <div className="space-y-4">
                {expenseFields.map((field, index) => (
                  <div key={field.id} className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr_80px]">
                    <FormField control={control} name={`expenses.${index}.concept`} label="Concepto" placeholder="Ej. Flete" />
                    <FormField control={control} name={`expenses.${index}.amount`} label="Monto" type="number" min="0" step="0.01" />
                    <FormField
                      control={control}
                      name={`expenses.${index}.accountId`}
                      label="Cuenta contable"
                      type="select"
                      options={expenseAccountOptions}
                      placeholder="Cuenta predeterminada · Gastos de Venta"
                    />
                    <button
                      type="button"
                      onClick={() => removeExpense(index)}
                      className="mt-7 rounded-full border border-white/10 px-3 py-1 text-xs text-rose-300 transition hover:border-rose-400"
                    >
                      Quitar
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-2 text-xs text-slate-300">
                <p className="uppercase tracking-wide">Total venta</p>
                <p className="text-sm font-semibold text-white">S/ {total.toFixed(2)}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-2 text-xs text-slate-300">
                <p className="uppercase tracking-wide">Gastos registrados</p>
                <p className="text-sm font-semibold text-white">S/ {totalExpenses.toFixed(2)}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-2 text-xs text-slate-300">
                <p className="uppercase tracking-wide">Ingreso neto estimado</p>
                <p className={`text-sm font-semibold ${estimatedNet >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  S/ {estimatedNet.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SalesPage;
