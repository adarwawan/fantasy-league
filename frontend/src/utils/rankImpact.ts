import type { Player } from '../types/player';

// Rank impact compares your squad with managers "near your rank", approximated
// by two backend tiers: plain Top-N ownership (selectable tier) and effective
// ownership in the Top 1k. Delta = your share − the tier's share, in points:
//   > 0  you gain rank when the player scores (differential)
//   < 0  you lose rank when the player scores (threat)
// Each lens compares like with like:
//   Top-N ownership counts squads, including managers who bench the player, so
//   an owned player is 100% there whatever his lineup role.
//   EO counts starters × armband, so your share is multiplier × 100 (bench 0,
//   start 100, captain 200). Benching a template player turns him into an EO
//   threat; captaining one covers it.
export const DIFFERENTIAL_MIN = 50; // delta above this → differential
export const THREAT_MAX = -30;      // delta below this → threat
export const EO_TIER = 1000;

export type LineupRole = 'start' | 'bench' | 'captain';

export const ROLE_MULTIPLIER: Record<LineupRole, number> = { bench: 0, start: 1, captain: 2 };

const OWNED_SHARE = 100;

export interface RankImpact {
  player:     Player;
  owned:      boolean;
  multiplier: number;        // 0 when not owned or benched
  topNDelta:  number;
  eoDelta:    number | null; // null when the player is missing from the EO tier response
}

export function computeRankImpact(
  topNPlayers: Player[],
  eoById: Map<string, number>,
  multiplierById: Map<string, number>, // every squad player, benched ones as 0
): { differentials: RankImpact[]; threats: RankImpact[] } {
  const differentials: RankImpact[] = [];
  const threats: RankImpact[] = [];

  for (const player of topNPlayers) {
    const multiplier = multiplierById.get(player.id);
    const owned = multiplier !== undefined;
    const eo = eoById.get(player.id);
    const impact: RankImpact = {
      player,
      owned,
      multiplier: multiplier ?? 0,
      topNDelta: (owned ? OWNED_SHARE : 0) - player.top_n_ownership,
      eoDelta: eo === undefined ? null : (multiplier ?? 0) * OWNED_SHARE - eo,
    };
    // Either lens crossing the line qualifies; both values are shown so the
    // user can tell squad-overlap risk from captaincy risk. A benched player
    // can't climb you any rank, so he is never a differential.
    const deltas = [impact.topNDelta, impact.eoDelta].filter((d): d is number => d !== null);
    if (impact.multiplier > 0 && deltas.some(d => d > DIFFERENTIAL_MIN)) differentials.push(impact);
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
