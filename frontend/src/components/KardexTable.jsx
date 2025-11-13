import { useMemo } from 'react';

const KardexTable = ({ movements = [], method, onMethodChange }) => {
  const totals = useMemo(() => {
    if (!movements.length) return { qty: 0, valuation: 0 };
    const last = movements[movements.length - 1];
    return { qty: last.runningQty ?? 0, valuation: last.runningValuation ?? 0 };
  }, [movements]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-white">Kardex</h3>
          <p className="text-xs text-slate-400">Métodos soportados: PEPS, UEPS, PROMEDIO.</p>
        </div>
        <select
          value={method}
          onChange={(event) => onMethodChange?.(event.target.value)}
          className="rounded-full border border-white/10 bg-slate-900/80 px-4 py-2 text-sm text-white outline-none focus:border-[var(--accent)]"
          aria-label="Seleccionar método de valoración"
        >
          <option value="PEPS">PEPS</option>
          <option value="UEPS">UEPS</option>
          <option value="PROMEDIO">PROMEDIO</option>
        </select>
      </div>
      <div className="overflow-x-auto rounded-[24px] border border-white/10 bg-slate-900/70">
        <table className="min-w-full divide-y divide-white/10 text-xs text-slate-200">
          <thead className="bg-white/5 uppercase tracking-wide text-slate-400">
            <tr>
              <th className="px-4 py-3 text-left">Fecha</th>
              <th className="px-4 py-3 text-left">Tipo</th>
              <th className="px-4 py-3 text-left">Referencia</th>
              <th className="px-4 py-3 text-right">Entrada</th>
              <th className="px-4 py-3 text-right">Salida</th>
              <th className="px-4 py-3 text-right">Costo unit.</th>
              <th className="px-4 py-3 text-right">Costo total</th>
              <th className="px-4 py-3 text-right">Saldo</th>
              <th className="px-4 py-3 text-right">Valorizado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {movements.map((movement, idx) => (
                <tr
                  key={`${movement.date ?? ''}-${movement.docRef ?? ''}-${movement.id ?? movement._id ?? idx}`}
                  className="hover:bg-white/5"
                >
                <td className="px-4 py-3 text-left">{new Date(movement.date).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-left">{movement.type}</td>
                <td className="px-4 py-3 text-left">{movement.docRef || '—'}</td>
                <td className="px-4 py-3 text-right">{movement.qtyIn?.toFixed?.(2) ?? 0}</td>
                <td className="px-4 py-3 text-right">{movement.qtyOut?.toFixed?.(2) ?? 0}</td>
                <td className="px-4 py-3 text-right">{movement.unitCost?.toFixed?.(2) ?? 0}</td>
                <td className="px-4 py-3 text-right">{movement.totalCost?.toFixed?.(2) ?? 0}</td>
                <td className={`px-4 py-3 text-right ${movement.warning ? 'text-rose-400' : ''}`}>
                  {movement.runningQty?.toFixed?.(2) ?? 0}
                </td>
                <td className="px-4 py-3 text-right">{movement.runningValuation?.toFixed?.(2) ?? 0}</td>
              </tr>
            ))}
            {movements.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                  No hay movimientos registrados para el método seleccionado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-end gap-6 text-xs text-slate-400">
        <div>
          <span className="font-semibold text-white">Saldo:</span> {totals.qty.toFixed(2)} und.
        </div>
        <div>
          <span className="font-semibold text-white">Valor:</span> S/ {totals.valuation.toFixed(2)}
        </div>
      </div>
    </div>
  );
};

export default KardexTable;
