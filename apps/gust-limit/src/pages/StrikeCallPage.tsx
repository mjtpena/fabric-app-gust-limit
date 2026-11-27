import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  ErrorPanel,
  Field,
  InlineError,
  PageHeader,
  Section,
  Select,
  Skeleton,
  Table,
  TableWrap,
  Td,
  TextArea,
  Th,
  Tr,
} from '@x10/shared/ui';

import { assessHour, loadGustState, recordGustCall } from '../domain/store';
import type { CallAction, Schema } from '../model';

export function StrikeCallPage() {
  const { store, viewer, isAdmin } = useApp<Schema>();
  const load = useCallback(() => loadGustState(store), [store]);
  const { data: state, loading, error, reload } = useAsync(load, [load]);

  const [structureId, setStructureId] = useState('');
  const [action, setAction] = useState<CallAction>('close');
  const [reason, setReason] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const peakHour = useMemo(() => {
    if (!state?.windHours.length) return null;
    return state.windHours[Math.min(33, state.windHours.length - 1)];
  }, [state]);

  const assessments = useMemo(() => {
    if (!state || !peakHour) return [];
    return assessHour(state, peakHour, state.windHours[0]?.hour);
  }, [state, peakHour]);

  const selected = useMemo(
    () =>
      assessments.find((a) => a.structure.id === structureId) ??
      assessments.find((a) => a.structure.kind === 'inflatable') ??
      assessments[0] ??
      null,
    [assessments, structureId],
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!state?.event || !selected || !peakHour) return;
    setFormErr(null);
    setNotice(null);
    setSaving(true);
    try {
      await recordGustCall(store, {
        eventId: state.event.id,
        assessment: selected,
        hour: peakHour.hour,
        action,
        reason,
        decidedBy: viewer.sub,
        isAdmin,
      });
      setReason('');
      setNotice(`Call recorded for ${selected.structure.label}.`);
      reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const labelOf = (id: string) => state?.structures.find((s) => s.id === id)?.label ?? 'Unknown';

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Strike call" />
        {loading && !state ? (
          <Skeleton className="h-48 w-full" />
        ) : error ? (
          <ErrorPanel error={error} onRetry={reload} />
        ) : state && peakHour ? (
          <>
            {formErr && <InlineError error={formErr} />}
            {notice && <Badge tone="ok">{notice}</Badge>}

            <Section title="Record wind call">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Structure" htmlFor="sc-structure">
                    <Select
                      id="sc-structure"
                      value={selected?.structure.id ?? ''}
                      onChange={(e) => setStructureId(e.target.value)}
                    >
                      {assessments.map((a) => (
                        <option key={a.structure.id} value={a.structure.id}>
                          {a.structure.label} · model: {a.modelAction} ({Math.round(a.utilisation * 100)}%, FS {a.overturningFs.toFixed(1)})
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Call action" htmlFor="sc-action">
                    <Select
                      id="sc-action"
                      value={action}
                      onChange={(e) => setAction(e.target.value as CallAction)}
                    >
                      <option value="open">Keep open</option>
                      <option value="restrict">Restrict access</option>
                      <option value="close">Close structure</option>
                      <option value="strike">Strike / dismantle</option>
                    </Select>
                  </Field>
                </div>
                <Field label="Reason (40+ chars required for director override; inflatables & mean-wind closes cannot be overridden)" htmlFor="sc-reason">
                  <TextArea
                    id="sc-reason"
                    rows={2}
                    placeholder="Document ballast additions, lowering actions, or closure rationale..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                </Field>
                <Button type="submit" variant="primary" disabled={saving}>
                  Record call
                </Button>
              </form>
            </Section>

            <Section title="Call log (model beside call)">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Structure</Th>
                      <Th>Hour</Th>
                      <Th>Model</Th>
                      <Th>Call</Th>
                      <Th>Reason</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {state.calls.map((c) => (
                      <Tr key={c.id}>
                        <Td className="font-medium text-fg">{labelOf(c.structureId)}</Td>
                        <Td className="font-mono text-muted">{c.hour.slice(0, 16).replace('T', ' ')}</Td>
                        <Td>{c.modelAction}</Td>
                        <Td>
                          <Badge tone={c.action !== c.modelAction ? 'warn' : 'ok'}>{c.action}</Badge>
                        </Td>
                        <Td className="text-muted">{c.reason ?? '—'}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </Section>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
