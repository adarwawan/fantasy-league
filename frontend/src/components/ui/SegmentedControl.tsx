import type { ControlStatus } from './controlStyles';

interface Option<T extends string> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
  /** Native tooltip, e.g. why an option is unavailable. */
  title?: string;
}

interface Props<T extends string> {
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  /** Accessible name for the group. */
  label: string;
  size?: 'sm' | 'md';
  /** Whole group unavailable. */
  disabled?: boolean;
  /** Options are reloading: clicks are ignored and the group dims. */
  loading?: boolean;
  /** Feedback on the group's edge after a change. */
  status?: ControlStatus;
  /** Extra classes on every option; the /ui preview uses it to force a state. */
  optionClassName?: string;
}

const SIZE = { sm: 'h-7 px-2.5 text-xs', md: 'h-9 px-2.5 text-sm sm:px-3' } as const;

const EDGE: Record<ControlStatus | 'none', string> = {
  none:    'border-line',
  error:   'border-bad',
  success: 'border-ok',
};

/**
 * The one toggle-group used for views, filters and modes across the app. The selected option is a
 * tinted fill with an accent edge, so it marks the choice without out-shouting the page's primary button.
 */
export function SegmentedControl<T extends string>({
  options, value, onChange, label, size = 'md', disabled = false, loading = false, status, optionClassName = '',
}: Props<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      aria-busy={loading || undefined}
      className={`inline-flex max-w-full overflow-x-auto rounded-md border bg-surface aria-busy:opacity-70 ${EDGE[status ?? 'none']}`}
    >
      {options.map((o, i) => {
        const active = o.value === value;
        const off = disabled || o.disabled;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            disabled={off}
            title={o.title}
            onClick={() => { if (!loading) onChange(o.value); }}
            className={`${SIZE[size]} shrink-0 whitespace-nowrap font-medium transition-colors focus:outline-none foc:outline foc:outline-2 foc:-outline-offset-2 foc:outline-accent-ring disabled:cursor-not-allowed disabled:opacity-40 ${loading ? 'cursor-progress' : ''} ${
              i > 0 ? 'border-l border-line' : ''
            } ${
              active
                ? 'bg-accent/20 text-white ring-1 ring-inset ring-accent/70'
                : 'text-slate-300 hov:bg-surface-raised hov:text-white act:bg-slate-700/60'
            } ${optionClassName}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
