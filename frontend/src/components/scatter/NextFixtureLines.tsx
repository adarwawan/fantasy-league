import type { Fixture } from '../../types/player';

/** One line per next-gameweek fixture with its odds; used by the tooltip and the peek card. */
export function NextFixtureLines({ fixtures }: { fixtures: Fixture[] }) {
  return (
    <>
      {fixtures.map(f => (
        <div key={f.kickoff} className="flex justify-between gap-4 tabular-nums">
          <span>GW{f.gw} {f.opp} ({f.ha})</span>
          <span className="font-medium">
            CS {f.cs_pct == null ? '–' : `${f.cs_pct.toFixed(0)}%`} · xG {f.xg == null ? '–' : f.xg.toFixed(2)}
          </span>
        </div>
      ))}
    </>
  );
}
