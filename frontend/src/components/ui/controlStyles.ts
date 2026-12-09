/** Feedback state shared by every control: what a validation or a save just told the user. */
export type ControlStatus = 'error' | 'success';

const BORDER: Record<ControlStatus | 'none', string> = {
  none:    'border-line hov:border-slate-600',
  error:   'border-bad',
  success: 'border-ok',
};

/**
 * Shared look for text inputs and selects so every control matches: one 36px height, one radius,
 * hover border, an inset outline on focus, and dimmed when disabled or busy.
 */
export function controlClass(status?: ControlStatus): string {
  return (
    'h-9 rounded-md border bg-surface px-3 text-sm text-slate-100 placeholder-slate-500 transition-colors ' +
    'focus:outline-none foc:outline foc:outline-2 foc:-outline-offset-1 foc:outline-accent-ring ' +
    'disabled:cursor-not-allowed disabled:opacity-50 aria-busy:cursor-progress aria-busy:opacity-70 ' +
    BORDER[status ?? 'none']
  );
}

export const CONTROL_CLASS = controlClass();
