import type { Player } from '../../types/player';
import type { LineupRole } from '../../utils/rankImpact';
import type { Team } from '../../types/team';
import { minutesSecurity } from '../../utils/minutes';
import { MinutesDownBadge } from '../common/MinutesDownBadge';
import { TeamBadge } from '../ui/TeamBadge';
import { FixtureChip } from '../players/FixtureChip';

export interface PitchPick {
  player:    Player;
  sellPrice: number;
  role:      LineupRole;
}

type Position = Player['position'];

// Rows run attack at the top to keeper at the bottom, like a broadcast lineup graphic.
const ROWS: Position[] = ['FWD', 'MID', 'DEF', 'GK'];
// Empty slots shown until the XI is full: a 4-4-2 to aim at, never a rule (the
// planner doesn't force a valid formation, lineupProblem only warns).
const GHOST_SHAPE: Record<Position, number> = { GK: 1, DEF: 4, MID: 4, FWD: 2 };
const BENCH_SLOTS = 4;

const RING: Record<Position, string> = {
  GK: 'ring-pos-gk', DEF: 'ring-pos-def', MID: 'ring-pos-mid', FWD: 'ring-pos-fwd',
};
const STATUS_DOT: Record<Player['status'], string> = {
  available: 'bg-ok',
  doubt:     'bg-warn',
  injured:   'bg-bad',
};

interface Props {
  picks:      PitchPick[];
  teams?:     Team[];
  currentGw?: number;
  selectedId: string | null;
  onSelect:   (id: string) => void;
  /** An empty slot was pressed: the caller points the player list at that position. */
  onEmptySlot: (pos: Position | null) => void;
}

export function Pitch({ picks, teams, currentGw, selectedId, onSelect, onEmptySlot }: Props) {
  const xi = picks.filter(p => p.role !== 'bench');
  const bench = picks.filter(p => p.role === 'bench');
  const xiFull = xi.length >= 11;

  return (
    <div>
      <div className="pitch relative overflow-hidden rounded-xl border border-line px-1.5 py-2 sm:px-3 sm:py-3">
        <PitchMarkings />
        <div className="relative flex flex-col gap-2 sm:gap-3">
          {ROWS.map(pos => {
            const players = xi.filter(p => p.player.position === pos);
            const ghosts = xiFull ? 0 : Math.max(0, GHOST_SHAPE[pos] - players.length);
            return (
              <div key={pos} className="flex min-h-[4.5rem] items-start justify-center gap-1 sm:gap-3">
                {players.map(p => (
                  <Token key={p.player.id} pick={p} teams={teams} currentGw={currentGw} selected={p.player.id === selectedId} onSelect={onSelect} />
                ))}
                {Array.from({ length: ghosts }, (_, i) => (
                  <EmptySlot key={`g${i}`} label={pos} onPress={() => onEmptySlot(pos)} />
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bench sits under the pitch, as on the FPL team sheet. */}
      <div className="mt-2 flex items-start gap-1 rounded-xl border border-line bg-surface px-1.5 py-1 sm:px-3">
        <p className="w-10 shrink-0 pt-2 text-xs text-slate-400">Bench <span className="tabular-nums">{bench.length}/{BENCH_SLOTS}</span></p>
        <div className="flex flex-1 items-start justify-center gap-1 sm:gap-3">
          {bench.map(p => (
            <Token key={p.player.id} pick={p} teams={teams} currentGw={currentGw} selected={p.player.id === selectedId} onSelect={onSelect} />
          ))}
          {Array.from({ length: Math.max(0, BENCH_SLOTS - bench.length) }, (_, i) => (
            <EmptySlot key={`b${i}`} label="Sub" onPress={() => onEmptySlot(null)} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Token({ pick, teams, currentGw, selected, onSelect }: { pick: PitchPick; teams?: Team[]; currentGw?: number; selected: boolean; onSelect: (id: string) => void }) {
  const { player, role } = pick;
  const next = player.fixtures[0];
  const minutesDown = minutesSecurity(player).tone === 'down';
  return (
    <button
      type="button"
      onClick={() => onSelect(player.id)}
      aria-pressed={selected}
      aria-label={`${player.name}, ${player.position}, ${role === 'captain' ? 'captain' : role === 'bench' ? 'bench' : 'starting'}${minutesDown ? ', minutes down' : ''}`}
      className={`relative flex w-[4.1rem] shrink-0 flex-col items-center gap-0.5 rounded-lg px-0.5 py-1 transition-colors sm:w-[5.25rem] hov:bg-white/10 focus:outline-none foc:outline foc:outline-2 foc:outline-accent-ring ${selected ? 'bg-white/15' : ''} ${player.status === 'injured' ? 'opacity-60' : ''}`}
    >
      <span className={`relative flex h-8 w-8 items-center justify-center rounded-full bg-surface ring-2 ${RING[player.position]}`}>
        <TeamBadge name={player.team.name} code={player.team.short_name} size="xs" />
        {player.status !== 'available' && (
          <span
            title={player.news || player.status}
            className={`absolute -left-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-surface ${STATUS_DOT[player.status]}`}
          />
        )}
        {/* A badge, not a label: a text row would push this fixture out of line with its neighbours'. */}
        <MinutesDownBadge player={player} className="absolute -bottom-1 -right-1.5" />
        {role === 'captain' && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-warn text-xs font-bold leading-none text-surface">C</span>
        )}
      </span>
      <span className="w-full truncate rounded bg-surface/90 px-1 text-center text-xs font-semibold text-slate-100">{player.name}</span>
      {/* Next fixture, coloured as everywhere else (odds, then form, then FDR) with xG and clean-sheet %, so easy and hard runs read at a glance. */}
      {next ? (
        <FixtureChip
          fixture={next}
          xg={next.xg}
          csPct={next.cs_pct}
          focusMode="overall"
          oppOvrForm={teams?.find(t => t.short_name === next.opp)?.ovr_form}
          currentGw={currentGw}
          dense
        />
      ) : (
        <span className="text-xs tabular-nums text-slate-200">£{player.price.toFixed(1)}m</span>
      )}
    </button>
  );
}

function EmptySlot({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <button
      type="button"
      onClick={onPress}
      aria-label={`Add a ${label}`}
      className="flex w-[4.1rem] shrink-0 flex-col items-center gap-0.5 rounded-lg px-0.5 py-1 text-slate-300 transition-colors sm:w-[5.25rem] hov:bg-white/10 focus:outline-none foc:outline foc:outline-2 foc:outline-accent-ring"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-slate-400/60">
        <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
          <path d="M6 1.5v9M1.5 6h9" />
        </svg>
      </span>
      <span className="text-xs">{label}</span>
    </button>
  );
}

// Touchline, halfway line, centre circle and the two boxes, drawn so they scale with the pitch.
function PitchMarkings() {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full text-white/15"
      fill="none"
      stroke="currentColor"
      strokeWidth="0.4"
      vectorEffect="non-scaling-stroke"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="96" height="96" vectorEffect="non-scaling-stroke" />
      <line x1="2" y1="50" x2="98" y2="50" vectorEffect="non-scaling-stroke" />
      <ellipse cx="50" cy="50" rx="12" ry="8" vectorEffect="non-scaling-stroke" />
      <rect x="25" y="2" width="50" height="14" vectorEffect="non-scaling-stroke" />
      <rect x="38" y="2" width="24" height="6" vectorEffect="non-scaling-stroke" />
      <rect x="25" y="84" width="50" height="14" vectorEffect="non-scaling-stroke" />
      <rect x="38" y="94" width="24" height="4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
