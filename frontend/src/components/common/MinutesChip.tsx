import type { Player } from '../../types/player';
import { minutesSecurity } from '../../utils/minutes';
import { Chip } from '../ui/Chip';

/** Will he be on the pitch? Derived on the frontend from start rate and availability (utils/minutes.ts). */
export function MinutesChip({ player, className = '' }: { player: Player; className?: string }) {
  const ms = minutesSecurity(player);
  return (
    <Chip tone={ms.chip} dim={ms.tone === 'unknown'} title={ms.title} className={`whitespace-nowrap ${className}`}>
      {ms.label}
    </Chip>
  );
}
