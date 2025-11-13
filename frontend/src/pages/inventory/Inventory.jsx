import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { yupResolver } from '@hookform/resolvers/yup';
import { Plus, FileSpreadsheet, RefreshCw } from 'lucide-react';
import api from '../../services/apiClient.js';
import DataTable from '../../components/DataTable.jsx';
import Modal from '../../components/Modal.jsx';
import FormField from '../../components/FormField.jsx';
import KardexTable from '../../components/KardexTable.jsx';
import { useToast } from '../../components/Toast.jsx';

const schema = yup.object({
  name: yup.string().required('Nombre requerido'),
  sku: yup.string().required('SKU requerido'),
  unit: yup.string().required('Unidad requerida'),
  cost: yup.number().min(0).required('Costo requerido'),
  price: yup.number().min(0).required('Precio requerido'),
  stockQty: yup.number().min(0).required('Stock requerido')
});

const InventoryPage = () => {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ key: 'name', direction: 'asc' });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [method, setMethod] = useState('PEPS');
  const toast = useToast();
  const queryClient = useQueryClient();

  const { control, reset, handleSubmit } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      name: '',
      sku: '',
      unit: 'UND',
      cost: 0,
      price: 0,
      stockQty: 0
    }
  });

  const { data = { items: [], total: 0 } } = useQuery({
    queryKey: ['inventory', page, sort],
    queryFn: async () => {
      const { data: response } = await api.get('/inventory/items', {
        params: { page, sortBy: sort.key, direction: sort.direction }
      });
      return response;
    },
    initialData: {
      items: [
        { id: '1', name: 'Laptop Pro 14"', sku: 'LP-001', unit: 'UND', stockQty: 28, cost: 1200, price: 1600 },
        { id: '2', name: 'Mouse Inalámbrico', sku: 'MI-023', unit: 'UND', stockQty: 140, cost: 20, price: 35 }
      ],
      total: 2
    }
  });

  const items = useMemo(() => (Array.isArray(data?.items) ? data.items : []), [data]);

  const selectedItem = useMemo(() => {
    if (!items.length) return null;
    if (!selectedItemId) return items[0];
    return items.find((item) => item.id === selectedItemId) || items[0];
  }, [items, selectedItemId]);

  const selectedItemHasValidId = typeof selectedItem?.id === 'string' && /^[a-fA-F0-9]{24}$/.test(selectedItem.id);

  const { data: kardex = [] } = useQuery({
    queryKey: ['kardex', selectedItem?.id, method],
    enabled: selectedItemHasValidId,
    queryFn: async () => {
      if (!selectedItemHasValidId) {
        return [];
      }
      const { data: response } = await api.get(`/inventory/items/${selectedItem.id}/kardex`, {
        params: { method }
      });
      return response.movements;
    },
    initialData: [
      {
        date: new Date().toISOString(),
        type: 'Compra',
        docRef: 'OC-1001',
        qtyIn: 10,
        qtyOut: 0,
        unitCost: 1200,
        totalCost: 12000,
        runningQty: 28,
        runningValuation: 33600
      }
    ]
  });

  const mutation = useMutation({
    mutationFn: async (values) => {
      if (editingItem) {
        await api.put(`/inventory/items/${editingItem.id}`, values);
      } else {
        await api.post('/inventory/items', values);
      }
    },
    onSuccess: () => {
      toast.success('Producto guardado');
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setModalOpen(false);
      setEditingItem(null);
    },
    onError: () => toast.error('No fue posible guardar el producto')
  });

  const onSubmit = (values) => mutation.mutate(values);

  const columns = [
    { key: 'sku', title: 'SKU', sortKey: 'sku' },
    { key: 'name', title: 'Producto', sortKey: 'name' },
    { key: 'unit', title: 'Unidad', sortKey: 'unit' },
    {
      key: 'stockQty',
      title: 'Stock',
      sortKey: 'stockQty',
      render: (value) => <span className="font-semibold text-white">{value}</span>
    },
    {
      key: 'cost',
      title: 'Costo',
      render: (value) => `S/ ${Number(value).toFixed(2)}`
    },
    {
      key: 'price',
      title: 'Precio',
      render: (value) => `S/ ${Number(value).toFixed(2)}`
    },
    {
      key: 'actions',
      title: 'Acciones',
      render: (_, row) => (
        <button
          type="button"
          onClick={() => {
            setSelectedItemId(row.id);
            setEditingItem(row);
            reset(row);
            setModalOpen(true);
          }}
          className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300 transition hover:border-white/20 hover:text-white"
        >
          Editar
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Inventario</h1>
          <p className="text-xs text-slate-400">Gestiona productos, Kardex y stock proyectado.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:border-white/20 hover:text-white"
          >
            <FileSpreadsheet className="mr-2 inline h-4 w-4" />
            Importar catálogo
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingItem(null);
              reset({ name: '', sku: '', unit: 'UND', cost: 0, price: 0, stockQty: 0 });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            Nuevo producto
          </button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={items}
        total={data.total}
        page={page}
        pageSize={10}
        onPageChange={setPage}
        onSortChange={setSort}
        sort={sort}
      />

      {selectedItem && (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4 rounded-[32px] border border-white/10 bg-slate-900/70 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-white">{selectedItem.name}</h2>
                <p className="text-xs text-slate-400">SKU {selectedItem.sku} · Stock {selectedItem.stockQty} {selectedItem.unit}</p>
              </div>
              <button
                type="button"
                className="rounded-full border border-white/10 px-4 py-2 text-xs text-slate-300 transition hover:border-white/20 hover:text-white"
                onClick={() => queryClient.invalidateQueries({ queryKey: ['kardex', selectedItem.id] })}
              >
                <RefreshCw className="mr-2 inline h-4 w-4" />
                Actualizar Kardex
              </button>
            </div>
            <KardexTable movements={kardex} method={method} onMethodChange={setMethod} />
          </div>
          <div className="rounded-[32px] border border-white/10 bg-slate-900/70 p-6">
            <h3 className="text-lg font-semibold text-white">Stock histórico</h3>
            <p className="text-xs text-slate-400">Comparativo mensual proyectado vs actual.</p>
            <div className="mt-6 h-72 rounded-3xl border border-white/5 bg-gradient-to-br from-slate-900/80 via-slate-900/40 to-slate-900/80" />
            <dl className="mt-6 grid gap-4 text-xs text-slate-400">
              <div className="flex items-center justify-between">
                <dt>Punto de reposición</dt>
                <dd className="font-semibold text-white">15 und.</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt>Días de cobertura</dt>
                <dd className="font-semibold text-white">22 días</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Editar producto' : 'Nuevo producto'}
        description="Determina el costo inicial y existencias para el kardex."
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
            Guardar producto
          </button>
        ]}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField control={control} name="name" label="Nombre" />
          <FormField control={control} name="sku" label="SKU" />
          <FormField control={control} name="unit" label="Unidad" />
          <FormField control={control} name="stockQty" label="Stock" type="number" />
          <FormField control={control} name="cost" label="Costo" type="number" />
          <FormField control={control} name="price" label="Precio" type="number" />
        </div>
      </Modal>
    </div>
  );
};

export default InventoryPage;
