import { minutesSecurity } from '../../utils/minutes';
import { MinutesDownBadge } from '../common/MinutesDownBadge';
import type { PitchPick } from './Pitch';

interface Props {
  picks:      PitchPick[];
  selectedId: string | null;
  onSelect:   (id: string) => void;
}

// Names the squad members whose minutes are down, right above the pitch. The
// reason shows here too because on a phone the editor sits a full screen below.
export function MinutesDownStrip({ picks, selectedId, onSelect }: Props) {
  const down = picks.filter(p => minutesSecurity(p.player).tone === 'down');
  if (down.length === 0) return null;
  const selected = down.find(p => p.player.id === selectedId);

  return (
    <div className="mb-2 rounded-md border border-line bg-surface px-3 py-1.5 text-xs">
      <div className="flex flex-wrap items-center gap-x-1 gap-y-0.5">
        <MinutesDownBadge player={down[0].player} />
        <span className="mr-1 text-slate-400" aria-hidden="true">Minutes down</span>
        {down.map(({ player }) => (
          <button
            key={player.id}
            type="button"
            onClick={() => onSelect(player.id)}
            aria-pressed={player.id === selectedId}
            className={`inline-flex h-7 items-center rounded px-1.5 font-semibold transition-colors hov:bg-surface-raised focus:outline-none foc:outline foc:outline-2 foc:outline-accent-ring ${player.id === selectedId ? 'bg-warn/15 text-warn' : 'text-slate-100'}`}
          >
            {player.name}
          </button>
        ))}
      </div>
      {/* Always one line, so picking a name never shifts the pitch under the finger. */}
      <p role="status" className="truncate text-slate-400">
        {selected ? minutesSecurity(selected.player).title : 'Tap a name to see his recent minutes.'}
      </p>
    </div>
  );
}
