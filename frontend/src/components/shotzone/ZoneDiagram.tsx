import type { KeyboardEvent } from 'react';
import type { Zone, ZoneTab } from '../../types/shotzone';

interface ZoneTotals { shots: number; goals: number; xg: number }

interface Props {
  totals:     Record<Zone, ZoneTotals>;
  activeTab:  ZoneTab;
  onSelect:   (tab: ZoneTab) => void;
}

// The attacking half of the pitch, goal at the top, drawn at 10 units per metre
// (68m wide, 52.5m deep). Zone edges are the backend's thresholds (shotzone/types.go):
// box line at x=0.83 (17.85m from goal line) and flank splits at y=0.40 / 0.60 of the width,
// so the three close zones run out to the touchlines (beside the real box too) and are labelled
// by distance from goal, not as 'inside the box'. The lines drawn in white are the real pitch markings
// for orientation; the zones are what the data is bucketed by.
const W = 680;
const DEPTH = 525;
const BOX_D = 178.5;
const SPLIT_LO = 0.4 * W;
const SPLIT_HI = 0.6 * W;
const STRIPES = 8;

interface ZoneBox { zone: Zone; name: string; x: number; y: number; w: number; h: number }

// Mirrored for display: the backend's 'left' (y < 0.40) is the attacker's right side. Viewed
// facing goal, the attacker's right is the viewer's right, so that zone is drawn on the right
// and labelled 'Close right' (checked: a right winger leads the backend's 'left' zone).
// The Zone keys stay the backend's.
const ZONE_BOXES: ZoneBox[] = [
  { zone: 'right',   name: 'Close left',  x: 0,        y: 0,     w: W - SPLIT_HI,       h: BOX_D },
  { zone: 'center',  name: 'Close center', x: SPLIT_LO, y: 0,     w: SPLIT_HI - SPLIT_LO, h: BOX_D },
  { zone: 'left',    name: 'Close right', x: SPLIT_HI, y: 0,     w: SPLIT_LO,           h: BOX_D },
  { zone: 'outside', name: 'Further out', x: 0,        y: BOX_D, w: W,                  h: DEPTH - BOX_D },
];

const fmtXg = (n: number) => n.toFixed(1);

export function ZoneDiagram({ totals, activeTab, onSelect }: Props) {
  // Heat follows xG, not shot count: counts overweight low-value long shots, xG shows where the danger is.
  const maxXg = Math.max(0.01, ...ZONE_BOXES.map((b) => totals[b.zone].xg));
  const total = ZONE_BOXES.reduce((n, b) => n + totals[b.zone].shots, 0);

  const toggle = (zone: Zone) => onSelect(activeTab === zone ? 'overall' : zone);
  const onKey = (zone: Zone) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(zone); }
  };

  return (
    <div>
      <svg
        viewBox="-14 -46 708 596"
        role="group"
        aria-label={`Shot zones on the attacking half of the pitch. ${total} open-play shots in total.`}
        className="mx-auto block w-full max-w-[28rem]"
      >
        {/* Mown stripes */}
        {Array.from({ length: STRIPES }, (_, i) => (
          <rect
            key={i} x={0} y={(DEPTH / STRIPES) * i} width={W} height={DEPTH / STRIPES + 0.5}
            fill={i % 2 === 0 ? 'var(--pitch-a)' : 'var(--pitch-b)'}
          />
        ))}

        {/* Zone heat: opacity follows each zone's share of the busiest zone's shots */}
        {ZONE_BOXES.map(({ zone, name, x, y, w, h }) => {
          const t = totals[zone];
          const active = activeTab === zone;
          const dim = activeTab !== 'overall' && !active;
          const heat = t.xg / maxXg;
          const cx = x + w / 2;
          const wide = zone === 'outside';
          const top = y + (wide ? 160 : 106);
          return (
            <g
              key={zone}
              role="button"
              tabIndex={0}
              aria-pressed={active}
              aria-label={`${name}: ${t.shots} shots, ${t.goals} goals, ${fmtXg(t.xg)} expected goals`}
              onClick={() => toggle(zone)}
              onKeyDown={onKey(zone)}
              className="zone-hit cursor-pointer focus:outline-none"
            >
              <rect
                className="zone-fill"
                x={x} y={y} width={w} height={h}
                fill="var(--zone-heat)"
                fillOpacity={dim ? 0.03 : 0.05 + 0.4 * heat ** 1.6}
              />
              <rect
                className="zone-edge"
                x={x + 3} y={y + 3} width={w - 6} height={h - 6}
                fill="none" stroke="var(--zone-edge)" strokeWidth={active ? 5 : 0}
              />
              <g opacity={dim ? 0.45 : 1} stroke="var(--pitch-a)" strokeWidth={5} strokeLinejoin="round" paintOrder="stroke">
                <text x={cx} y={top - 40} textAnchor="middle" fontSize="23" fill="var(--pitch-ink-2)">{name}</text>
                <text x={cx} y={top + 22} textAnchor="middle" fontSize="62" fontWeight={600} fill="var(--pitch-ink)" className="tabular-nums">
                  {t.shots}
                </text>
                <text x={cx} y={top + 54} textAnchor="middle" fontSize="23" fill="var(--pitch-ink-2)" className="tabular-nums">
                  {wide ? `${t.goals} ${t.goals === 1 ? 'goal' : 'goals'}, ${fmtXg(t.xg)} xG` : `${fmtXg(t.xg)} xG`}
                </text>
              </g>
            </g>
          );
        })}

        {/* Pitch markings, never interactive */}
        <g fill="none" stroke="var(--pitch-line)" strokeOpacity={0.7} strokeWidth={3} pointerEvents="none">
          <rect x={0} y={0} width={W} height={DEPTH} />
          <rect x={138.5} y={0} width={403} height={165} />
          <rect x={248.5} y={0} width={183} height={55} />
          <path d="M 248.9 165 A 91.5 91.5 0 0 0 431.1 165" />
          <path d="M 0 525 H 680" />
          <path d="M 248.5 525 A 91.5 91.5 0 0 1 431.5 525" />
          <path d="M 0 10 A 10 10 0 0 0 10 0" transform="translate(0 0)" />
          <path d="M 670 0 A 10 10 0 0 0 680 10" />
          <path d="M 303.5 0 V -20 H 376.5 V 0" strokeWidth={4} stroke="var(--pitch-ink)" strokeOpacity={1} />
        </g>
        <circle cx={340} cy={110} r={4} fill="var(--pitch-line)" fillOpacity={0.7} pointerEvents="none" />
        {/* Box line the zones are cut on */}
        <path d="M 0 178.5 H 680" stroke="var(--zone-heat)" strokeOpacity={0.9} strokeWidth={3} strokeDasharray="10 8" fill="none" pointerEvents="none" />
        <text x={10} y={200} fontSize="18" fill="var(--pitch-ink-2)" pointerEvents="none">Zone line, about 18m from the goal line</text>
        <text x={340} y={-30} textAnchor="middle" fontSize="20" fill="var(--pitch-ink-2)" pointerEvents="none">Attacking goal</text>
      </svg>
      <p className="mt-2 text-center text-xs text-slate-500">
        Brighter zones carry more expected goals (xG). Select a zone to filter; select it again for overall.
      </p>
    </div>
  );
}
