import { Chip, type ChipTone } from '../ui/Chip';

// Form is a rolling-window reading, so the value leads and the trend glyph is only a second cue
// (colour alone fails for colour-blind users). `invert` is for defensive form, where lower is better.
function Trend({ kind }: { kind: 'up' | 'flat' | 'down' }) {
  return (
    <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" fill="currentColor" aria-hidden="true">
      {kind === 'up' && <path d="M5 1.5l4 7H1z" />}
      {kind === 'down' && <path d="M5 8.5l-4-7h8z" />}
      {kind === 'flat' && <rect x="1" y="4" width="8" height="2" rx="1" />}
    </svg>
  );
}

export function FormBadge({ value, invert = false }: { value: number; invert?: boolean }) {
  const good = invert ? value < 1.0 : value >= 2.5;
  const mid  = invert ? value < 1.8 : value >= 1.5;
  const tone: ChipTone = good ? 'good' : mid ? 'warn' : 'bad';
  const kind = good ? 'up' : mid ? 'flat' : 'down';
  const word = good ? 'Strong' : mid ? 'Average' : 'Weak';
  return (
    <Chip tone={tone} size="md" className="gap-1.5" title={word}>
      <Trend kind={kind} />
      {value.toFixed(1)}
    </Chip>
  );
}
