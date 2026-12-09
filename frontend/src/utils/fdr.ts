// Fixture Difficulty Rating colours: a soft diverging green → grey → red scale.
// Lightness is symmetric (dark green → soft green → calm grey → soft rose → deep
// red), so the easy/hard poles carry the visual weight while the light tints stay
// gentle on the eyes. Each fill pairs with a same-family text colour for strong,
// glare-free contrast on both light tables and dark cards.
export const fdrColours: Record<number, { bg: string; text: string }> = {
  1: { bg: 'bg-[color:var(--fdr-1)]', text: 'text-[color:var(--fdr-1-ink)]' },
  2: { bg: 'bg-[color:var(--fdr-2)]', text: 'text-[color:var(--fdr-2-ink)]' },
  3: { bg: 'bg-[color:var(--fdr-3)]', text: 'text-[color:var(--fdr-3-ink)]' },
  4: { bg: 'bg-[color:var(--fdr-4)]', text: 'text-[color:var(--fdr-4-ink)]' },
  5: { bg: 'bg-[color:var(--fdr-5)]', text: 'text-[color:var(--fdr-5-ink)]' },
};

export function fdrLabel(difficulty: number): string {
  const labels: Record<number, string> = { 1: 'Very Easy', 2: 'Easy', 3: 'Medium', 4: 'Hard', 5: 'Very Hard' };
  return labels[difficulty] ?? 'Unknown';
}

/**
 * Map an opponent's ovr_form to chip colours: high form = tough opponent = red.
 * Reuses the FDR palette so form-based chips sit on the same scale as plain FDR
 * chips. Only meaningful once enough of the season has been played (see the
 * GW-5 gate in FixtureChip) — early on there isn't enough form to trust.
 */
export function ovrFormColour(ovr: number): { bg: string; text: string } {
  if (ovr >= 2.5) return fdrColours[5]; // strong opponent = hard
  if (ovr >= 1.5) return fdrColours[3]; // average opponent = neutral
  return fdrColours[2];                 // weak opponent = easy
}
