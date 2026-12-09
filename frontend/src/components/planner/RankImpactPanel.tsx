import { useMemo, useState } from 'react';
import { usePlayers } from '../../hooks/usePlayers';
import type { Player } from '../../types/player';
import type { Team } from '../../types/team';
import { FixtureChip } from '../players/FixtureChip';
import { TeamBadge } from '../ui/TeamBadge';
import { PositionBadge } from '../common/PositionBadge';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Field } from '../ui/Field';
import { QueryBoundary } from '../ui/QueryBoundary';
import { InlineEmpty } from '../ui/EmptyState';
import { topNLabel, topNOptionsFor } from '../../utils/ownership';
import {
  DIFFERENTIAL_MIN,
  EO_TIER,
  THREAT_MAX,
  computeRankImpact,
  formatDelta,
  type RankImpact,
} from '../../utils/rankImpact';

// Threats come from the whole player pool, so the list can get long early in a
// season when the template is tight. Show the worst few, expand on demand.
const THREATS_PREVIEW = 8;

interface Props {
  game:      string;
  /** Squad player id → EO multiplier (bench 0, start 1, captain 2). */
  multiplierById: Map<string, number>;
  /** Players already loaded by the planner (largest tier); reused when that tier is selected. */
  basePlayers: Player[];
  baseTopN:    number;
  /** Opponent form and current GW feed the next-fixture difficulty label. */
  teams?:      Team[];
  currentGw?:  number;
  onSelect:  (p: Player) => void;
}

export function RankImpactPanel({ game, multiplierById, basePlayers, baseTopN, teams, currentGw, onSelect }: Props) {
  const tiers = topNOptionsFor(game);
  const [tier, setTier] = useState<number>(baseTopN);
  const [showAllThreats, setShowAllThreats] = useState(false);

  // Same query key as the planner when the default tier is selected, so no refetch.
  const topNQuery = usePlayers(game, tier === baseTopN ? {} : { top_n: tier });
  const eoQuery = usePlayers(game, baseTopN === EO_TIER ? {} : { top_n: EO_TIER });

  const topNPlayers = tier === baseTopN ? basePlayers : topNQuery.data?.players;
  const eoPlayers = baseTopN === EO_TIER ? basePlayers : eoQuery.data?.players;

  const result = useMemo(() => {
    if (!topNPlayers || !eoPlayers) return null;
    const eoById = new Map(eoPlayers.map(p => [p.id, p.effective_ownership]));
    return computeRankImpact(topNPlayers, eoById, multiplierById);
  }, [topNPlayers, eoPlayers, multiplierById]);

  const tierLabel = `Top-${topNLabel(tier)}`;
  const eoLabel = `EO ${topNLabel(EO_TIER)}`;
  const loading = !result && (topNQuery.isLoading || eoQuery.isLoading);
  const failed = !result && (topNQuery.isError || eoQuery.isError);

  const threats = result?.threats ?? [];
  const visibleThreats = showAllThreats ? threats : threats.slice(0, THREATS_PREVIEW);

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-300">Rank impact</h2>
          <p className="text-xs text-slate-400">
            Your squad vs managers near the top: % = your share minus the tier's ({tierLabel} ownership, and Top {EO_TIER.toLocaleString()} EO where your bench counts 0% and your captain 200%).
          </p>
        </div>
        <Field label="Compare ownership with">
          <SegmentedControl
            label="Top-N tier for rank impact"
            size="sm"
            value={String(tier)}
            onChange={v => setTier(Number(v))}
            options={tiers.map(n => ({ value: String(n), label: `Top-${topNLabel(n)}` }))}
          />
        </Field>
      </div>

      <QueryBoundary
        isLoading={loading}
        isError={failed}
        onRetry={() => { topNQuery.refetch(); eoQuery.refetch(); }}
        what="ownership tiers"
        skeleton={<div className="h-40 animate-pulse rounded-lg bg-surface-raised/50" aria-label="Loading rank impact" />}
      >
        {result && (
          <div className="flex flex-col gap-3">
            <ImpactCard
              kind="differential"
              title="Differentials"
              hint={`Players you start that most managers near the top don't. When they score, you climb. Shown when either % is above +${DIFFERENTIAL_MIN}%.`}
              rows={result.differentials}
              tierLabel={tierLabel}
              eoLabel={eoLabel}
              teams={teams}
              currentGw={currentGw}
              empty="No starter is owned by less than half of these managers."
              onSelect={onSelect}
            />
            <ImpactCard
              kind="threat"
              title="Threats"
              hint={`Players you don't own, bench, or don't captain that hurt your rank when they score. Shown when either % is below ${THREAT_MAX}%.`}
              rows={visibleThreats}
              tierLabel={tierLabel}
              eoLabel={eoLabel}
              teams={teams}
              currentGw={currentGw}
              empty="Nobody outside your squad is a big threat at this tier."
              onSelect={onSelect}
              footer={
                threats.length > THREATS_PREVIEW ? (
                  <button
                    type="button"
                    onClick={() => setShowAllThreats(v => !v)}
                    className="rounded text-xs text-indigo-300 underline-offset-2 hov:text-white hov:underline focus:outline-none foc:outline foc:outline-2 foc:outline-offset-2 foc:outline-accent-ring"
                  >
                    {showAllThreats ? 'Show fewer' : `Show all ${threats.length}`}
                  </button>
                ) : undefined
              }
            />
          </div>
        )}
      </QueryBoundary>
    </section>
  );
}

function ImpactCard({
  kind, title, hint, rows, tierLabel, eoLabel, teams, currentGw, empty, onSelect, footer,
}: {
  kind:      'differential' | 'threat';
  title:     string;
  hint:      string;
  rows:      RankImpact[];
  tierLabel: string;
  eoLabel:   string;
  teams?:    Team[];
  currentGw?: number;
  empty:     string;
  onSelect:  (p: Player) => void;
  footer?:   React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-line bg-surface">
      <div className="border-b border-line px-4 py-2.5">
        <h3 className="text-sm font-semibold text-slate-100">
          {title}
          <span className="ml-1.5 text-xs font-normal text-slate-400 tabular-nums">{rows.length > 0 ? `(${rows.length})` : ''}</span>
        </h3>
        <p className="mt-0.5 text-xs text-slate-400">{hint}</p>
      </div>
      <div className="px-2 py-1">
        {rows.length === 0 ? (
          <InlineEmpty>{empty}</InlineEmpty>
        ) : (
          <div className="flex flex-col divide-y divide-line">
            {rows.map(r => (
              <ImpactTile key={r.player.id} row={r} kind={kind} tierLabel={tierLabel} eoLabel={eoLabel} teams={teams} currentGw={currentGw} onSelect={onSelect} />
            ))}
          </div>
        )}
        {footer && <div className="mt-2 text-center">{footer}</div>}
      </div>
    </div>
  );
}

function ImpactTile({
  row, kind, tierLabel, eoLabel, teams, currentGw, onSelect,
}: {
  row:       RankImpact;
  kind:      'differential' | 'threat';
  tierLabel: string;
  eoLabel:   string;
  teams?:    Team[];
  currentGw?: number;
  onSelect:  (p: Player) => void;
}) {
  const { player } = row;
  const next = player.fixtures[0];
  // The next fixture leads: this panel exists to decide who to move on before
  // the deadline, so its difficulty is the first thing the eye lands on. Price
  // and last score live in the player drawer, not here.
  return (
    <button
      type="button"
      onClick={() => onSelect(player)}
      aria-label={`View ${player.name}`}
      className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md px-2 py-2 text-left transition-colors hov:bg-surface-raised/60 focus:outline-none foc:outline foc:outline-2 foc:-outline-offset-2 foc:outline-accent-ring"
    >
      {/* Same chip as the pitch: green to red, with xG and clean-sheet %. */}
      <div className="w-[4.5rem] shrink-0">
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
          <span className="block rounded bg-slate-700/40 px-1 py-1 text-center text-xs text-slate-400">—</span>
        )}
      </div>
      <div className="min-w-0 flex-1 basis-32">
        <div className="flex items-center gap-1.5">
          <TeamBadge name={player.team.name} code={player.team.short_name} size="xs" />
          <span className="truncate text-sm font-semibold text-slate-100">{player.name}</span>
          <PositionBadge position={player.position} />
        </div>
        {kind === 'threat' && row.owned && (
          <p className="mt-0.5 text-xs text-warn">
            {row.multiplier === 0
              ? "On your bench: his points don't count for you"
              : `In your XI, under-owned vs ${eoLabel} (captaincy)`}
          </p>
        )}
      </div>
      <div className="flex shrink-0 gap-1.5">
        <DeltaPill label={tierLabel} value={row.topNDelta} kind={kind} />
        <DeltaPill label={eoLabel} value={row.eoDelta} kind={kind} />
      </div>
    </button>
  );
}

function DeltaPill({ label, value, kind }: { label: string; value: number | null; kind: 'differential' | 'threat' }) {
  const crossed =
    value !== null && (kind === 'differential' ? value > DIFFERENTIAL_MIN : value < THREAT_MAX);
  const tone = crossed
    ? kind === 'differential'
      ? 'bg-ok/20 text-ok'
      : 'bg-bad/20 text-bad'
    : 'bg-slate-700/40 text-slate-400';
  return (
    <div className={`flex w-[5.25rem] flex-col items-end rounded px-1.5 py-0.5 text-xs tabular-nums ${tone}`}>
      <span className="text-xs opacity-80">{label}</span>
      <span className="font-semibold">{value === null ? '—' : formatDelta(value)}</span>
    </div>
  );
}
