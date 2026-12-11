import type { Fixture, Player } from '../types/player';

/** The upcoming gameweek: the earliest one any player still has a fixture in. */
export function nextGameweek(players: Player[]): number | null {
  const gws = players.flatMap(p => p.fixtures.map(f => f.gw));
  return gws.length ? Math.min(...gws) : null;
}

/** A player's fixtures in that gameweek: none for a blank, two for a double. */
export function fixturesInGW(player: Player, gw: number | null): Fixture[] {
  return player.fixtures.filter(f => f.gw === gw);
}

/**
 * A gameweek's odds figure over any number of fixtures. xG is summed, so extra
 * matches show their extra goals. Clean sheet % is the chance of at least one,
 * 1 − Π(1 − p), treating matches as independent. Null when the club blanks or any
 * of its fixtures is unpriced, so a missing number is never plotted as zero.
 */
export function gameweekOdds(fixtures: Fixture[], key: 'cs_pct' | 'xg'): number | null {
  if (!fixtures.length) return null;
  let xg = 0;
  let noCleanSheet = 1;
  for (const f of fixtures) {
    const v = f[key];
    if (v == null) return null;
    xg += v;
    noCleanSheet *= 1 - v / 100;
  }
  return key === 'xg' ? xg : (1 - noCleanSheet) * 100;
}
