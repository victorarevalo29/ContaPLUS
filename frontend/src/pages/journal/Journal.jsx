import { useState } from 'react';
import { useForm } from 'react-hook-form';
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

const schema = yup.object({
  date: yup.string().required('Fecha requerida'),
  description: yup.string().required('Descripción obligatoria'),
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
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);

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

  const { control, handleSubmit, reset, setValue, formState } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      date: new Date().toISOString().slice(0, 10),
      description: '',
      lines: [
        { account: '', description: '', debit: 0, credit: 0 },
        { account: '', description: '', debit: 0, credit: 0 }
      ],
      isBalanced: true
    }
  });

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
        <div>
          <h1 className="text-2xl font-semibold text-white">Libro diario</h1>
          <p className="text-xs text-slate-400">Registra asientos y asegura el balance en tiempo real.</p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500"
        >
          <PlusCircle className="h-4 w-4" />
          Nuevo asiento
        </button>
      </div>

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
          <JournalLinesEditor control={control} setValue={setValue} accounts={accounts} />
          {formState.errors.isBalanced && (
            <p className="text-xs text-rose-400">{formState.errors.isBalanced.message}</p>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default JournalPage;
