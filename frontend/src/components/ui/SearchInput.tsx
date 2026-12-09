import type { Ref } from 'react';
import { controlClass, type ControlStatus } from './controlStyles';
import { Spinner } from './Spinner';

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Accessible name; defaults to the placeholder. */
  label?: string;
  id?: string;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
  disabled?: boolean;
  /** A search is running: shows a spinner at the right edge. */
  loading?: boolean;
  status?: ControlStatus;
  /** Extra classes on the input itself; the /ui preview uses it to force a state. */
  inputClassName?: string;
}

export function SearchInput({
  value, onChange, placeholder, label, id, inputRef, className = 'w-full sm:w-48', disabled, loading, status, inputClassName = '',
}: Props) {
  return (
    <div className={`relative ${className}`}>
      <input
        id={id}
        ref={inputRef}
        type="search"
        value={value}
        disabled={disabled}
        aria-busy={loading || undefined}
        aria-invalid={status === 'error' || undefined}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { onChange(''); (e.target as HTMLInputElement).blur(); }
        }}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className={`${controlClass(status)} w-full ${loading ? 'pr-9' : ''} ${inputClassName}`}
      />
      {loading && <Spinner className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />}
    </div>
  );
}
