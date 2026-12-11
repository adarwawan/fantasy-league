import { useCallback, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useScatter } from '../../hooks/useScatter';
import { ScatterPlot } from './ScatterPlot';
import { AxisSelector, AXIS_OPTIONS, axisPositions, type AxisKey } from './AxisSelector';
import { PlayerDrawer } from '../players/PlayerDrawer';
import { FilterBar } from '../ui/FilterBar';
import { Field } from '../ui/Field';
import { PositionFilter, type Position } from '../ui/PositionFilter';
import { EmptyState } from '../ui/EmptyState';
import { fixturesInGW, nextGameweek, oddsPerFixture } from '../../utils/nextFixture';
import { PriceRange } from '../ui/PriceRange';
import { ErrorState } from '../ui/ErrorState';
import { PanelSkeleton } from '../ui/Skeletons';
import { priceCeiling, priceFloor } from '../../utils/price';
import type { Player } from '../../types/player';


// Thresholds below which a player is "fringe" (only hidden when BOTH are met).
const FORM_FLOOR = 2.5;
const OWNERSHIP_FLOOR = 2; // percent global ownership

function getAxisParam(sp: URLSearchParams, key: string, fallback: AxisKey): AxisKey {
  const v = sp.get(key);
  return AXIS_OPTIONS.some(o => o.value === v) ? (v as AxisKey) : fallback;
}

/**
 * The scatter-plot view of the player pool. Lives inside the Players page as
 * an alternate "Plot" view (toggled via the `view` search param), so it owns
 * its own data fetch (useScatter), loading/error states, and inspect drawer.
 */
export function ScatterView() {
  const { game = 'fpl' } = useParams<{ game: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);

  const { data, isLoading, isError, refetch } = useScatter(game);

  // Bounds track the cheapest/most expensive loaded player, so in-season price
  // moves stay reachable; they are also the default (unfiltered) min/max.
  const priceMin = priceFloor(data?.players);
  const priceMax = priceCeiling(data?.players);

  const xAxis    = getAxisParam(searchParams, 'x', 'global_ownership');
  const yAxis    = getAxisParam(searchParams, 'y', 'form');
  const allowed  = axisPositions(xAxis, yAxis);
  const posParam = searchParams.get('pos') as Position | null;
  const pos      = posParam && allowed && !allowed.includes(posParam) ? null : posParam;
  const maxPrice = searchParams.has('max_price')
    ? parseFloat(searchParams.get('max_price')!)
    : priceMax;

  function set(updates: Record<string, string | undefined>) {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v === undefined) next.delete(k);
      else next.set(k, v);
    }
    setSearchParams(next, { replace: true });
  }

  const minPrice = searchParams.has('min_price') ? parseFloat(searchParams.get('min_price')!) : priceMin;

  // "Fringe" = barely owned AND out of form — noise on the plot. Hidden by
  // default (must-haves and watchlist are always kept). Toggle with the `all` param.
  const showAll = searchParams.get('all') === '1';

  const priceScoped: Player[] = (data?.players ?? []).filter(p => {
    if (pos && p.position !== pos) return false;
    if (allowed && !allowed.includes(p.position)) return false;
    if (p.price < minPrice) return false;
    if (p.price > maxPrice) return false;
    return true;
  });

  const isFringe = (p: Player): boolean =>
    !p.must_have && !p.watchlist && p.form < FORM_FLOOR && p.global_ownership < OWNERSHIP_FLOOR;

  const visible: Player[] = showAll ? priceScoped : priceScoped.filter(p => !isFringe(p));
  const hiddenCount = priceScoped.length - visible.length;

  // Odds axes have no value for a blank or an unpriced fixture; leave those off and say so.
  const nextGW = nextGameweek(data?.players ?? []);
  const oddsKeys = [xAxis, yAxis].flatMap(a =>
    a === 'next_cs_pct' ? ['cs_pct' as const] : a === 'next_xg' ? ['xg' as const] : []);
  let blank = 0;
  let unpriced = 0;
  const filtered = oddsKeys.length === 0 ? visible : visible.filter(p => {
    const fixtures = fixturesInGW(p, nextGW);
    if (!fixtures.length) { blank++; return false; }
    if (oddsKeys.some(k => oddsPerFixture(fixtures, k) === null)) { unpriced++; return false; }
    return true;
  });
  const leftOff = [
    blank > 0 && `${blank} blank`,
    unpriced > 0 && `${unpriced} without odds`,
  ].filter(Boolean).join(', ');

  const handlePlayerClick = useCallback((p: Player) => setSelectedPlayer(p), []);
  const handleDrawerClose = useCallback(() => setSelectedPlayer(null), []);

  if (isLoading) return (
    <PanelSkeleton height="h-[480px]" />
  );
  if (isError || !data) return (
    <ErrorState what="player plot data" onRetry={() => refetch()} />
  );

  return (
    <>
      <FilterBar summary={[
        `${filtered.length} players`,
        oddsKeys.length > 0 && nextGW !== null && `GW${nextGW} odds, per fixture`,
        leftOff && `left off: ${leftOff}`,
        'click a dot to inspect',
      ].filter(Boolean).join(' · ')}>
        <Field label="X axis" htmlFor="axis-x">
          <AxisSelector label="X" value={xAxis} onChange={v => set({ x: v })} />
        </Field>
        <Field label="Y axis" htmlFor="axis-y">
          <AxisSelector label="Y" value={yAxis} onChange={v => set({ y: v })} />
        </Field>

        <Field label="Position">
          <PositionFilter value={pos} allowed={allowed} onChange={p => set({ pos: p })} />
        </Field>

        <Field label="Price (£m)">
          <PriceRange
            min={String(minPrice)}
            max={String(maxPrice)}
            onMinChange={v => set({ min_price: parseFloat(v) <= priceMin ? undefined : v })}
            onMaxChange={v => set({ max_price: parseFloat(v) >= priceMax ? undefined : v })}
            minBound={priceMin}
            maxBound={priceMax}
          />
        </Field>

        {/* Hide fringe players (low form + low ownership) */}
        <label className="flex cursor-pointer select-none items-center gap-2 pb-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={!showAll}
            onChange={e => set({ all: e.target.checked ? undefined : '1' })}
            className="h-3.5 w-3.5 accent-indigo-600"
          />
          Hide fringe
          {!showAll && hiddenCount > 0 && (
            <span className="text-slate-500">({hiddenCount} hidden)</span>
          )}
        </label>
      </FilterBar>

      {filtered.length === 0 && unpriced > 0 ? (
        <EmptyState what={`odds for GW${nextGW}`} hint="They appear once bookmakers price the fixtures." />
      ) : (
        <ScatterPlot
          players={filtered}
          xAxis={xAxis}
          yAxis={yAxis}
          nextGW={nextGW}
          onPlayerClick={handlePlayerClick}
        />
      )}

      <PlayerDrawer player={selectedPlayer} onClose={handleDrawerClose} />
    </>
  );
}
