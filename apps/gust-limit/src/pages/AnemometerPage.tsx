import { useCallback, useState, type FormEvent } from 'react';
import { SimpleLineChart } from '@x10/shared/charts';
import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  ErrorPanel,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Skeleton,
  Stat,
  StatStrip,
  TextArea,
} from '@x10/shared/ui';

import { addWindHour, importWindCsv, loadGustState } from '../domain/store';
import type { Schema } from '../model';

export function AnemometerPage() {
  const { store, viewer } = useApp<Schema>();
  const load = useCallback(() => loadGustState(store), [store]);
  const { data: state, loading, error, reload } = useAsync(load, [load]);

  const [meanKmh, setMeanKmh] = useState('30');
  const [gustKmh, setGustKmh] = useState('48');
  const [dirDeg, setDirDeg] = useState('270');
  const [csvText, setCsvText] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!state?.event) return;
    setFormErr(null);
    setNotice(null);
    setSaving(true);
    try {
      await addWindHour(store, {
        eventId: state.event.id,
        hour: new Date().toISOString(),
        meanKmh: Number(meanKmh),
        gustKmh: Number(gustKmh),
        dirDeg: Number(dirDeg),
        createdBy: viewer.sub,
      });
      setNotice('Wind hour recorded.');
      reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCsv = async (e: FormEvent) => {
    e.preventDefault();
    if (!state?.event) return;
    setFormErr(null);
    setNotice(null);
    setSaving(true);
    try {
      const n = await importWindCsv(store, csvText, state.event.id, viewer.sub);
      setCsvText('');
      setNotice(`Imported ${n} wind hours.`);
      reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const peakGust = Math.max(0, ...(state?.windHours.map((w) => w.gustKmh) ?? [0]));
  const peakMean = Math.max(0, ...(state?.windHours.map((w) => w.meanKmh) ?? [0]));

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <PageHeader title="Anemometer" />
        {loading && !state ? (
          <Skeleton className="h-48 w-full" />
        ) : error ? (
          <ErrorPanel error={error} onRetry={reload} />
        ) : state ? (
          <>
            <StatStrip>
              <Stat label="Forecast hours" value={String(state.windHours.length)} />
              <Stat label="Peak 10m gust" value={`${peakGust.toFixed(1)} km/h`} />
              <Stat label="Peak mean" value={`${peakMean.toFixed(1)} km/h`} />
              <Stat label="Terrain α" value={String(state.event?.terrainAlpha ?? 0.22)} />
            </StatStrip>

            <Section title="72-hour wind profile (10 m)">
              <SimpleLineChart
                title="10 m forecast wind"
                summary="Hourly mean and gust wind speeds in km/h"
                data={state.windHours.map((w, i) => ({
                  hour: `H+${i}`,
                  gust: w.gustKmh,
                  mean: w.meanKmh,
                }))}
                xKey="hour"
                series={[
                  { key: 'gust', label: 'Gust (km/h)' },
                  { key: 'mean', label: 'Mean (km/h)' },
                ]}
                height={220}
              />
            </Section>

            {formErr && <InlineError error={formErr} />}
            {notice && <Badge tone="ok">{notice}</Badge>}

            <div className="grid gap-6 md:grid-cols-2">
              <Section title="Log anemometer reading">
                <form onSubmit={handleAdd} className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="Mean (km/h)" htmlFor="an-mean">
                      <Input id="an-mean" type="number" step="0.5" value={meanKmh} onChange={(e) => setMeanKmh(e.target.value)} required />
                    </Field>
                    <Field label="Gust (km/h)" htmlFor="an-gust">
                      <Input id="an-gust" type="number" step="0.5" value={gustKmh} onChange={(e) => setGustKmh(e.target.value)} required />
                    </Field>
                    <Field label="Dir (°)" htmlFor="an-dir">
                      <Input id="an-dir" type="number" min={0} max={359} value={dirDeg} onChange={(e) => setDirDeg(e.target.value)} required />
                    </Field>
                  </div>
                  <Button type="submit" variant="primary" disabled={saving}>
                    Record wind hour
                  </Button>
                </form>
              </Section>

              <Section title="Import wind CSV">
                <form onSubmit={handleCsv} className="space-y-3">
                  <Field label="CSV rows (hour,meanKmh,gustKmh,dirDeg)" htmlFor="an-csv">
                    <TextArea
                      id="an-csv"
                      rows={3}
                      placeholder="2026-12-10T14:00:00Z,34,54,270"
                      value={csvText}
                      onChange={(e) => setCsvText(e.target.value)}
                    />
                  </Field>
                  <Button type="submit" variant="secondary" disabled={saving || !csvText.trim()}>
                    Import CSV
                  </Button>
                </form>
              </Section>
            </div>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
