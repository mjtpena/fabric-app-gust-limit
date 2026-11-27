import { describe, expect, it } from 'vitest';

import type { Structure, WindHour } from '../model';
import {
  adjustGustForHeight,
  computeCallBy,
  computeOverturning,
  evaluateUtilisation,
  PermissionError,
  RuleError,
  sockAngleFromUtilisation,
  validateGustCall,
} from './rules';

const baseStall: Structure = {
  id: 's1',
  eventId: 'e1',
  label: 'Mulled Cider Stall',
  kind: 'stall',
  heightM: 2.5,
  widthM: 3.0,
  areaM2: 6.0,
  selfKg: 80,
  ballastKg: 100,
  openFaceDeg: 270,
  gustLimitKmh: 55,
  meanLimitKmh: 0,
  leadMin: 45,
  createdBy: 'demo-admin',
};

describe('Gust Limit pure domain rules', () => {
  it('AC1: G_20 = G_10 * 2^0.22 = 1.165 * G_10; height below 3 m uses 3 m', () => {
    const g20 = adjustGustForHeight(50, 20, 0.22);
    expect(g20 / 50).toBeCloseTo(Math.pow(2, 0.22), 4);
    expect(g20 / 50).toBeCloseTo(1.1647, 3);

    const g2 = adjustGustForHeight(50, 2.0, 0.22);
    const g3 = adjustGustForHeight(50, 3.0, 0.22);
    expect(g2).toBeCloseTo(g3, 6);
  });

  it('AC2: 6 m² stall (2.5m H, 3m W, 80kg self, 100kg ballast) at 60 km/h gust and Cf=1.3 gives FS ≈ 1.56', () => {
    const res = computeOverturning(baseStall, 60, 270);
    expect(res.cf).toBeCloseTo(1.3, 4);
    expect(res.fs).toBeCloseTo(1.565, 2);
  });

  it('AC3: inflatable at mean wind 38 km/h closes and override attempt is refused', () => {
    const inflatable: Structure = {
      ...baseStall,
      id: 's-inf',
      label: 'Snow Globe Bounce',
      kind: 'inflatable',
      meanLimitKmh: 38,
      gustLimitKmh: 50,
    };
    const u = evaluateUtilisation(42, inflatable.gustLimitKmh, 38, inflatable.meanLimitKmh);
    expect(u.meanClosed).toBe(true);
    expect(u.action).toBe('close');

    expect(() =>
      validateGustCall({
        assessment: { structure: inflatable, modelAction: 'close', meanClosed: true },
        action: 'open',
        reason: 'Event director attempted to keep the inflatable open during peak market hours.',
        isAdmin: true,
      }),
    ).toThrow(RuleError);
  });

  it('AC4: call-by time equals first worse-than-open hour minus leadMin and is flagged overdue after it', () => {
    const windHours: WindHour[] = [
      { id: 'w1', eventId: 'e1', hour: '2026-12-10T10:00:00.000Z', meanKmh: 20, gustKmh: 35, dirDeg: 270, createdBy: 'a' },
      { id: 'w2', eventId: 'e1', hour: '2026-12-10T11:00:00.000Z', meanKmh: 32, gustKmh: 62, dirDeg: 270, createdBy: 'a' },
    ];
    // At 10:00, leadMin = 45 => call-by = 10:15 (not overdue at 10:00)
    const before = computeCallBy({
      structure: baseStall,
      windHours,
      alpha: 0.22,
      nowIso: '2026-12-10T10:00:00.000Z',
    });
    expect(before.callByIso).toBe('2026-12-10T10:15:00.000Z');
    expect(before.overdue).toBe(false);

    // At 10:30, call-by 10:15 has passed => overdue
    const after = computeCallBy({
      structure: baseStall,
      windHours,
      alpha: 0.22,
      nowIso: '2026-12-10T10:30:00.000Z',
    });
    expect(after.callByIso).toBe('2026-12-10T10:15:00.000Z');
    expect(after.overdue).toBe(true);
  });

  it('AC5: sock angle equals 90° * min(1, u)', () => {
    expect(sockAngleFromUtilisation(0)).toBe(0);
    expect(sockAngleFromUtilisation(0.5)).toBe(45);
    expect(sockAngleFromUtilisation(0.85)).toBeCloseTo(76.5, 4);
    expect(sockAngleFromUtilisation(1.0)).toBe(90);
    expect(sockAngleFromUtilisation(1.4)).toBe(90);
  });

  it('Rule 5: non-inflatable override requires 40+ char reason and Event director role', () => {
    expect(() =>
      validateGustCall({
        assessment: { structure: baseStall, modelAction: 'close', meanClosed: false },
        action: 'restrict',
        reason: 'Short reason',
        isAdmin: true,
      }),
    ).toThrow(RuleError);

    expect(() =>
      validateGustCall({
        assessment: { structure: baseStall, modelAction: 'close', meanClosed: false },
        action: 'restrict',
        reason: 'Added two extra 25 kg water weights to windward legs and lowered front canopy.',
        isAdmin: false,
      }),
    ).toThrow(PermissionError);

    expect(() =>
      validateGustCall({
        assessment: { structure: baseStall, modelAction: 'close', meanClosed: false },
        action: 'restrict',
        reason: 'Added two extra 25 kg water weights to windward legs and lowered front canopy.',
        isAdmin: true,
      }),
    ).not.toThrow();
  });
});
