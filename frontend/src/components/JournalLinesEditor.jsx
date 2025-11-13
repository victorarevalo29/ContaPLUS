import { useEffect, useMemo } from 'react';
import { useFieldArray, useWatch } from 'react-hook-form';
import { Plus, Trash2 } from 'lucide-react';
import FormField from './FormField.jsx';

const JournalLinesEditor = ({ control, setValue, accounts = [] }) => {
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });
  const lines = useWatch({ control, name: 'lines' });

  const totals = useMemo(() => {
    const data = Array.isArray(lines) ? lines : [];
    const debit = data.reduce((sum, line) => sum + Number(line.debit || 0), 0);
    const credit = data.reduce((sum, line) => sum + Number(line.credit || 0), 0);
    return { debit, credit, balanced: Math.abs(debit - credit) < 0.01 };
  }, [lines]);

  useEffect(() => {
    setValue('isBalanced', totals.balanced, { shouldValidate: true });
  }, [totals, setValue]);

  return (
    <div className="space-y-4">
      <div className="rounded-[28px] border border-white/10 bg-slate-900/70 p-5">
        <div className="grid grid-cols-[1.4fr_1fr_1fr_auto] gap-3 text-xs text-slate-400">
          <span>Cuenta</span>
          <span>Descripción</span>
          <span>Debe</span>
          <span>Haber</span>
          <span aria-hidden="true" />
        </div>
        <div className="mt-4 space-y-3">
          {fields.map((field, index) => (
            <div key={field.id} className="grid grid-cols-[1.4fr_1fr_1fr_auto] gap-3">
              <FormField
                control={control}
                name={`lines.${index}.account`}
                label="Cuenta"
                type="select"
                placeholder="Selecciona cuenta"
                options={accounts.map((account) => ({
                  value: account.id,
                  label: `${account.code} · ${account.name}`
                }))}
              />
              <FormField control={control} name={`lines.${index}.description`} label="Detalle" placeholder="Descripción" />
              <FormField control={control} name={`lines.${index}.debit`} label="Debe" type="number" min="0" step="0.01" />
              <FormField control={control} name={`lines.${index}.credit`} label="Haber" type="number" min="0" step="0.01" />
              <button
                type="button"
                onClick={() => remove(index)}
                className="mt-7 flex h-11 w-11 items-center justify-center rounded-full border border-white/10 text-rose-300 transition hover:border-rose-300/50"
                aria-label="Eliminar línea"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => append({ account: '', description: '', debit: 0, credit: 0 })}
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-white transition hover:border-[var(--accent)]/40 hover:bg-[var(--accent)]/10"
        >
          <Plus className="h-4 w-4" />
          Agregar línea
        </button>
      </div>
      <div className="flex items-center justify-end gap-4 text-sm">
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-2 text-slate-300">
          Total Debe: <span className="font-semibold text-white">{totals.debit.toFixed(2)}</span>
        </div>
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-2 text-slate-300">
          Total Haber: <span className="font-semibold text-white">{totals.credit.toFixed(2)}</span>
        </div>
        <div
          className={`rounded-2xl border px-4 py-2 text-sm font-semibold ${
            totals.balanced
              ? 'border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)]'
              : 'border-rose-400/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {totals.balanced ? 'Asiento balanceado' : 'Debe = Haber'}
        </div>
      </div>
    </div>
  );
};

export default JournalLinesEditor;
