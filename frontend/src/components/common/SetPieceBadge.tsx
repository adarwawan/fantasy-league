import type { Player } from '../../types/player';
import { Chip, type ChipTone } from '../ui/Chip';

export type SetPieceDuty = 'penalties' | 'freekicks' | 'corners';

export const DUTY_META: Record<SetPieceDuty, { code: string; label: string; tone: ChipTone }> = {
  penalties: { code: 'PEN', label: 'Penalty taker',                     tone: 'warn' },
  freekicks: { code: 'FK',  label: 'Direct free-kick taker',           tone: 'info' },
  corners:   { code: 'CK',  label: 'Corner & indirect free-kick taker', tone: 'neutral' },
};

/** The player's duties in display order, only where a rank is assigned. */
export function setPieceDuties(player: Player): { duty: SetPieceDuty; order: number }[] {
  const orders: [SetPieceDuty, number | null][] = [
    ['penalties', player.penalties_order],
    ['freekicks', player.direct_freekicks_order],
    ['corners',   player.corners_indirect_freekicks_order],
  ];
  return orders
    .filter((entry): entry is [SetPieceDuty, number] => entry[1] != null)
    .map(([duty, order]) => ({ duty, order }));
}

/**
 * Set-piece duty pill (same idiom as the ICT star badges): a letter code for
 * the duty, plus the rank when the player is not first choice. Backup takers
 * are dimmed so first-choice duties stand out at a glance.
 */
export function SetPieceBadge({ duty, order }: { duty: SetPieceDuty; order: number }) {
  const { code, label, tone } = DUTY_META[duty];
  return (
    <Chip tone={tone} dim={order > 1} title={`${label} #${order} in team`}>
      {code}
      {order > 1 && order}
    </Chip>
  );
}

/** The player's set-piece badges, capped at maxOrder (e.g. 2 in the table row). */
export function SetPieceBadges({ player, maxOrder }: { player: Player; maxOrder?: number }) {
  const duties = setPieceDuties(player).filter(d => maxOrder == null || d.order <= maxOrder);
  if (duties.length === 0) return null;
  return (
    <span className="flex shrink-0 items-center gap-1">
      {duties.map(({ duty, order }) => (
        <SetPieceBadge key={duty} duty={duty} order={order} />
      ))}
    </span>
  );
}
