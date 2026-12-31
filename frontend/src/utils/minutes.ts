import type { GWMinutes, Player } from '../types/player';
import type { ChipTone } from '../components/ui/Chip';

// Minutes security answers "will this player actually be on the pitch?" from
// recent start history, with the current availability status taking precedence:
// an injured or doubtful player is a risk regardless of how nailed-on he was.
//
// The start rate is fixture-level (see the backend), so it already treats double
// and blank gameweeks correctly. Cutoffs: >= 80% nailed (tolerates one rotation
// or absence in five), >= 50% rotation, below that bench risk.
//
// "Minutes down" flags a fit player who was a regular and has stopped playing
// full matches. It states what happened, not why: he may only be back from injury. It outranks the start rate because a five-week
// average is slow to notice a recent drop.
export type MinutesTone = 'nailed' | 'down' | 'rotation' | 'bench' | 'doubt' | 'out' | 'unknown';

export interface MinutesSecurity {
  tone:  MinutesTone;
  label: string;
  /** Chip colour for this tone: good = nailed, warn = minutes down, rotation or doubt, bad = bench risk. */
  chip:  ChipTone;
  title: string;
}

const NAILED_CUTOFF   = 0.8;
const ROTATION_CUTOFF = 0.5;

const TONE_CHIP: Record<MinutesTone, ChipTone> = {
  nailed:   'good',
  down:     'warn',
  rotation: 'warn',
  bench:    'bad',
  doubt:    'warn',
  out:      'neutral',
  unknown:  'neutral',
};

// A full match is 60+ minutes. Minutes down: at most DOWN_MAX full matches in
// the last LAST_N, after full matches in at least REGULAR_SHARE of the BEFORE_N
// before those. See docs/decisions/003-minutes-security.md.
const FULL_MINUTES  = 60;
const LAST_N        = 3;
const DOWN_MAX      = 1;
const BEFORE_N      = 6;
const MIN_BEFORE    = 3;
const REGULAR_SHARE = 2 / 3;

/** One flag per fixture, newest first: did he play a full match? Blanks add nothing, doubles add two. */
function fullMatches(weeks: GWMinutes[]): boolean[] {
  return [...weeks].reverse().flatMap(w => {
    // A double only has the week's total minutes, so the split is inferred from
    // starts, and full matches go first (newest) so a double never causes a false alarm.
    const full = w.fixtures === 1
      ? Number(w.minutes >= FULL_MINUTES)
      : Math.min(w.starts, Math.floor(w.minutes / FULL_MINUTES));
    return Array.from({ length: w.fixtures }, (_, i) => i < full);
  });
}

/** The gameweeks holding his last LAST_N matches, oldest first: "GW15 70', GW16 0', GW17 56'". */
function lastMinutes(weeks: GWMinutes[]): string {
  const out: string[] = [];
  for (let i = weeks.length - 1, n = 0; i >= 0 && n < LAST_N; i--) {
    const w = weeks[i];
    if (w.fixtures === 0) continue;
    out.unshift(`GW${w.gw} ${w.minutes}'${w.fixtures > 1 ? ` (${w.fixtures} matches)` : ''}`);
    n += w.fixtures;
  }
  return out.join(', ');
}

/** The recent minutes of a former regular whose playing time dropped, or null. Ignores availability. */
export function minutesDown(player: Player): string | null {
  const weeks   = [...(player.earlier_minutes ?? []), ...player.recent_minutes];
  const matches = fullMatches(weeks);
  const last    = matches.slice(0, LAST_N);
  const before  = matches.slice(LAST_N, LAST_N + BEFORE_N);
  if (before.length < MIN_BEFORE) return null;

  const lastFull   = last.filter(Boolean).length;
  const beforeFull = before.filter(Boolean).length;
  if (lastFull > DOWN_MAX || beforeFull / before.length < REGULAR_SHARE) return null;
  return `${lastMinutes(weeks)}. Regular before that.`;
}

export function minutesSecurity(player: Player): MinutesSecurity {
  const pct = player.start_rate === null ? null : Math.round(player.start_rate * 100);
  const startsNote = pct === null ? 'no recent minutes data' : `${pct}% of starts`;

  const build = (tone: MinutesTone, label: string, title: string): MinutesSecurity => ({
    tone, label, title, chip: TONE_CHIP[tone],
  });

  // Availability status overrides start history.
  if (player.status === 'injured') return build('out',   'Out',   player.news || 'Unavailable');
  if (player.status === 'doubt')   return build('doubt', 'Doubt', player.news || 'Fitness doubt');

  const down = minutesDown(player);
  if (down) return build('down', 'Minutes down', down);

  if (pct === null)              return build('unknown',  '—',          startsNote);
  if (pct >= NAILED_CUTOFF * 100)   return build('nailed',   'Nailed',     startsNote);
  if (pct >= ROTATION_CUTOFF * 100) return build('rotation', 'Rotation',   startsNote);
  return build('bench', 'Bench risk', startsNote);
}
