import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type StructureKind =
  | 'marquee'
  | 'stall'
  | 'inflatable'
  | 'stage-truss'
  | 'screen'
  | 'lighting-mast'
  | 'observation-wheel';

export type CallAction = 'open' | 'restrict' | 'close' | 'strike';

export const STRUCTURE_KINDS: StructureKind[] = [
  'marquee',
  'stall',
  'inflatable',
  'stage-truss',
  'screen',
  'lighting-mast',
  'observation-wheel',
];

export const limits = {
  eventNameMin: 3,
  eventNameMax: 80,
  venueMax: 80,
  labelMin: 3,
  labelMax: 60,
  reasonMin: 40,
  reasonMax: 400,
} as const;

export interface MarketEvent {
  id: string;
  name: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  terrainAlpha: number;
  createdBy: string;
}

export interface Structure {
  id: string;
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
}

export interface WindHour {
  id: string;
  eventId: string;
  hour: string;
  meanKmh: number;
  gustKmh: number;
  dirDeg: number;
  createdBy: string;
}

export interface GustCall {
  id: string;
  eventId: string;
  structureId: string;
  hour: string;
  action: CallAction;
  modelAction: CallAction;
  reason: string | null;
  decidedBy: string;
  decidedAt: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  MarketEvent: MarketEvent;
  Structure: Structure;
  WindHour: WindHour;
  GustCall: GustCall;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  MarketEvent: {
    name: 'MarketEvent',
    fields: {
      id: 'uuid',
      name: 'text',
      venue: 'text',
      startsAt: 'date',
      endsAt: 'date',
      terrainAlpha: 'decimal',
      createdBy: 'text',
    },
  },
  Structure: {
    name: 'Structure',
    fields: {
      id: 'uuid',
      eventId: 'uuid',
      label: 'text',
      kind: 'set',
      heightM: 'decimal',
      widthM: 'decimal',
      areaM2: 'decimal',
      selfKg: 'int',
      ballastKg: 'int',
      openFaceDeg: 'int',
      gustLimitKmh: 'int',
      meanLimitKmh: 'int',
      leadMin: 'int',
      createdBy: 'text',
    },
  },
  WindHour: {
    name: 'WindHour',
    fields: {
      id: 'uuid',
      eventId: 'uuid',
      hour: 'date',
      meanKmh: 'decimal',
      gustKmh: 'decimal',
      dirDeg: 'int',
      createdBy: 'text',
    },
  },
  GustCall: {
    name: 'GustCall',
    fields: {
      id: 'uuid',
      eventId: 'uuid',
      structureId: 'uuid',
      hour: 'date',
      action: 'set',
      modelAction: 'set',
      reason: 'text',
      decidedBy: 'text',
      decidedAt: 'date',
    },
  },
};
