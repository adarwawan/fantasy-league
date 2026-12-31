import { TeamBadge } from '../ui/TeamBadge';
import { useEffect, useRef } from 'react';
import { Card } from '../ui/Card';
import type { GWMinutes, GWPoints, Player } from '../../types/player';
import type { Team } from '../../types/team';
import { MinutesChip } from '../common/MinutesChip';
import { minutesSecurity } from '../../utils/minutes';
import { PositionBadge } from '../common/PositionBadge';
import { DUTY_META, SetPieceBadge, setPieceDuties } from '../common/SetPieceBadge';
import { FixtureChip } from './FixtureChip';

const STATUS_DOT: Record<Player['status'], string> = {
  available: 'bg-green-500',
  doubt:     'bg-amber-400',
  injured:   'bg-red-500',
};

interface Props {
  player: Player | null;
  teams?: Team[];
  currentGw?: number;
  onClose: () => void;
}

function ordinal(n: number): string {
  const suffix = n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th';
  return `${n}${suffix}`;
}

// SetPieceDuties lists every duty the player holds at any rank (the table row
// only shows ranks 1–2).
function SetPieceDuties({ player }: { player: Player }) {
  const duties = setPieceDuties(player);
  if (duties.length === 0) return null;
  return (
    <div className="px-4 py-3 border-b border-line">
      <p className="text-xs text-slate-400 mb-2">Set-piece duties</p>
      <div className="flex flex-col gap-1.5">
        {duties.map(({ duty, order }) => (
          <div key={duty} className="flex items-center gap-2">
            <SetPieceBadge duty={duty} order={order} />
            <span className="text-xs text-slate-300">
              {DUTY_META[duty].label}, {ordinal(order)} choice
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// RecentPoints renders each recent gameweek as a bar scaled to the player's own
// best GW, plus the raw score, oldest → newest.
function RecentPoints({ points }: { points: GWPoints[] }) {
  const max = Math.max(...points.map(p => p.points), 1);
  return (
    <div className="flex items-end justify-between gap-2">
      {points.map(p => {
        const color = p.points >= 6 ? 'bg-ok' : p.points >= 3 ? 'bg-info' : 'bg-slate-600';
        return (
          <div key={p.gw} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-xs font-semibold text-slate-100 tabular-nums">{p.points}</span>
            <div className="flex h-16 w-full items-end">
              <div
                className={`w-full rounded-sm ${color}`}
                style={{ height: `${Math.max((p.points / max) * 100, 4)}%` }}
              />
            </div>
            <span className="text-xs text-slate-400 tabular-nums">GW{p.gw}</span>
          </div>
        );
      })}
    </div>
  );
}

// MinutesSparkline renders one bar per recent gameweek scaled to the maximum
// minutes available that week (90 × fixtures), so a double gameweek's 160' reads
// as "nearly all of it" rather than overflowing a single-90 scale. Blank
// gameweeks (the club didn't play) show a greyed slot, and doubles carry a ×2
// tag. Bars a player started are tinted; cameo/benched weeks stay muted.
function MinutesSparkline({ minutes }: { minutes: GWMinutes[] }) {
  return (
    <div className="flex items-end justify-between gap-2">
      {minutes.map(m => {
        const blank = m.fixtures === 0;
        const cap = Math.max(m.fixtures, 1) * 90;
        const pct = blank ? 0 : Math.max((m.minutes / cap) * 100, 4);
        const color = blank
          ? 'bg-slate-700'
          : m.starts > 0
            ? 'bg-ok'
            : m.minutes > 0
              ? 'bg-info'
              : 'bg-slate-600';
        return (
          <div key={m.gw} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-xs font-semibold text-slate-100 tabular-nums">
              {blank ? '—' : `${m.minutes}'`}
            </span>
            <div className="flex h-16 w-full items-end">
              <div className={`w-full rounded-sm ${color}`} style={{ height: `${pct}%` }} />
            </div>
            <span className="text-xs text-slate-400 tabular-nums">
              {blank ? 'BGW' : `GW${m.gw}`}{m.fixtures === 2 ? ' ×2' : ''}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function PlayerDrawer({ player, teams, currentGw, onClose }: Props) {
  useEffect(() => {
    if (!player) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player, onClose]);

  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<Element | null>(null);

  // A modal drawer takes focus when it opens and hands it back to whatever opened it.
  useEffect(() => {
    if (player) {
      openerRef.current = document.activeElement;
      closeRef.current?.focus();
    } else {
      (openerRef.current as HTMLElement | null)?.focus?.();
      openerRef.current = null;
    }
  }, [player]);

  const diff = player ? player.top_n_ownership - player.global_ownership : 0;
  const diffColor = diff > 0 ? 'text-emerald-400' : diff < 0 ? 'text-red-400' : 'text-slate-400';
  const diffSign  = diff > 0 ? '+' : '';
  const minutes   = player ? minutesSecurity(player) : null;

  return (
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity motion-reduce:transition-none duration-200 ${player ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Player details"
        // React 18 has no typed `inert`; it keeps a closed drawer out of the tab order.
        {...({ inert: player ? undefined : '' } as object)}
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col border-l border-line bg-surface transition-transform motion-reduce:transition-none duration-250 ease-out ${player ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {player && (
          <>
            {/* Header (pinned) */}
            <div className="flex items-start justify-between p-4 border-b border-line shrink-0">
              <div className="flex items-center gap-2">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[player.status]}`} title={player.news || player.status}>
                  <span className="sr-only">{player.status}</span>
                </span>
                <div>
                  <p className="text-base font-semibold text-slate-100">{player.name}</p>
                  <div className="flex items-center gap-2">
                    <TeamBadge name={player.team.name} code={player.team.short_name} size="xs" />
                    <p className="text-xs text-slate-400">{player.team.name}</p>
                    <MinutesChip player={player} />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <PositionBadge position={player.position} />
                <button
                  ref={closeRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-300 transition-colors hov:bg-surface-raised hov:text-white act:bg-slate-700/60 focus:outline-none foc:outline foc:outline-2 foc:outline-accent-ring"
                >
                  <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M2 2l8 8M10 2l-8 8" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto">
            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-2 border-b border-line p-4">
              {[
                { label: 'Price',    value: `£${player.price.toFixed(1)}m` },
                { label: 'Form',     value: player.form.toFixed(1) },
                { label: 'Global %', value: `${player.global_ownership.toFixed(1)}%` },
                { label: 'Top-N %',  value: `${player.top_n_ownership.toFixed(1)}%` },
              ].map(({ label, value }) => (
                <Card key={label} variant="nested">
                  <p className="text-xs text-slate-400">{label}</p>
                  <p className="text-sm font-semibold text-slate-100 tabular-nums">{value}</p>
                </Card>
              ))}
              <Card variant="nested" className="col-span-2">
                <p className="text-xs text-slate-400">Effective Own % (multiplier-weighted)</p>
                <p className="text-sm font-semibold text-slate-100 tabular-nums">{player.effective_ownership.toFixed(1)}%</p>
              </Card>
            </div>

            {/* Differential */}
            <div className="px-4 py-3 border-b border-line">
              <p className="text-xs text-slate-400 mb-1">Differential (Top-N − Global)</p>
              <p className={`text-lg font-bold tabular-nums ${diffColor}`}>{diffSign}{diff.toFixed(1)}%</p>
              {player.news && (
                <p className="text-xs text-amber-400 mt-2">{player.news}</p>
              )}
            </div>

            {/* Set-piece duties */}
            <SetPieceDuties player={player} />

            {/* Recent points */}
            {player.recent_points.length > 0 && (
              <div className="px-4 py-3 border-b border-line">
                <p className="text-xs text-slate-400 mb-3">
                  Last {player.recent_points.length} GW points
                </p>
                <RecentPoints points={player.recent_points} />
              </div>
            )}

            {/* Minutes security */}
            {player.recent_minutes.length > 0 && (
              <div className="px-4 py-3 border-b border-line">
                <p className="text-xs text-slate-400 mb-3">
                  Last {player.recent_minutes.length} GW minutes
                </p>
                <MinutesSparkline minutes={player.recent_minutes} />
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Card variant="nested" className="px-3 py-2">
                    <p className="text-xs text-slate-400">Start rate</p>
                    <p className="text-sm font-semibold text-slate-100 tabular-nums">
                      {player.start_rate === null ? '—' : `${Math.round(player.start_rate * 100)}%`}
                    </p>
                  </Card>
                  <Card variant="nested" className="px-3 py-2">
                    <p className="text-xs text-slate-400">Mins / match</p>
                    <p className="text-sm font-semibold text-slate-100 tabular-nums">{player.avg_minutes}'</p>
                  </Card>
                </div>
                {/* Spelled out here because the chip's title is hover-only. */}
                {minutes?.tone === 'down' && (
                  <p className="mt-3 text-xs text-warn">Minutes down: {minutes.title}</p>
                )}
              </div>
            )}

            {/* Fixture run */}
            <div className="px-4 py-3">
              <p className="text-xs text-slate-400 mb-3">Fixture run ({player.fixtures.length} GWs)</p>
              <div className="flex flex-col gap-2">
                {player.fixtures.map((f, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <FixtureChip fixture={f} xg={f.xg} csPct={f.cs_pct} focusMode="overall" oppOvrForm={teams?.find(t => t.short_name === f.opp)?.ovr_form} currentGw={currentGw} />
                    <span className="text-xs text-slate-400">{new Date(f.kickoff).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                  </div>
                ))}
              </div>
            </div>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
