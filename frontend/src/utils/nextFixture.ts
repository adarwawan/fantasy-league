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
 * A gameweek's odds figure. xG is summed, so a double shows its extra goals; clean
 * sheet % is averaged, since added percentages are no longer a chance (matches the
 * Teams page). Null when the club blanks or any of its fixtures is unpriced, so a
 * missing number is never plotted as zero.
 */
export function gameweekOdds(fixtures: Fixture[], key: 'cs_pct' | 'xg'): number | null {
  if (!fixtures.length) return null;
  let sum = 0;
  for (const f of fixtures) {
    const v = f[key];
    if (v == null) return null;
    sum += v;
  }
  return key === 'xg' ? sum : sum / fixtures.length;
}
