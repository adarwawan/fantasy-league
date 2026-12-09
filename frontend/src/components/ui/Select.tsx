import { controlClass, type ControlStatus } from './controlStyles';

interface Props<T extends string | number> {
  value: T;
  onChange: (value: string) => void;
  options: readonly { value: T; label: string }[];
  /** Accessible name (or use <Field> to show a visible label). */
  label?: string;
  id?: string;
  disabled?: boolean;
  /** Options are reloading: the control dims and shows the progress cursor. */
  loading?: boolean;
  status?: ControlStatus;
  className?: string;
}

export function Select<T extends string | number>({
  value, onChange, options, label, id, disabled, loading, status, className = '',
}: Props<T>) {
  return (
    <select
      id={id}
      value={value}
      aria-label={label}
      aria-busy={loading || undefined}
      aria-invalid={status === 'error' || undefined}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={`${controlClass(status)} ${className}`}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}
