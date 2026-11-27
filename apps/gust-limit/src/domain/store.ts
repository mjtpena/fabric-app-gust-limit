import type { DataStore } from '@x10/shared/data';

import {
  limits,
  type CallAction,
  type GustCall,
  type MarketEvent,
  type Schema,
  type Structure,
  type StructureKind,
  type WindHour,
} from '../model';
import { evaluateStructure, RuleError, validateGustCall, type StructureAssessment } from './rules';

export interface GustState {
  event: MarketEvent | null;
  structures: Structure[];
  windHours: WindHour[];
  calls: GustCall[];
}

export async function loadGustState(store: DataStore<Schema>): Promise<GustState> {
  const [events, structures, windHours, calls] = await Promise.all([
    store.repo('MarketEvent').list(),
    store.repo('Structure').list(),
    store.repo('WindHour').list(),
    store.repo('GustCall').list(),
  ]);

  const event = events[0] ?? null;
  structures.sort((a, b) => a.label.localeCompare(b.label));
  windHours.sort((a, b) => a.hour.localeCompare(b.hour));
  calls.sort((a, b) => b.decidedAt.localeCompare(a.decidedAt));

  return { event, structures, windHours, calls };
}

export function assessHour(
  state: GustState,
  windHour: WindHour,
  nowIso: string = new Date().toISOString(),
): StructureAssessment[] {
  const alpha = state.event?.terrainAlpha ?? 0.22;
  const hourKey = windHour.hour.slice(0, 13);
  const callByStructure = new Map<string, GustCall>();
  for (const c of state.calls) {
    if (c.hour.slice(0, 13) === hourKey && !callByStructure.has(c.structureId)) {
      callByStructure.set(c.structureId, c);
    }
  }

  return state.structures.map((structure) =>
    evaluateStructure({
      structure,
      windHour,
      allWindHours: state.windHours,
      alpha,
      call: callByStructure.get(structure.id) ?? null,
      nowIso,
    }),
  );
}

export async function addStructure(
  store: DataStore<Schema>,
  input: {
    eventId: string;
    label: string;
    kind: StructureKind;
    heightM: number;
    widthM: number;
    areaM2: number;
    selfKg: number;
    ballastKg: number;
    openFaceDeg: number;
    gustLimitKmh: number;
    meanLimitKmh: number;
    leadMin: number;
    createdBy: string;
  },
): Promise<Structure> {
  const label = input.label.trim();
  if (label.length < limits.labelMin || label.length > limits.labelMax) {
    throw new RuleError(`Label must be ${limits.labelMin}–${limits.labelMax} characters.`);
  }
  return store.repo('Structure').create({ ...input, label });
}

export async function addWindHour(
  store: DataStore<Schema>,
  input: {
    eventId: string;
    hour: string;
    meanKmh: number;
    gustKmh: number;
    dirDeg: number;
    createdBy: string;
  },
): Promise<WindHour> {
  if (input.gustKmh < input.meanKmh) {
    throw new RuleError('Gust speed cannot be lower than mean wind speed.');
  }
  return store.repo('WindHour').create(input);
}

export async function importWindCsv(
  store: DataStore<Schema>,
  csvText: string,
  eventId: string,
  createdBy: string,
): Promise<number> {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  let imported = 0;
  for (const line of lines) {
    if (line.toLowerCase().startsWith('hour,')) continue;
    const parts = line.split(',').map((p) => p.trim());
    if (parts.length < 4) continue;
    const [hourRaw, meanRaw, gustRaw, dirRaw] = parts;
    const meanKmh = Number(meanRaw);
    const gustKmh = Number(gustRaw);
    const dirDeg = Number(dirRaw);
    if (Number.isNaN(Date.parse(hourRaw)) || !Number.isFinite(meanKmh) || !Number.isFinite(gustKmh)) continue;
    await store.repo('WindHour').create({
      eventId,
      hour: new Date(hourRaw).toISOString(),
      meanKmh,
      gustKmh,
      dirDeg: Number.isFinite(dirDeg) ? ((Math.round(dirDeg) % 360) + 360) % 360 : 270,
      createdBy,
    });
    imported += 1;
  }
  if (imported === 0) {
    throw new RuleError('No valid rows found. Expected CSV columns: hour,meanKmh,gustKmh,dirDeg');
  }
  return imported;
}

export async function recordGustCall(
  store: DataStore<Schema>,
  params: {
    eventId: string;
    assessment: StructureAssessment;
    hour: string;
    action: CallAction;
    reason?: string;
    decidedBy: string;
    isAdmin: boolean;
    nowIso?: string;
  },
): Promise<GustCall> {
  validateGustCall({
    assessment: params.assessment,
    action: params.action,
    reason: params.reason,
    isAdmin: params.isAdmin,
  });

  return store.repo('GustCall').create({
    eventId: params.eventId,
    structureId: params.assessment.structure.id,
    hour: params.hour,
    action: params.action,
    modelAction: params.assessment.modelAction,
    reason: params.reason?.trim() ? params.reason.trim().slice(0, limits.reasonMax) : null,
    decidedBy: params.decidedBy,
    decidedAt: params.nowIso ?? new Date().toISOString(),
  });
}
