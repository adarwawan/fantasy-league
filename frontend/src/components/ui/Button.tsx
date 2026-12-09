import type { ControlStatus } from './controlStyles';
import { Spinner } from './Spinner';

type Variant = 'primary' | 'secondary' | 'ghost';

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  /** A request is in flight: shows a spinner, ignores clicks, keeps the label so the width holds. */
  loading?: boolean;
  /** Feedback after the action: swaps the variant for an error or success treatment. */
  status?: ControlStatus;
}

const VARIANT: Record<Variant, string> = {
  primary:   'bg-accent text-white hov:bg-accent-hover act:translate-y-px act:brightness-90',
  secondary: 'border border-line bg-surface text-slate-200 hov:border-slate-600 hov:bg-surface-raised act:translate-y-px act:bg-slate-700/60',
  ghost:     'text-slate-400 hov:bg-surface-raised hov:text-white act:translate-y-px act:bg-slate-700/60',
};

const STATUS: Record<ControlStatus, string> = {
  error:   'border border-bad bg-bad/10 text-bad hov:bg-bad/20 act:bg-bad/10',
  success: 'border border-ok bg-ok/10 text-ok hov:bg-ok/20 act:bg-ok/10',
};

export function Button({ variant = 'primary', loading = false, status, className = '', type = 'button', disabled, onClick, children, ...rest }: Props) {
  return (
    <button
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      // A busy button stays focusable and keeps its label, but a second click does nothing.
      onClick={loading ? undefined : onClick}
      className={`inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors focus:outline-none foc:outline foc:outline-2 foc:outline-offset-2 foc:outline-accent-ring disabled:cursor-not-allowed disabled:opacity-40 aria-busy:cursor-progress aria-busy:opacity-80 ${status ? STATUS[status] : VARIANT[variant]} ${className}`}
      {...rest}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}
