import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';

const DataTable = ({
  columns,
  data,
  total,
  page,
  pageSize,
  onPageChange,
  onSortChange,
  sort
}) => {
  const safeColumns = Array.isArray(columns) ? columns : [];
  const safeData = Array.isArray(data) ? data : [];
  const safeTotal = Number.isFinite(total) ? total : safeData.length;
  const safePageSize = pageSize && Number(pageSize) > 0 ? Number(pageSize) : 10;
  const safePage = page && Number(page) > 0 ? Number(page) : 1;

  const pageCount = useMemo(() => {
    if (!safePageSize) return 1;
    return Math.max(1, Math.ceil(safeTotal / safePageSize));
  }, [safeTotal, safePageSize]);

  const toggleSort = (column) => {
    if (!column.sortKey) return;
    const isAsc = sort?.key === column.sortKey && sort?.direction === 'asc';
    onSortChange?.({ key: column.sortKey, direction: isAsc ? 'desc' : 'asc' });
  };

  return (
    <div className="rounded-[28px] border border-white/10 bg-slate-900/70 p-4 shadow-inner shadow-emerald-500/10">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-white/10 text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-slate-400">
            <tr>
              {safeColumns.map((column) => (
                <th key={column.key} className="whitespace-nowrap px-4 py-3">
                  <button
                    type="button"
                    className={`flex items-center gap-2 ${column.sortKey ? 'cursor-pointer text-white' : 'cursor-default text-slate-400'}`}
                    onClick={() => toggleSort(column)}
                    aria-label={column.sortKey ? `Ordenar por ${column.title}` : undefined}
                  >
                    {column.title}
                    {column.sortKey && <ArrowUpDown className="h-4 w-4" />}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-slate-200">
            {safeData.map((row, rowIndex) => (
              <tr key={row?.id ?? row?._id ?? `${rowIndex}`} className="hover:bg-white/5">
                {safeColumns.map((column) => (
                  <td key={column.key} className="whitespace-nowrap px-4 py-3">
                    {column.render ? column.render(row?.[column.key], row) : row?.[column.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
            {safeData.length === 0 && (
              <tr>
                <td colSpan={safeColumns.length || 1} className="px-4 py-6 text-center text-xs text-slate-400">
                  No hay resultados para mostrar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
        <span>
          Página {safePage} de {pageCount}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onPageChange?.(Math.max(1, safePage - 1))}
            disabled={safePage <= 1}
            className="flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-slate-300 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Anterior
          </button>
          <button
            type="button"
            onClick={() => onPageChange?.(Math.min(pageCount, safePage + 1))}
            disabled={safePage >= pageCount}
            className="flex items-center gap-1 rounded-full border border-white/10 px-3 py-1.5 text-slate-300 transition hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Siguiente
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default DataTable;
