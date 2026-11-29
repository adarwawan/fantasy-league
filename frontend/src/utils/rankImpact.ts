import type { Player } from '../types/player';

// Rank impact compares your squad with managers "near your rank", approximated
// by two backend tiers: plain Top-N ownership (selectable tier) and effective
// ownership in the Top 1k. Delta = your share − the tier's share, in points:
//   > 0  you gain rank when the player scores (differential)
//   < 0  you lose rank when the player scores (threat)
// The planner has no starting XI or armband, so an owned player counts as 100%
// on both scales. That is why an owned player can still be an EO threat: a
// heavily captained player sits above 100% EO in the Top 1k.
export const DIFFERENTIAL_MIN = 50; // delta above this → differential
export const THREAT_MAX = -30;      // delta below this → threat
export const EO_TIER = 1000;

const OWNED_SHARE = 100;

export interface RankImpact {
  player:    Player;
  owned:     boolean;
  topNDelta: number;
  eoDelta:   number | null; // null when the player is missing from the EO tier response
}

export function computeRankImpact(
  topNPlayers: Player[],
  eoById: Map<string, number>,
  squadIds: Set<string>,
): { differentials: RankImpact[]; threats: RankImpact[] } {
  const differentials: RankImpact[] = [];
  const threats: RankImpact[] = [];

  for (const player of topNPlayers) {
    const owned = squadIds.has(player.id);
    const mine = owned ? OWNED_SHARE : 0;
    const eo = eoById.get(player.id);
    const impact: RankImpact = {
      player,
      owned,
      topNDelta: mine - player.top_n_ownership,
      eoDelta: eo === undefined ? null : mine - eo,
    };
    // Either lens crossing the line qualifies; both values are shown so the
    // user can tell squad-overlap risk from captaincy risk.
    const deltas = [impact.topNDelta, impact.eoDelta].filter((d): d is number => d !== null);
    if (owned && deltas.some(d => d > DIFFERENTIAL_MIN)) differentials.push(impact);
    if (deltas.some(d => d < THREAT_MAX)) threats.push(impact);
  }

  differentials.sort((a, b) => strongest(b, Math.max) - strongest(a, Math.max));
  threats.sort((a, b) => strongest(a, Math.min) - strongest(b, Math.min));
  return { differentials, threats };
}

function strongest(r: RankImpact, pick: (...n: number[]) => number): number {
  return r.eoDelta === null ? r.topNDelta : pick(r.topNDelta, r.eoDelta);
}

export function formatDelta(d: number): string {
  const rounded = Math.round(d);
  return `${rounded > 0 ? '+' : ''}${rounded}%`;
}
