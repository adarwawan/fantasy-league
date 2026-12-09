import type { Player } from '../../types/player';
import { Chip, type ChipTone } from '../ui/Chip';

const TONE: Record<Player['position'], ChipTone> = { GK: 'gk', DEF: 'def', MID: 'mid', FWD: 'fwd' };

export function PositionBadge({ position }: { position: Player['position'] }) {
  return <Chip tone={TONE[position]}>{position}</Chip>;
}
