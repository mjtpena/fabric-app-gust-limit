import type { StructureKind } from '../model';

/**
 * Pure domain thresholds & constants for Gust Limit (Day 10.10).
 * Temporary structure wind-load, overturning, and stand-down call model.
 */
export const GUST_CONFIG = {
  /** Power-law shear exponent α for open vs urban terrain. */
  ALPHA_OPEN: 0.22,
  ALPHA_URBAN: 0.3,
  /** Minimum height (m) used in power-law gust adjustment. */
  MIN_HEIGHT_M: 3,
  /** Reference anemometer height (m). */
  REF_HEIGHT_M: 10,

  /** Utilisation u = G_h / gustLimit thresholds. */
  UTIL_RESTRICT: 0.85,
  UTIL_CLOSE: 1.0,

  /** Air density (kg/m³) & gravity (m/s²) for overturning calculation. */
  AIR_DENSITY: 1.25,
  GRAVITY: 9.81,

  /** Base drag/force coefficient Cf_kind per structure kind. */
  CF_KIND: {
    marquee: 1.0,
    stall: 1.0,
    inflatable: 1.2,
    'stage-truss': 0.9,
    screen: 1.15,
    'lighting-mast': 0.85,
    'observation-wheel': 0.75,
  } satisfies Record<StructureKind, number>,

  /** Overturning factor-of-safety thresholds. */
  FS_RESTRICT: 1.5,
  FS_CLOSE: 1.0,

  /** Default inflatable mean-wind close limit (km/h). */
  INFLATABLE_MEAN_LIMIT_KMH: 38,

  /** Lookahead & governance thresholds. */
  CALL_LOOKAHEAD_H: 24,
  CLOSE_SOON_H: 6,
  SENSOR_SILENT_H: 3,
  OVERRIDE_REASON_MIN: 40,
} as const;
