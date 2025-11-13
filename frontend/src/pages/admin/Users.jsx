import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { UserPlus, Shield, Pencil } from 'lucide-react';
import api from '../../services/apiClient.js';
import DataTable from '../../components/DataTable.jsx';
import Modal from '../../components/Modal.jsx';
import FormField from '../../components/FormField.jsx';
import { useToast } from '../../components/Toast.jsx';

const schema = yup.object({
  name: yup.string().required('Nombre requerido'),
  email: yup.string().required('Correo requerido').email('Correo inválido'),
  role: yup.string().required('Rol requerido'),
  password: yup
    .string()
    .transform((value) => (value === '' ? undefined : value))
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .matches(/[0-9]/, 'Incluye al menos un número')
    .matches(/[A-Za-z]/, 'Incluye al menos una letra')
    .optional()
});

const UsersPage = () => {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ key: 'name', direction: 'asc' });

  const { data = { users: [], total: 0 } } = useQuery({
    queryKey: ['users', page, sort],
    queryFn: async () => {
      const { data: response } = await api.get('/users', {
        params: { page, sortBy: sort.key, direction: sort.direction }
      });
      return response;
    },
    initialData: {
      users: [
        { id: '1', name: 'María Rodríguez', email: 'maria@contaplus.com', role: 'Administrador' },
        { id: '2', name: 'Luis Paredes', email: 'luis@contaplus.com', role: 'Contador' }
      ],
      total: 2
    }
  });

  const {
    control,
    reset,
    handleSubmit,
    register,
    watch,
    setError,
    clearErrors
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { name: '', email: '', role: 'Contador', password: '' }
  });

  const passwordValue = watch('password');

  useEffect(() => {
    if (passwordValue) {
      clearErrors('password');
    }
  }, [passwordValue, clearErrors]);

  const mutation = useMutation({
    mutationFn: async ({ payload, targetId }) => {
      if (targetId) {
        await api.put(`/users/${targetId}`, payload);
      } else {
        await api.post('/users', payload);
      }
    },
    onSuccess: () => {
      toast.success('Usuario guardado correctamente');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setModalOpen(false);
      reset({ name: '', email: '', role: 'Contador', password: '' });
      setEditingUser(null);
    },
    onError: () => toast.error('No fue posible guardar el usuario')
  });

  const onSubmit = (values) => {
    if (!editingUser && !values.password) {
      setError('password', { type: 'manual', message: 'Asigna una contraseña temporal' });
      return;
    }

    const payload = editingUser
      ? {
          name: values.name,
          email: values.email,
          role: values.role
        }
      : values;

    mutation.mutate({ payload, targetId: editingUser?.id });
  };

  const columns = [
    { key: 'name', title: 'Nombre', sortKey: 'name' },
    { key: 'email', title: 'Correo', sortKey: 'email' },
    {
      key: 'role',
      title: 'Rol',
      sortKey: 'role',
      render: (value) => (
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-xs text-slate-200">
          <Shield className="h-3.5 w-3.5 text-[var(--accent)]" />
          {value}
        </span>
      )
    },
    {
      key: 'actions',
      title: 'Acciones',
      render: (_, row) => (
        <button
          type="button"
          onClick={() => {
            setEditingUser(row);
            reset({ ...row, password: '' });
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
          <h1 className="text-2xl font-semibold text-white">Gestión de usuarios</h1>
          <p className="text-xs text-slate-400">Invita, asigna roles y controla el acceso a módulos.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingUser(null);
            reset({ name: '', email: '', role: 'Contador', password: '' });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500"
        >
          <UserPlus className="h-4 w-4" />
          Nuevo usuario
        </button>
      </div>

      <DataTable
        columns={columns}
        data={data.users}
        total={data.total}
        page={page}
        pageSize={10}
        onPageChange={setPage}
        onSortChange={setSort}
        sort={sort}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? 'Editar usuario' : 'Agregar usuario'}
        description="La invitación enviará un correo con instrucciones de acceso."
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
        <div className="grid grid-cols-1 gap-4">
          <FormField control={control} name="name" label="Nombre completo" />
          <FormField control={control} name="email" label="Correo" type="email" />
          {!editingUser && (
            <FormField
              control={control}
              name="password"
              label="Contraseña temporal"
              type="password"
              placeholder="Asignar contraseña segura"
              autoComplete="new-password"
            />
          )}
          <label className="text-sm text-slate-300">
            <span>Rol</span>
            <select
              {...register('role')}
              className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="Administrador">Administrador</option>
              <option value="Contador">Contador</option>
              <option value="Analista">Analista</option>
            </select>
          </label>
        </div>
      </Modal>
    </div>
  );
};

export default UsersPage;
