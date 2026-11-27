import type { CallAction, GustCall, Structure, WindHour } from '../model';
import { GUST_CONFIG } from './config';

export class RuleError extends Error {
  readonly category = 'validation';
  constructor(message: string) {
    super(message);
    this.name = 'RuleError';
  }
}

export class PermissionError extends Error {
  readonly category = 'permission';
  constructor(message: string) {
    super(message);
    this.name = 'PermissionError';
  }
}

export const ACTION_RANK: Record<CallAction, number> = {
  open: 0,
  restrict: 1,
  close: 2,
  strike: 3,
};

export interface StructureAssessment {
  structure: Structure;
  gustAtHeightKmh: number;
  meanKmh: number;
  dirDeg: number;
  utilisation: number;
  sockAngleDeg: number;
  flutterRatio: number;
  cf: number;
  overturningFs: number;
  meanClosed: boolean;
  modelAction: CallAction;
  callByIso: string | null;
  callByOverdue: boolean;
  closesWithin6h: boolean;
  call: GustCall | null;
}

/**
 * Rule 1: Height adjustment of 10 m gust by power law G_h = G_10 * (max(h, 3) / 10)^alpha.
 */
export function adjustGustForHeight(
  gust10Kmh: number,
  heightM: number,
  alpha: number = GUST_CONFIG.ALPHA_OPEN,
): number {
  const h = Math.max(heightM, GUST_CONFIG.MIN_HEIGHT_M);
  return gust10Kmh * Math.pow(h / GUST_CONFIG.REF_HEIGHT_M, alpha);
}

/**
 * Rule 2: Utilisation u = G_h / gustLimit and action from u and meanLimitKmh.
 */
export function evaluateUtilisation(
  gustAtHeightKmh: number,
  gustLimitKmh: number,
  meanKmh: number,
  meanLimitKmh: number,
): { utilisation: number; meanClosed: boolean; action: CallAction } {
  const utilisation = gustLimitKmh > 0 ? gustAtHeightKmh / gustLimitKmh : 0;
  const meanClosed = meanLimitKmh > 0 && meanKmh >= meanLimitKmh;
  let action: CallAction = 'open';
  if (meanClosed || utilisation >= GUST_CONFIG.UTIL_CLOSE) {
    action = 'close';
  } else if (utilisation >= GUST_CONFIG.UTIL_RESTRICT) {
    action = 'restrict';
  }
  return { utilisation, meanClosed, action };
}

/**
 * Rule 3: Overturning factor of safety FS = M_r / M_o.
 */
export function computeOverturning(
  structure: Pick<Structure, 'kind' | 'heightM' | 'widthM' | 'areaM2' | 'selfKg' | 'ballastKg' | 'openFaceDeg'>,
  gustAtHeightKmh: number,
  windDirDeg: number,
  cfOverride?: number,
): { cf: number; qPa: number; forceN: number; fs: number; action: CallAction } {
  const thetaRad = ((windDirDeg - structure.openFaceDeg) * Math.PI) / 180;
  const cfKind = GUST_CONFIG.CF_KIND[structure.kind];
  const cf = cfOverride ?? cfKind * (0.8 + 0.5 * Math.max(0, Math.cos(thetaRad)));

  const vMs = gustAtHeightKmh / 3.6;
  const qPa = 0.5 * GUST_CONFIG.AIR_DENSITY * vMs * vMs;
  const forceN = qPa * cf * structure.areaM2;
  const mO = forceN * (structure.heightM / 2);
  const mR = (structure.selfKg + structure.ballastKg) * GUST_CONFIG.GRAVITY * (structure.widthM / 2);
  const fs = mO > 0 ? mR / mO : 99;

  const action: CallAction =
    fs < GUST_CONFIG.FS_CLOSE ? 'close' : fs < GUST_CONFIG.FS_RESTRICT ? 'restrict' : 'open';
  return { cf, qPa, forceN, fs, action };
}

/** Combine two actions by taking the more severe one. */
export function worseAction(a: CallAction, b: CallAction): CallAction {
  return ACTION_RANK[a] >= ACTION_RANK[b] ? a : b;
}

/** Windsock angle from vertical: 90° * min(1, u). */
export function sockAngleFromUtilisation(u: number): number {
  return 90 * Math.min(1, Math.max(0, u));
}

/**
 * Rule 4: Call-by time = first hour in the next 24 where model action is worse than open, minus leadMin.
 */
export function computeCallBy(params: {
  structure: Structure;
  windHours: WindHour[];
  alpha: number;
  nowIso: string;
}): { callByIso: string | null; overdue: boolean; closesWithin6h: boolean } {
  const { structure, windHours, alpha, nowIso } = params;
  const nowMs = Date.parse(nowIso);
  const horizonMs = nowMs + GUST_CONFIG.CALL_LOOKAHEAD_H * 3_600_000;
  const soonMs = nowMs + GUST_CONFIG.CLOSE_SOON_H * 3_600_000;

  const upcoming = windHours
    .filter((w) => {
      const t = Date.parse(w.hour);
      return t >= nowMs && t <= horizonMs;
    })
    .sort((a, b) => a.hour.localeCompare(b.hour));

  let firstWorseMs: number | null = null;
  let closesWithin6h = false;

  for (const w of upcoming) {
    const gh = adjustGustForHeight(w.gustKmh, structure.heightM, alpha);
    const uRes = evaluateUtilisation(gh, structure.gustLimitKmh, w.meanKmh, structure.meanLimitKmh);
    const fsRes = computeOverturning(structure, gh, w.dirDeg);
    const act = worseAction(uRes.action, fsRes.action);
    const tMs = Date.parse(w.hour);
    if (act !== 'open' && firstWorseMs === null) {
      firstWorseMs = tMs;
    }
    if ((act === 'close' || act === 'strike') && tMs <= soonMs) {
      closesWithin6h = true;
    }
  }

  if (firstWorseMs === null) {
    return { callByIso: null, overdue: false, closesWithin6h };
  }

  const callByMs = firstWorseMs - structure.leadMin * 60_000;
  return {
    callByIso: new Date(callByMs).toISOString(),
    overdue: callByMs < nowMs,
    closesWithin6h,
  };
}

/**
 * Evaluate a single structure at a given WindHour.
 */
export function evaluateStructure(params: {
  structure: Structure;
  windHour: WindHour;
  allWindHours: WindHour[];
  alpha: number;
  call: GustCall | null;
  nowIso: string;
}): StructureAssessment {
  const { structure, windHour, allWindHours, alpha, call, nowIso } = params;
  const gustAtHeightKmh = adjustGustForHeight(windHour.gustKmh, structure.heightM, alpha);
  const uRes = evaluateUtilisation(gustAtHeightKmh, structure.gustLimitKmh, windHour.meanKmh, structure.meanLimitKmh);
  const fsRes = computeOverturning(structure, gustAtHeightKmh, windHour.dirDeg);
  const modelAction = worseAction(uRes.action, fsRes.action);
  const { callByIso, overdue, closesWithin6h } = computeCallBy({
    structure,
    windHours: allWindHours,
    alpha,
    nowIso,
  });

  return {
    structure,
    gustAtHeightKmh,
    meanKmh: windHour.meanKmh,
    dirDeg: windHour.dirDeg,
    utilisation: uRes.utilisation,
    sockAngleDeg: sockAngleFromUtilisation(uRes.utilisation),
    flutterRatio: Math.max(0, (windHour.gustKmh - windHour.meanKmh) / Math.max(10, windHour.gustKmh)),
    cf: fsRes.cf,
    overturningFs: fsRes.fs,
    meanClosed: uRes.meanClosed,
    modelAction,
    callByIso,
    callByOverdue: overdue,
    closesWithin6h,
    call,
  };
}

/**
 * Rule 5: Validate a GustCall decision.
 * - Keeping open or restrict against a worse model action requires 40+ char reason and director (admin) approval.
 * - Model's close for an inflatable, or any mean-wind close, cannot be overridden.
 */
export function validateGustCall(params: {
  assessment: Pick<StructureAssessment, 'structure' | 'modelAction' | 'meanClosed'>;
  action: CallAction;
  reason: string | null | undefined;
  isAdmin: boolean;
}): void {
  const { assessment, action, reason, isAdmin } = params;
  const isOverride = ACTION_RANK[action] < ACTION_RANK[assessment.modelAction];
  if (!isOverride) return;

  if (assessment.structure.kind === 'inflatable' && assessment.modelAction === 'close') {
    throw new RuleError('Manufacturer close limit on an inflatable cannot be overridden.');
  }
  if (assessment.meanClosed) {
    throw new RuleError('Mean-wind close limit cannot be overridden.');
  }

  const trimmed = (reason ?? '').trim();
  if (trimmed.length < GUST_CONFIG.OVERRIDE_REASON_MIN) {
    throw new RuleError(
      `Overriding ${assessment.modelAction} to ${action} requires a reason of at least ${GUST_CONFIG.OVERRIDE_REASON_MIN} characters.`,
    );
  }
  if (!isAdmin) {
    throw new PermissionError('Only the Event director can approve an override against the wind model.');
  }
}
