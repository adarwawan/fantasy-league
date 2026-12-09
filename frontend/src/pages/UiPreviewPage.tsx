import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Select } from '../components/ui/Select';
import { SearchInput } from '../components/ui/SearchInput';
import { PriceRange } from '../components/ui/PriceRange';
import { Field } from '../components/ui/Field';

// Dev-only gallery (route /ui, not built into production). Every interactive control is shown in all
// eight states. Hover, focus and active are forced with the .is-hover, .is-focus and .is-active
// classes that the hov:, foc: and act: variants in tailwind.config.js also match.

const STATES = ['Default', 'Hover', 'Focus', 'Active', 'Disabled', 'Loading', 'Error', 'Success'] as const;
type StateName = (typeof STATES)[number];

const FORCE: Partial<Record<StateName, string>> = { Hover: 'is-hover', Focus: 'is-focus', Active: 'is-active' };

function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="text-lg font-semibold text-slate-100">{title}</h2>
      <p className="mb-3 mt-1 max-w-2xl text-sm text-slate-400">{note}</p>
      <div className="divide-y divide-line rounded-xl border border-line bg-surface">{children}</div>
    </section>
  );
}

function Row({ state, children }: { state: StateName; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-4 px-4 py-3">
      <span className="text-xs text-slate-500">{state}</span>
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </div>
  );
}

const VIEW_OPTIONS = [
  { value: 'table', label: 'Table' },
  { value: 'plot', label: 'Plot' },
] as const;
const POSITION_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'gk', label: 'GK' },
  { value: 'def', label: 'DEF', disabled: true },
] as const;
const SELECT_OPTIONS = [
  { value: 'a', label: 'Global %' },
  { value: 'b', label: 'Form' },
];

export default function UiPreviewPage() {
  const [view, setView] = useState<'table' | 'plot'>('table');
  const [pos, setPos] = useState<'all' | 'gk' | 'def'>('all');
  const [sel, setSel] = useState('a');
  const [q, setQ] = useState('');
  const [min, setMin] = useState('4');
  const [max, setMax] = useState('9');

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 md:px-8">
      <div className="mx-auto max-w-5xl">
        <h1 className="mb-1 text-xl font-semibold">Controls, all states</h1>
        <p className="mb-8 max-w-2xl text-sm text-slate-400">
          Development preview. Each row forces one state so it can be read without a pointer.
        </p>

        <Section title="Button" note="Primary, secondary and ghost. Loading keeps the label and ignores clicks; error and success replace the variant.">
          {STATES.map((s) => {
            const common = {
              className: FORCE[s] ?? '',
              disabled: s === 'Disabled',
              loading: s === 'Loading',
              status: s === 'Error' ? ('error' as const) : s === 'Success' ? ('success' as const) : undefined,
            };
            return (
              <Row key={s} state={s}>
                <Button {...common}>Load team</Button>
                <Button variant="secondary" {...common}>Clear filters</Button>
                <Button variant="ghost" {...common}>Cancel</Button>
              </Row>
            );
          })}
        </Section>

        <Section title="Segmented control" note="The one toggle group. The selected option is a tinted fill with an accent edge; the DEF option is disabled in every row.">
          {STATES.map((s) => (
            <Row key={s} state={s}>
              <SegmentedControl
                label={`Preview ${s}`}
                options={VIEW_OPTIONS}
                value={view}
                onChange={setView}
                optionClassName={FORCE[s]}
                disabled={s === 'Disabled'}
                loading={s === 'Loading'}
                status={s === 'Error' ? 'error' : s === 'Success' ? 'success' : undefined}
              />
              <SegmentedControl
                label={`Preview position ${s}`}
                size="sm"
                options={POSITION_OPTIONS}
                value={pos}
                onChange={setPos}
                optionClassName={FORCE[s]}
                disabled={s === 'Disabled'}
                loading={s === 'Loading'}
                status={s === 'Error' ? 'error' : s === 'Success' ? 'success' : undefined}
              />
            </Row>
          ))}
        </Section>

        <Section title="Inputs" note="Search, select and the price pair share one height, radius and outline.">
          {STATES.map((s) => {
            const status = s === 'Error' ? ('error' as const) : s === 'Success' ? ('success' as const) : undefined;
            return (
              <Row key={s} state={s}>
                <Field label="Search player">
                  <SearchInput
                    value={q} onChange={setQ} placeholder="e.g. Salah"
                    inputClassName={FORCE[s]} disabled={s === 'Disabled'} loading={s === 'Loading'} status={status}
                  />
                </Field>
                <Field label="Sort by">
                  <Select
                    label={`Sort ${s}`} value={sel} onChange={setSel} options={SELECT_OPTIONS}
                    className={FORCE[s]} disabled={s === 'Disabled'} loading={s === 'Loading'} status={status}
                  />
                </Field>
                <Field label="Price (£m)">
                  <PriceRange
                    min={min} max={max} onMinChange={setMin} onMaxChange={setMax}
                    inputClassName={FORCE[s]} disabled={s === 'Disabled'} status={status}
                  />
                </Field>
              </Row>
            );
          })}
        </Section>
      </div>
    </div>
  );
}
