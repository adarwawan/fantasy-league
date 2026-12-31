import { TeamBadge } from '../ui/TeamBadge';
import type { Player } from '../../types/player';
import type { Team } from '../../types/team';
import { PositionBadge } from '../common/PositionBadge';
import { MinutesDownBadge } from '../common/MinutesDownBadge';
import { SetPieceBadges } from '../common/SetPieceBadge';
import { FixtureChip } from './FixtureChip';

const STATUS_DOT: Record<Player['status'], string> = {
  available: 'bg-green-500',
  doubt:     'bg-amber-400',
  injured:   'bg-red-500',
};

export function PlayerCard({
  player,
  teams,
  currentGw,
  onClick,
  embedded = false,
  showMinutesDown = false,
}: {
  player: Player;
  teams?: Team[];
  currentGw?: number;
  onClick?: (p: Player) => void;
  /** Sits inside another bordered container (the planner's squad row): drop own frame so cards never nest. */
  embedded?: boolean;
  /** Flag dropped minutes. For the planner's add list; the Players list stays a clean scan (decision 003). */
  showMinutesDown?: boolean;
}) {
  const diff = player.top_n_ownership - player.global_ownership;
  const diffColor = diff > 0 ? 'text-emerald-400' : diff < 0 ? 'text-red-400' : 'text-slate-400';
  const diffSign  = diff > 0 ? '+' : '';
  const isInjured = player.status === 'injured';

  return (
    <button
      type="button"
      onClick={onClick ? () => onClick(player) : undefined}
      aria-label={onClick ? `View ${player.name}` : undefined}
      className={`w-full px-3 py-2 text-left ${embedded ? 'rounded-t-lg' : 'rounded-lg border border-line bg-surface'} transition-colors hov:bg-surface-raised/60 focus:outline-none foc:outline foc:outline-2 foc:-outline-offset-2 foc:outline-accent-ring ${isInjured ? 'opacity-40' : ''}`}
    >
      {/* Line 1 — name + team/pos */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`shrink-0 w-2 h-2 rounded-full ${STATUS_DOT[player.status]}`} title={player.news || player.status} />
          <span className="text-sm font-semibold text-slate-100 truncate">{player.name}</span>
          {showMinutesDown && <MinutesDownBadge player={player} />}
          {/* First- and second-choice set-piece duties; full order in the drawer */}
          <SetPieceBadges player={player} maxOrder={2} />
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <TeamBadge name={player.team.name} code={player.team.short_name} size="xs" />
          <PositionBadge position={player.position} />
        </div>
      </div>

      {/* Line 2 — inline stats */}
      <div className="mt-1 flex items-center gap-x-3 text-xs tabular-nums">
        <span className="text-slate-300">£{player.price.toFixed(1)}m</span>
        <span className="text-slate-400">Form <span className="text-slate-200">{player.form.toFixed(1)}</span></span>
        <span className="text-slate-400">Own <span className="text-slate-200">{player.global_ownership.toFixed(1)}%</span></span>
        <span className="text-slate-400">EO <span className="text-slate-200">{player.effective_ownership.toFixed(1)}%</span></span>
        <span className={`ml-auto font-semibold ${diffColor}`}>{diffSign}{diff.toFixed(1)}%</span>
      </div>

      {/* Line 3 — fixtures (next 5 GWs; double gameweeks may exceed 5) */}
      <div className="mt-1.5 flex flex-wrap gap-1">
        {player.fixtures.map((f, i) => (
          <FixtureChip
            key={i}
            fixture={f}
            xg={f.xg}
            csPct={f.cs_pct}
            focusMode="overall"
            oppOvrForm={teams?.find(t => t.short_name === f.opp)?.ovr_form}
            currentGw={currentGw}
            compact
          />
        ))}
      </div>
    </button>
  );
}
