import { Controller } from 'react-hook-form';

const baseStyles =
  'w-full rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-3 text-sm text-white outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/40';

const normalizeValue = (value) => (value === null || typeof value === 'undefined' ? '' : value);

const FormField = ({ control, name, label, type = 'text', placeholder, options = [], ...rest }) => (
  <Controller
    name={name}
    control={control}
    render={({ field, fieldState }) => {
      const { value, onChange, ref, onBlur } = field;
      const normalizedValue = normalizeValue(value);

      return (
        <label className="flex flex-col gap-2 text-sm text-slate-300">
          <span>{label}</span>
          {type === 'textarea' && (
            <textarea
              ref={ref}
              value={normalizedValue}
              onChange={(event) => onChange(event.target.value)}
              onBlur={onBlur}
              placeholder={placeholder}
              className={`${baseStyles} min-h-[120px] resize-none`}
              {...rest}
            />
          )}
          {type === 'select' && (
            <select
              ref={ref}
              value={normalizedValue}
              onChange={(event) => onChange(event.target.value)}
              onBlur={onBlur}
              className={baseStyles}
            >
              <option value="">{placeholder || 'Selecciona una opción'}</option>
              {options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
          {type !== 'textarea' && type !== 'select' && (
            <input
              ref={ref}
              value={normalizedValue}
              type={type}
              placeholder={placeholder}
              className={baseStyles}
              onBlur={onBlur}
              {...rest}
              onChange={(event) => {
                if (type === 'number') {
                  const nextValue = event.target.value;
                  onChange(nextValue === '' ? '' : Number(nextValue));
                } else {
                  onChange(event.target.value);
                }
              }}
            />
          )}
          {fieldState.error && <span className="text-xs text-rose-300">{fieldState.error.message}</span>}
        </label>
      );
    }}
  />
);

export default FormField;
