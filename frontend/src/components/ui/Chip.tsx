export type ChipTone = 'neutral' | 'good' | 'warn' | 'bad' | 'info' | 'gk' | 'def' | 'mid' | 'fwd';
export type ChipSize = 'sm' | 'md';

// One chip anatomy for every small label in the app (position, duty, minutes, form, ICT rank):
// a tinted fill, regular weight, 4px radius, no ring. Colour carries the meaning; shape never does.
const TONE: Record<ChipTone, string> = {
  neutral: 'bg-slate-700/50 text-slate-300',
  good:    'bg-ok/15 text-ok',
  warn:    'bg-warn/15 text-warn',
  bad:     'bg-bad/15 text-bad',
  info:    'bg-info/15 text-info',
  gk:      'bg-pos-gk/15 text-pos-gk',
  def:     'bg-pos-def/15 text-pos-def',
  mid:     'bg-pos-mid/15 text-pos-mid',
  fwd:     'bg-pos-fwd/15 text-pos-fwd',
};

const SIZE: Record<ChipSize, string> = {
  sm: 'h-5 px-1.5 text-xs',
  md: 'h-6 px-2 text-xs',
};

interface Props extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: ChipTone;
  size?: ChipSize;
  /** Backup or de-emphasised: the chip stays but steps back. */
  dim?: boolean;
}

export function Chip({ tone = 'neutral', size = 'sm', dim = false, className = '', ...rest }: Props) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded font-normal leading-none tabular-nums ${SIZE[size]} ${TONE[tone]} ${dim ? 'opacity-50' : ''} ${className}`}
      {...rest}
    />
  );
}
