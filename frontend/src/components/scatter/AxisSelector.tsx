import { Select } from '../ui/Select';
import type { Position } from '../ui/PositionFilter';

export type AxisKey = 'global_ownership' | 'top_n_ownership' | 'effective_ownership' | 'form' | 'avg_fdr' | 'next_cs_pct' | 'next_xg';

export const AXIS_OPTIONS: { value: AxisKey; label: string }[] = [
  { value: 'global_ownership', label: 'Global Own %' },
  { value: 'top_n_ownership', label: 'Top-N Own %' },
  { value: 'effective_ownership', label: 'Effective Own %' },
  { value: 'form',            label: 'Form' },
  { value: 'avg_fdr',         label: 'Avg FDR (next 3)' },
  { value: 'next_cs_pct',     label: 'Chance of a clean sheet (next GW)' },
  { value: 'next_xg',         label: 'Team xG (next GW)' },
];

/**
 * Positions an odds axis is meaningful for (a clean sheet scores for defenders, team xG for
 * attackers). Null = no restriction, including when both odds axes are compared directly.
 */
export function axisPositions(x: AxisKey, y: AxisKey): readonly Position[] | null {
  const cs = x === 'next_cs_pct' || y === 'next_cs_pct';
  const xg = x === 'next_xg' || y === 'next_xg';
  if (cs === xg) return null;
  return cs ? ['GK', 'DEF'] : ['MID', 'FWD'];
}

interface Props {
  label:    string;
  value:    AxisKey;
  onChange: (v: AxisKey) => void;
}

export function AxisSelector({ label, value, onChange }: Props) {
  return (
    <Select
      id={`axis-${label.toLowerCase()}`}
      label={`${label} axis`}
      value={value}
      onChange={v => onChange(v as AxisKey)}
      options={AXIS_OPTIONS}
    />
  );
}
