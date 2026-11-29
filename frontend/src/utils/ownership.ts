export function formatTopN(n: number): string {
  return `Top ${n.toLocaleString()} %`;
}

// Top-N tiers the backend syncs per game (mirrors topNByGame in handler/players.go).
// The backend falls back to the largest tier for an unknown value.
export const TOP_N_OPTIONS: Record<string, readonly number[]> = {
  wcf: [100, 1000],
  fpl: [1000, 10000, 100000],
};

export function topNOptionsFor(game: string): readonly number[] {
  return TOP_N_OPTIONS[game] ?? TOP_N_OPTIONS['fpl'];
}

export function topNLabel(n: number): string {
  if (n >= 100000) return '100k';
  if (n >= 10000)  return '10k';
  if (n >= 1000)   return '1k';
  return String(n);
}
