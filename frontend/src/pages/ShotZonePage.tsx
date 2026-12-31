import { useEffect, useMemo, useState } from 'react';
import { useShotZoneSummary, useShotZoneTeam, useShotZoneTeams } from '../hooks/useShotZone';
import { QueryBoundary } from '../components/ui/QueryBoundary';
import { ErrorState } from '../components/ui/ErrorState';
import { PanelSkeleton } from '../components/ui/Skeletons';
import { PageHeader } from '../components/layout/PageHeader';
import { usePageTitle } from '../hooks/usePageTitle';
import { Card } from '../components/ui/Card';
import { FilterBar } from '../components/ui/FilterBar';
import { Field } from '../components/ui/Field';
import { Select } from '../components/ui/Select';
import { SearchInput } from '../components/ui/SearchInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { TeamBadge } from '../components/ui/TeamBadge';
import { StaleDataNotice } from '../components/ui/StaleDataNotice';
import { ZoneDiagram } from '../components/shotzone/ZoneDiagram';
import { TakenTable } from '../components/shotzone/TakenTable';
import { ConcededStats } from '../components/shotzone/ConcededStats';
import type { Zone, ZoneTab } from '../types/shotzone';

type Mode = 'taken' | 'conceded';

const ZONES: Zone[] = ['center', 'left', 'right', 'outside'];

export function ShotZonePage() {
  const { data: teamsData, isLoading: teamsLoading, isError: teamsError, refetch: refetchTeams } = useShotZoneTeams();

  const [mode, setMode] = useState<Mode>('taken');
  const [team, setTeam] = useState<string | undefined>(undefined);
  const [zoneTab, setZoneTab] = useState<ZoneTab>('overall');
  const [search, setSearch] = useState('');
  const [minShots, setMinShots] = useState(0);

  const { data: summary } = useShotZoneSummary();

  const teams = teamsData?.teams ?? [];
  const totalByTeam = new Map((summary?.teams ?? []).map((t) => [t.team, t]));

  usePageTitle('Shot Zones');

  // Default to the first team once the list loads.
  useEffect(() => {
    if (!team && teams.length > 0) setTeam(teams[0]);
  }, [team, teams]);

  const { data: detail, isLoading: detailLoading, isError: detailError, refetch: refetchDetail } = useShotZoneTeam(team);

  const zoneTotals = useMemo(() => {
    const empty = { shots: 0, goals: 0, xg: 0 };
    const totals: Record<Zone, { shots: number; goals: number; xg: number }> = {
      center: { ...empty }, left: { ...empty }, right: { ...empty }, outside: { ...empty },
    };
    if (!detail) return totals;
    if (mode === 'taken') {
      for (const zone of ZONES) {
        const rows = detail.taken[zone];
        totals[zone] = rows.reduce(
          (acc, r) => ({ shots: acc.shots + r.shots, goals: acc.goals + r.goals, xg: acc.xg + r.xg }),
          { shots: 0, goals: 0, xg: 0 },
        );
      }
    } else {
      for (const zone of ZONES) totals[zone] = detail.conceded[zone];
    }
    return totals;
  }, [detail, mode]);

  const header = (
    <PageHeader
      title="Shot Zones"
      description="Open play only, observed from match shot data — who shoots (and scores) from where, and which teams concede the most from each zone."
      meta={teamsData ? `Last ${teamsData.window_matches} matches` : undefined}
    />
  );

  if (teamsLoading || teamsError || teams.length === 0) {
    return (
      <div>
        {header}
        <QueryBoundary
          isLoading={teamsLoading}
          isError={teamsError}
          isEmpty={teams.length === 0}
          onRetry={() => refetchTeams()}
          what="shot-zone data"
          emptyHint="Signals appear once matches have been played and synced."
          skeleton={<PanelSkeleton />}
        >
          {null}
        </QueryBoundary>
      </div>
    );
  }

  return (
    <div>
      {header}

      <StaleDataNotice updatedAt={teamsData?.updated_at} />

      <FilterBar>
        <Field label="Show">
          <SegmentedControl
            label="Shot direction"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'taken', label: 'Shots taken' },
              { value: 'conceded', label: 'Shots conceded' },
            ]}
          />
        </Field>
        <Field label="Team" htmlFor="shotzone-team">
          <Select
            id="shotzone-team"
            value={team ?? ''}
            onChange={setTeam}
            options={teams.map((t) => {
              const tot = totalByTeam.get(t);
              const n = tot ? (mode === 'taken' ? tot.taken : tot.conceded) : undefined;
              return { value: t, label: n === undefined ? t : `${t} (${n})` };
            })}
          />
        </Field>
      </FilterBar>

      {detailLoading && <PanelSkeleton />}
      {detailError && (
        <ErrorState what="this team's shot-zone data" onRetry={() => refetchDetail()} />
      )}

      {detail && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
          <Card variant="panel" className="!p-4 sm:!p-5">
            {team && (
              <div className="mb-4 flex items-center gap-3">
                <TeamBadge name={team} size="lg" />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-lg font-bold leading-tight text-slate-100">{team}</h2>
                  <p className="text-xs text-slate-400">
                    {mode === 'conceded' ? 'Shots conceded, as the attackers saw the pitch' : 'Shots taken'}, last {detail.window_matches} matches
                  </p>
                </div>
                <SegmentedControl
                  label="Zone filter"
                  size="sm"
                  value={zoneTab === 'overall' ? 'overall' : null}
                  onChange={setZoneTab}
                  options={[{ value: 'overall', label: 'Overall' }]}
                />
              </div>
            )}
            <ZoneDiagram totals={zoneTotals} activeTab={zoneTab} onSelect={setZoneTab} />
          </Card>

          <Card variant="panel">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-slate-100">{zoneHeading(zoneTab, mode)}</h3>
              <p className="text-xs text-slate-400">
                {mode === 'conceded' ? 'Conceded, ' : ''}{zoneLabel(zoneTab)}{mode === 'conceded' ? defenceSide(zoneTab) : ''}, observed over the last {detail.window_matches} matches
              </p>
            </div>

            {mode === 'taken' && (
              <FilterBar>
                <Field label="Search player" htmlFor="shotzone-search">
                  <SearchInput id="shotzone-search" value={search} onChange={setSearch} placeholder="e.g. Salah" />
                </Field>
                <Field label="Min shots" htmlFor="shotzone-min">
                  <Select
                    id="shotzone-min"
                    value={minShots}
                    onChange={(v) => setMinShots(Number(v))}
                    options={[
                      { value: 0, label: 'Any' },
                      { value: 3, label: '3+' },
                      { value: 5, label: '5+' },
                    ]}
                  />
                </Field>
              </FilterBar>
            )}

            {mode === 'taken' ? (
              <TakenTable rows={detail.taken[zoneTab]} search={search} minShots={minShots} />
            ) : (
              <ConcededStats totals={detail.conceded[zoneTab]} />
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

function zoneHeading(tab: ZoneTab, mode: Mode): string {
  if (mode === 'conceded') return tab === 'overall' ? 'Where they concede' : 'Conceded from this zone';
  return tab === 'overall' ? 'Top shooters' : 'Top shooters from this zone';
}

function zoneLabel(tab: ZoneTab): string {
  switch (tab) {
    case 'overall': return 'overall';
    case 'center':  return 'close to goal, center';
    case 'left':    return 'close to goal, right';
    case 'right':   return 'close to goal, left';
    case 'outside': return 'further out';
  }
}

// Conceded zones keep the attackers' frame (same events as shots taken), so the attackers' right
// is the defending team's left side.
function defenceSide(tab: ZoneTab): string {
  if (tab === 'left') return " (the defence's left side)";
  if (tab === 'right') return " (the defence's right side)";
  return '';
}
