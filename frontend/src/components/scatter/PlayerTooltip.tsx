import type { Fixture, Player } from '../../types/player';
import { NextFixtureLines } from './NextFixtureLines';

interface Props {
  player:  Player;
  avgFdr:  number;
  nextFixtures: Fixture[];
}

export function PlayerTooltip({ player, avgFdr, nextFixtures }: Props) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm min-w-[180px]">
      <div className="font-semibold text-gray-900 mb-1 flex items-center gap-1.5">
        {player.name}
        {player.must_have && (
          <span className="text-xs font-medium text-amber-600 bg-amber-100 rounded px-1 py-px">
            ★ Must-have
          </span>
        )}
        {player.watchlist && (
          <span className="text-xs font-medium text-cyan-700 bg-cyan-100 rounded px-1 py-px">
            ◆ Watchlist
          </span>
        )}
      </div>
      <div className="text-gray-500 text-xs mb-2">
        {player.team.short_name} · {player.position} · £{player.price.toFixed(1)}m
      </div>
      <div className="space-y-0.5 text-xs text-gray-700">
        <div className="flex justify-between gap-4">
          <span>Form</span>
          <span className="font-medium">{player.form.toFixed(1)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Global own</span>
          <span className="font-medium">{player.global_ownership.toFixed(1)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Top-N own</span>
          <span className="font-medium">{player.top_n_ownership.toFixed(1)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Effective own</span>
          <span className="font-medium">{player.effective_ownership.toFixed(1)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Avg FDR</span>
          <span className="font-medium">{avgFdr.toFixed(2)}</span>
        </div>
        <NextFixtureLines fixtures={nextFixtures} />
      </div>
    </div>
  );
}
