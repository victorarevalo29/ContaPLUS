import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import api from '../../services/apiClient.js';
import AccountTree from '../../components/AccountTree.jsx';
import Modal from '../../components/Modal.jsx';
import FormField from '../../components/FormField.jsx';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useToast } from '../../components/Toast.jsx';

const schema = yup.object({
  code: yup.string().required('Código requerido'),
  name: yup.string().required('Nombre requerido'),
  type: yup.string().required('Tipo requerido')
});

const AccountsPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [parent, setParent] = useState(null);
  const [editing, setEditing] = useState(null);

  const { data: tree = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const { data } = await api.get('/accounts/tree');
      return data;
    },
    initialData: [
      {
        id: '1',
        code: '10',
        name: 'Caja y bancos',
        type: 'Activo',
        open: true,
        children: [
          { id: '1-1', code: '101', name: 'Caja general', type: 'Activo', open: true, children: [] },
          { id: '1-2', code: '104', name: 'Cuenta corriente', type: 'Activo', open: true, children: [] }
        ]
      },
      {
        id: '2',
        code: '40',
        name: 'Tributos por pagar',
        type: 'Pasivo',
        open: true,
        children: []
      }
    ]
  });

  const { control, reset, handleSubmit, register } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { code: '', name: '', type: 'Activo' }
  });

  const mutation = useMutation({
    mutationFn: async (values) => {
      const payload = { ...values, parentId: parent?.id };
      if (editing) {
        await api.put(`/accounts/${editing.id}`, payload);
      } else {
        await api.post('/accounts', payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      toast.success('Cuenta guardada');
      setModalOpen(false);
      setEditing(null);
      setParent(null);
    },
    onError: () => toast.error('No fue posible guardar la cuenta')
  });

  const onSubmit = (values) => mutation.mutate(values);

  const handleToggle = (id) => {
    queryClient.setQueryData(['accounts'], (current) =>
      current.map((node) =>
        node.id === id
          ? { ...node, open: !node.open }
          : { ...node, children: node.children?.map((child) => (child.id === id ? { ...child, open: !child.open } : child)) }
      )
    );
  };

  const handleAdd = (node) => {
    setParent(node);
    setEditing(null);
    reset({ code: '', name: '', type: node.type });
    setModalOpen(true);
  };

  const handleEdit = (node) => {
    setEditing(node);
    setParent(null);
    reset({ code: node.code, name: node.name, type: node.type });
    setModalOpen(true);
  };

  const handleDelete = async (node) => {
    await api.delete(`/accounts/${node.id}`);
    queryClient.invalidateQueries({ queryKey: ['accounts'] });
    toast.success('Cuenta eliminada');
  };

  const handleReorder = async (source, target) => {
    await api.post('/accounts/reorder', { sourceId: source.id, targetId: target.id });
    queryClient.invalidateQueries({ queryKey: ['accounts'] });
    toast.info('Orden actualizado');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Plan de cuentas</h1>
          <p className="text-xs text-slate-400">Administra jerarquías y tipos de cuentas contables.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setParent(null);
            reset({ code: '', name: '', type: 'Activo' });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" />
          Nueva cuenta
        </button>
      </div>

      <div className="rounded-[32px] border border-white/10 bg-slate-900/70 p-6">
        <AccountTree
          tree={tree}
          onToggle={handleToggle}
          onAdd={handleAdd}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onReorder={handleReorder}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar cuenta' : 'Nueva cuenta'}
        description={parent ? `Se creará como subcuenta de ${parent.code} ${parent.name}` : 'Define el código y tipo contable.'}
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
          <FormField control={control} name="code" label="Código" />
          <FormField control={control} name="name" label="Nombre" />
          <label className="text-sm text-slate-300">
            <span>Tipo</span>
            <select
              {...register('type')}
              className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="Activo">Activo</option>
              <option value="Pasivo">Pasivo</option>
              <option value="Patrimonio">Patrimonio</option>
              <option value="Ingreso">Ingreso</option>
              <option value="Gasto">Gasto</option>
            </select>
          </label>
        </div>
      </Modal>
    </div>
  );
};

export default AccountsPage;
