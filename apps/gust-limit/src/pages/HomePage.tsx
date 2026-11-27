import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  ErrorPanel,
  FloatingPanel,
  Legend,
  LensBar,
  Skeleton,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  type TodayItem,
} from '@x10/shared/ui';

import { GUST_CONFIG } from '../domain/config';
import type { StructureAssessment } from '../domain/rules';
import { assessHour, loadGustState } from '../domain/store';
import type { Schema } from '../model';
import { WindsockRowScene, type WindsockLens } from '../stage/WindsockRowScene';

const LENSES: { value: WindsockLens; label: string; key: string }[] = [
  { value: 'utilisation', label: 'Utilisation', key: '1' },
  { value: 'fs', label: 'Overturning FS', key: '2' },
  { value: 'callby', label: 'Call-by', key: '3' },
  { value: 'dir', label: 'Wind dir', key: '4' },
  { value: 'kind', label: 'Kind', key: '5' },
];

export function HomePage() {
  const { store, isAdmin } = useApp<Schema>();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<WindsockLens>('utilisation');
  const [roleView, setRoleView] = useState<'director' | 'site'>(isAdmin ? 'director' : 'site');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hourIdx, setHourIdx] = useState<number>(33); // Peak gusty front by default

  const load = useCallback(() => loadGustState(store), [store]);
  const { data: state, loading, error, reload } = useAsync(load, [load]);
  usePolling(reload, 5000);

  const windHours = state?.windHours ?? [];
  const activeHour = windHours[Math.min(hourIdx, Math.max(0, windHours.length - 1))] ?? null;

  const assessments = useMemo<StructureAssessment[]>(() => {
    if (!state || !activeHour) return [];
    return assessHour(state, activeHour, windHours[0]?.hour);
  }, [state, activeHour, windHours]);

  const selected = useMemo(
    () => assessments.find((a) => a.structure.id === selectedId) ?? null,
    [assessments, selectedId],
  );

  // TodayPanel: 3–5 ranked items
  const todayItems = useMemo<TodayItem[]>(() => {
    const items: TodayItem[] = [];
    for (const a of assessments) {
      if (a.modelAction === 'close' || a.modelAction === 'strike') {
        items.push({
          id: `close-${a.structure.id}`,
          title: `${a.structure.label} · ${Math.round(a.utilisation * 100)}% limit`,
          meta: a.meanClosed ? `Mean wind ≥ ${a.structure.meanLimitKmh} km/h` : `G_h ${a.gustAtHeightKmh.toFixed(1)} km/h · FS ${a.overturningFs.toFixed(2)}`,
          severity: 'bad',
        });
      }
    }
    for (const a of assessments) {
      if (a.overturningFs < GUST_CONFIG.FS_RESTRICT && a.modelAction !== 'close') {
        items.push({
          id: `fs-${a.structure.id}`,
          title: `Low ballast margin · ${a.structure.label}`,
          meta: `FS ${a.overturningFs.toFixed(2)} (face ${a.structure.openFaceDeg}°)`,
          severity: 'warn',
        });
      }
    }
    return items.slice(0, 5);
  }, [assessments]);

  const handleTodaySelect = (item: TodayItem) => {
    const id = item.id.replace(/^(close|fs)-/, '');
    setSelectedId(id);
  };

  useHotkeys({
    '1': () => setLens('utilisation'),
    '2': () => setLens('fs'),
    '3': () => setLens('callby'),
    '4': () => setLens('dir'),
    '5': () => setLens('kind'),
    v: () => setRoleView((r) => (r === 'director' ? 'site' : 'director')),
    Escape: () => setSelectedId(null),
  });

  const closeCount = assessments.filter((a) => a.modelAction === 'close' || a.modelAction === 'strike').length;
  const restrictCount = assessments.filter((a) => a.modelAction === 'restrict').length;

  return (
    <AppShell immersive>
      {loading && !state ? (
        <div className="p-6"><Skeleton className="h-[60vh] w-full" /></div>
      ) : error ? (
        <div className="p-6"><ErrorPanel error={error} onRetry={reload} /></div>
      ) : state && activeHour ? (
        <StagePage
          label="Windsock row stage"
          view={view}
          title="Windsock row"
          meta={`${closeCount} close · ${restrictCount} restrict · G10 ${activeHour.gustKmh} km/h`}
          breadcrumb={[
            { label: state.event?.name ?? 'Gust Limit', onClick: () => setSelectedId(null) },
            ...(selected ? [{ label: selected.structure.label }] : []),
          ]}
          topRight={<ViewToggle value={view} onChange={setView} stageLabel="Windsocks" glass={view === 'stage'} />}
          lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
          legend={
            <Legend
              title="Sock calibration"
              collapsible
              items={[
                { color: '#1e293b', label: '≥ 100% limit (Horizontal · Close)' },
                { color: '#e09f3e', label: '85–99% or FS < 1.5 (Restrict)' },
                { color: '#94a3b8', label: '< 85% limit (Open)' },
              ]}
            />
          }
          bottomRight={
            <div className="flex items-center gap-2">
              <FloatingPanel className="flex items-center gap-2 px-3 py-1.5">
                <label htmlFor="hour-scrubber" className="font-mono text-xs text-muted">
                  H+{hourIdx} ({activeHour.hour.slice(11, 16)})
                </label>
                <input
                  id="hour-scrubber"
                  data-testid="hour-scrubber"
                  type="range"
                  min={0}
                  max={Math.max(0, windHours.length - 1)}
                  step={1}
                  value={hourIdx}
                  onChange={(e) => setHourIdx(Number(e.target.value))}
                  className="w-24 accent-[var(--accent-9)]"
                />
              </FloatingPanel>
              <ViewAsSwitch
                options={[
                  { value: 'director', label: 'Director' },
                  { value: 'site', label: 'Site mgr' },
                ]}
                value={roleView}
                onChange={(v) => setRoleView(v as 'director' | 'site')}
              />
            </div>
          }
          side={
            <div className="space-y-3">
              <TodayPanel
                bare
                items={todayItems}
                activeId={selectedId ? `close-${selectedId}` : undefined}
                onSelect={handleTodaySelect}
              />
              {selected && (
                <div className="rounded-lg border border-border bg-surface p-3 text-xs space-y-2" data-testid="structure-inspector">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-fg">{selected.structure.label}</div>
                      <div className="text-muted">
                        {selected.structure.kind} · {selected.structure.heightM} m H · {selected.structure.ballastKg} kg ballast
                      </div>
                    </div>
                    <Badge tone={selected.modelAction === 'close' ? 'bad' : selected.modelAction === 'restrict' ? 'warn' : 'ok'}>
                      {selected.modelAction}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-muted">
                    <span>Gust at height G_h</span>
                    <span className="text-right text-fg">{selected.gustAtHeightKmh.toFixed(1)} km/h</span>
                    <span>Utilisation u</span>
                    <span className="text-right text-fg">{Math.round(selected.utilisation * 100)}% ({Math.round(selected.sockAngleDeg)}°)</span>
                    <span>Overturning FS</span>
                    <span className="text-right text-fg">{selected.overturningFs.toFixed(2)}</span>
                    <span>Call-by</span>
                    <span className="text-right text-fg">{selected.callByIso ? selected.callByIso.slice(11, 16) : '—'}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-muted">
                      {roleView === 'director' ? 'Director: approve calls' : 'Site mgr: rigging checks'}
                    </span>
                    <Link to="/strike">
                      <Button size="sm" variant="primary">
                        Strike call
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          }
          sideCount={todayItems.length}
          stage={
            <WindsockRowScene
              assessments={assessments}
              windHour={activeHour}
              lens={lens}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          }
          list={
            <div className="p-4 sm:p-6">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Structure</Th>
                      <Th>Kind</Th>
                      <Th numeric>G_h (km/h)</Th>
                      <Th numeric>u %</Th>
                      <Th numeric>FS</Th>
                      <Th>Action</Th>
                      <Th>Call-by</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {assessments.map((a) => (
                      <Tr key={a.structure.id} onClick={() => setSelectedId(a.structure.id)}>
                        <Td className="font-medium text-fg">{a.structure.label}</Td>
                        <Td>{a.structure.kind}</Td>
                        <Td numeric>{a.gustAtHeightKmh.toFixed(1)}</Td>
                        <Td numeric>{Math.round(a.utilisation * 100)}%</Td>
                        <Td numeric>{a.overturningFs.toFixed(2)}</Td>
                        <Td>
                          <Badge tone={a.modelAction === 'close' ? 'bad' : a.modelAction === 'restrict' ? 'warn' : 'ok'}>
                            {a.modelAction}
                          </Badge>
                        </Td>
                        <Td className="font-mono">{a.callByIso ? a.callByIso.slice(11, 16) : '—'}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </div>
          }
        />
      ) : null}
    </AppShell>
  );
}
