import { controlClass, type ControlStatus } from './controlStyles';

interface Props {
  min: string;
  max: string;
  onMinChange: (v: string) => void;
  onMaxChange: (v: string) => void;
  /** Commit hooks for draft-style inputs (fire on blur / Enter). */
  onMinCommit?: (v: string) => void;
  onMaxCommit?: (v: string) => void;
  minBound?: number;
  maxBound?: number;
  step?: number;
  placeholders?: { min: string; max: string };
  disabled?: boolean;
  status?: ControlStatus;
  /** Extra classes on both inputs; the /ui preview uses it to force a state. */
  inputClassName?: string;
}

// The native spinner arrows crowd a 64px field, so they are hidden; arrow keys still step the value.
const NO_SPIN = '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none';

/** "£m min to max" pair. Pair with <Field label="Price (£m)">. */
export function PriceRange({
  min, max, onMinChange, onMaxChange, onMinCommit, onMaxCommit,
  minBound, maxBound, step = 0.5, placeholders, disabled, status, inputClassName = '',
}: Props) {
  const input = `${controlClass(status)} w-16 px-2 text-center tabular-nums ${NO_SPIN} ${inputClassName}`;
  const commitKey = (fn?: (v: string) => void) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && fn) (e.target as HTMLInputElement).blur();
  };
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label="Price range in £m">
      <input
        type="number" step={step} min={minBound} max={maxBound}
        value={min} placeholder={placeholders?.min} disabled={disabled}
        aria-invalid={status === 'error' || undefined}
        onChange={(e) => onMinChange(e.target.value)}
        onBlur={onMinCommit ? (e) => onMinCommit(e.target.value) : undefined}
        onKeyDown={commitKey(onMinCommit)}
        aria-label="Minimum price" className={input}
      />
      <span className="text-xs text-slate-500" aria-hidden="true">to</span>
      <input
        type="number" step={step} min={minBound} max={maxBound}
        value={max} placeholder={placeholders?.max} disabled={disabled}
        aria-invalid={status === 'error' || undefined}
        onChange={(e) => onMaxChange(e.target.value)}
        onBlur={onMaxCommit ? (e) => onMaxCommit(e.target.value) : undefined}
        onKeyDown={commitKey(onMaxCommit)}
        aria-label="Maximum price" className={input}
      />
    </div>
  );
}
