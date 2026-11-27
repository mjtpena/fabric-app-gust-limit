import { useCallback, useMemo } from 'react';
import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import { Badge, Button, ErrorPanel, PageHeader, Section, Skeleton, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { assessHour, loadGustState } from '../domain/store';
import type { Schema } from '../model';

export function PennantWallPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadGustState(store), [store]);
  const { data: state, loading, error, reload } = useAsync(load, [load]);

  const peakAssessments = useMemo(() => {
    if (!state?.windHours.length) return [];
    const peak = state.windHours[Math.min(33, state.windHours.length - 1)];
    return assessHour(state, peak, state.windHours[0]?.hour);
  }, [state]);

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader
          title="Pennant wall"
          actions={
            <Button variant="secondary" onClick={() => window.print()}>
              Print wall sheet
            </Button>
          }
        />
        {loading && !state ? (
          <Skeleton className="h-48 w-full" />
        ) : error ? (
          <ErrorPanel error={error} onRetry={reload} />
        ) : state ? (
          <Section title="Peak front stand-down schedule">
            <TableWrap>
              <Table>
                <thead>
                  <Tr>
                    <Th>Structure</Th>
                    <Th numeric>G_h (km/h)</Th>
                    <Th numeric>u %</Th>
                    <Th numeric>FS</Th>
                    <Th>Model call</Th>
                    <Th>Call-by</Th>
                  </Tr>
                </thead>
                <tbody>
                  {peakAssessments.map((a) => (
                    <Tr key={a.structure.id}>
                      <Td className="font-medium text-fg">{a.structure.label}</Td>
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
          </Section>
        ) : null}
      </div>
    </AppShell>
  );
}
