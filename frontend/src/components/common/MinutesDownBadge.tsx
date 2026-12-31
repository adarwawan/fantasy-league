import type { Player } from '../../types/player';
import { minutesSecurity } from '../../utils/minutes';

/**
 * Small clock for places too tight for the full chip (pitch tokens, add list).
 * Outlined rather than filled, so it can't be mistaken for the captain's armband.
 * Renders nothing unless the player's minutes are down.
 */
export function MinutesDownBadge({ player, className = '' }: { player: Player; className?: string }) {
  const minutes = minutesSecurity(player);
  if (minutes.tone !== 'down') return null;
  return (
    <span
      title={`${minutes.label}: ${minutes.title}`}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-surface text-warn ring-1 ring-warn ${className}`}
    >
      <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 2.5V6l2.25 1.5" />
      </svg>
      <span className="sr-only">{minutes.label}</span>
    </span>
  );
}
