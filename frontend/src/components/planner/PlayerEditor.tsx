import { controlClass } from '../ui/controlStyles';
import { Button } from '../ui/Button';
import { SegmentedControl } from '../ui/SegmentedControl';
import { PositionBadge } from '../common/PositionBadge';
import { TeamBadge } from '../ui/TeamBadge';
import { minutesSecurity } from '../../utils/minutes';
import type { LineupRole } from '../../utils/rankImpact';
import type { PitchPick } from './Pitch';

interface Props {
  pick:        PitchPick;
  roles:       { value: LineupRole; label: string }[];
  onRole:      (r: LineupRole) => void;
  onSellPrice: (v: number) => void;
  onRemove:    () => void;
  onDetails:   () => void;
}

// The one place a squad member's lineup role, sell price and removal are edited,
// so the pitch itself stays a clean lineup instead of fifteen forms.
export function PlayerEditor({ pick, roles, onRole, onSellPrice, onRemove, onDetails }: Props) {
  const { player, sellPrice, role } = pick;
  const delta = sellPrice - player.price;
  const minutes = minutesSecurity(player);
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
      <div className="mb-2 flex items-center gap-2">
        <TeamBadge name={player.team.name} code={player.team.short_name} size="xs" />
        <span className="min-w-0 truncate text-sm font-semibold text-slate-100">{player.name}</span>
        <PositionBadge position={player.position} />
        <button
          type="button"
          onClick={onDetails}
          className="ml-auto rounded text-xs text-indigo-300 underline-offset-2 hov:text-white hov:underline focus:outline-none foc:outline foc:outline-2 foc:outline-offset-2 foc:outline-accent-ring"
        >
          Details
        </button>
      </div>
      {minutes.tone === 'down' && <p className="mb-2 text-xs text-warn">Minutes down: {minutes.title}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl label={`Lineup role for ${player.name}`} size="sm" value={role} onChange={onRole} options={roles} />
        <label htmlFor="sell-price" className="text-xs text-slate-400">Sell £</label>
        <input
          id="sell-price"
          type="number"
          step={0.1}
          min={0}
          value={sellPrice}
          onChange={e => onSellPrice(parseFloat(e.target.value) || 0)}
          aria-label={`Sell price for ${player.name}`}
          className={`${controlClass()} !h-7 w-20 text-center tabular-nums`}
        />
        <span className="text-xs tabular-nums text-slate-400">
          list £{player.price.toFixed(1)}m
          {delta !== 0 && (
            <span className={delta > 0 ? 'text-ok' : 'text-bad'}> ({delta > 0 ? '+' : ''}{delta.toFixed(1)})</span>
          )}
        </span>
        <Button variant="secondary" onClick={onRemove} aria-label={`Remove ${player.name}`} className="ml-auto">
          Remove
        </Button>
      </div>
    </div>
  );
}
