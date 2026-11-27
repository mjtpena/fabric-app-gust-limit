import { useCallback } from 'react';
import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import { ErrorPanel, PageHeader, Section, Skeleton, Table, TableWrap, Td, Th, Tr } from '@x10/shared/ui';

import { loadGustState } from '../domain/store';
import type { Schema } from '../model';

export function RiggingSheetPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadGustState(store), [store]);
  const { data: state, loading, error, reload } = useAsync(load, [load]);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Rigging sheet" />
        {loading && !state ? (
          <Skeleton className="h-48 w-full" />
        ) : error ? (
          <ErrorPanel error={error} onRetry={reload} />
        ) : state ? (
          <Section title={`Structures (${state.structures.length})`}>
            <TableWrap>
              <Table>
                <thead>
                  <Tr>
                    <Th>Structure</Th>
                    <Th>Kind</Th>
                    <Th numeric>H (m)</Th>
                    <Th numeric>W (m)</Th>
                    <Th numeric>Area (m²)</Th>
                    <Th numeric>Ballast (kg)</Th>
                    <Th numeric>Open face (°)</Th>
                    <Th numeric>Gust limit</Th>
                    <Th numeric>Mean limit</Th>
                    <Th numeric>Lead (min)</Th>
                  </Tr>
                </thead>
                <tbody>
                  {state.structures.map((s) => (
                    <Tr key={s.id}>
                      <Td className="font-medium text-fg">{s.label}</Td>
                      <Td>{s.kind}</Td>
                      <Td numeric>{s.heightM.toFixed(1)}</Td>
                      <Td numeric>{s.widthM.toFixed(1)}</Td>
                      <Td numeric>{s.areaM2.toFixed(1)}</Td>
                      <Td numeric>{s.ballastKg}</Td>
                      <Td numeric>{s.openFaceDeg}°</Td>
                      <Td numeric>{s.gustLimitKmh} km/h</Td>
                      <Td numeric>{s.meanLimitKmh > 0 ? `${s.meanLimitKmh} km/h` : '—'}</Td>
                      <Td numeric>{s.leadMin}</Td>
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
