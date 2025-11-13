import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Building2, Pencil } from 'lucide-react';
import api from '../../services/apiClient.js';
import DataTable from '../../components/DataTable.jsx';
import Modal from '../../components/Modal.jsx';
import FormField from '../../components/FormField.jsx';
import { useToast } from '../../components/Toast.jsx';

const schema = yup.object({
  name: yup.string().required('Nombre requerido'),
  contactEmail: yup.string().email('Correo inválido').nullable(),
  phone: yup.string().nullable(),
  taxId: yup.string().required('RUC requerido')
});

const SuppliersPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { data = { records: [], total: 0 } } = useQuery({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const { data: response } = await api.get('/suppliers');
      if (Array.isArray(response)) {
        const records = response.map((item) => ({
          ...item,
          contactEmail: item.contactEmail ?? ''
        }));
        return { records, total: records.length };
      }
      const records = Array.isArray(response?.records)
        ? response.records.map((item) => ({
            ...item,
            contactEmail: item.contactEmail ?? ''
          }))
        : [];
      const total = Number.isFinite(response?.total) ? response.total : records.length;
      return { records, total };
    },
    initialData: {
      records: [
        {
          id: 'sup-1',
          name: 'Tech Import SAC',
          contactEmail: 'ventas@techimport.com',
          phone: '01-555-1234',
          taxId: '20123456789'
        }
      ],
      total: 1
    }
  });

  const { control, reset, handleSubmit } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { name: '', contactEmail: '', phone: '', taxId: '' }
  });

  const mutation = useMutation({
    mutationFn: async (values) => {
      if (editing) {
        await api.put(`/suppliers/${editing.id}`, values);
      } else {
        await api.post('/suppliers', values);
      }
    },
    onSuccess: () => {
      toast.success('Proveedor guardado');
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      setModalOpen(false);
      setEditing(null);
    },
    onError: () => toast.error('No fue posible guardar el proveedor')
  });

  const onSubmit = (values) => mutation.mutate(values);

  const columns = [
    {
      key: 'name',
      title: 'Proveedor',
      render: (value, row) => (
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[var(--accent)]" />
          <div>
            <p className="text-sm text-white">{value}</p>
            <p className="text-xs text-slate-400">{row.taxId}</p>
          </div>
        </div>
      )
    },
    { key: 'contactEmail', title: 'Correo' },
    { key: 'phone', title: 'Teléfono' },
    {
      key: 'actions',
      title: 'Acciones',
      render: (_, row) => (
        <button
          type="button"
          onClick={() => {
            setEditing(row);
            reset({
              name: row.name || '',
              contactEmail: row.contactEmail || '',
              phone: row.phone || '',
              taxId: row.taxId || ''
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-xs text-white transition hover:border-white/20 hover:text-[var(--accent)]"
        >
          <Pencil className="h-3.5 w-3.5" />
          Editar
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Proveedores</h1>
          <p className="text-xs text-slate-400">Administra datos de contacto para órdenes y pagos.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            reset({ name: '', email: '', phone: '', taxId: '' });
            setModalOpen(true);
          }}
          className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500"
        >
          Nuevo proveedor
        </button>
      </div>

      <DataTable columns={columns} data={data.records} total={data.total} page={1} pageSize={10} />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar proveedor' : 'Nuevo proveedor'}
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
            Guardar
          </button>
        ]}
      >
        <div className="grid gap-4">
          <FormField control={control} name="name" label="Razón social" />
          <FormField control={control} name="taxId" label="RUC" />
          <FormField control={control} name="contactEmail" label="Correo" type="email" />
          <FormField control={control} name="phone" label="Teléfono" />
        </div>
      </Modal>
    </div>
  );
};

export default SuppliersPage;
