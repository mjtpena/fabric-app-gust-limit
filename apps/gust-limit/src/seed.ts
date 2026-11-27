import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { Schema, Structure, StructureKind } from './model';

function addHours(base: Date, hours: number): string {
  return new Date(base.getTime() + hours * 3_600_000).toISOString();
}

interface StructureSeed {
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
}

const STRUCTURE_SEEDS: StructureSeed[] = [
  { label: 'North Marquee', kind: 'marquee', heightM: 6.0, widthM: 10.0, areaM2: 45, selfKg: 1400, ballastKg: 1800, openFaceDeg: 180, gustLimitKmh: 72, meanLimitKmh: 0, leadMin: 90 },
  { label: 'South Marquee', kind: 'marquee', heightM: 5.5, widthM: 8.0, areaM2: 36, selfKg: 1100, ballastKg: 1500, openFaceDeg: 250, gustLimitKmh: 68, meanLimitKmh: 0, leadMin: 90 },
  { label: 'Snow Globe Bounce', kind: 'inflatable', heightM: 4.5, widthM: 6.0, areaM2: 24, selfKg: 180, ballastKg: 320, openFaceDeg: 270, gustLimitKmh: 48, meanLimitKmh: 38, leadMin: 45 },
  { label: 'Harbour Wheel', kind: 'observation-wheel', heightM: 20.0, widthM: 12.0, areaM2: 55, selfKg: 18000, ballastKg: 6000, openFaceDeg: 270, gustLimitKmh: 68, meanLimitKmh: 40, leadMin: 120 },
  { label: 'Main Stage Truss', kind: 'stage-truss', heightM: 9.0, widthM: 10.0, areaM2: 34, selfKg: 2600, ballastKg: 3400, openFaceDeg: 260, gustLimitKmh: 70, meanLimitKmh: 0, leadMin: 90 },
  { label: 'Rink LED Screen', kind: 'screen', heightM: 7.5, widthM: 6.0, areaM2: 22, selfKg: 1200, ballastKg: 2200, openFaceDeg: 270, gustLimitKmh: 62, meanLimitKmh: 0, leadMin: 60 },
  { label: 'West Light Mast', kind: 'lighting-mast', heightM: 12.0, widthM: 3.5, areaM2: 4.5, selfKg: 420, ballastKg: 950, openFaceDeg: 270, gustLimitKmh: 75, meanLimitKmh: 0, leadMin: 45 },
  { label: 'East Light Mast', kind: 'lighting-mast', heightM: 12.0, widthM: 3.5, areaM2: 4.5, selfKg: 420, ballastKg: 950, openFaceDeg: 90, gustLimitKmh: 75, meanLimitKmh: 0, leadMin: 45 },
  // Two stalls facing windward (270°) with lower ballast so FS < 1.5 during the gusty front
  { label: 'Mulled Cider Stall', kind: 'stall', heightM: 2.8, widthM: 2.6, areaM2: 7.0, selfKg: 70, ballastKg: 80, openFaceDeg: 270, gustLimitKmh: 58, meanLimitKmh: 0, leadMin: 30 },
  { label: 'Roast Chestnut Stall', kind: 'stall', heightM: 2.8, widthM: 2.6, areaM2: 7.0, selfKg: 75, ballastKg: 80, openFaceDeg: 265, gustLimitKmh: 58, meanLimitKmh: 0, leadMin: 30 },
  { label: 'Woollen Goods Stall', kind: 'stall', heightM: 2.6, widthM: 3.0, areaM2: 6.0, selfKg: 90, ballastKg: 160, openFaceDeg: 180, gustLimitKmh: 60, meanLimitKmh: 0, leadMin: 30 },
  { label: 'Glass Ornament Stall', kind: 'stall', heightM: 2.6, widthM: 3.0, areaM2: 6.0, selfKg: 95, ballastKg: 180, openFaceDeg: 90, gustLimitKmh: 62, meanLimitKmh: 0, leadMin: 45 },
  { label: 'Gingerbread Bakery', kind: 'stall', heightM: 2.7, widthM: 3.0, areaM2: 6.5, selfKg: 110, ballastKg: 190, openFaceDeg: 120, gustLimitKmh: 62, meanLimitKmh: 0, leadMin: 30 },
  { label: 'Skate Hire Cabin', kind: 'stall', heightM: 3.0, widthM: 4.0, areaM2: 9.0, selfKg: 450, ballastKg: 300, openFaceDeg: 180, gustLimitKmh: 72, meanLimitKmh: 0, leadMin: 45 },
  { label: 'Lantern Trail Gate', kind: 'stall', heightM: 3.5, widthM: 3.5, areaM2: 5.5, selfKg: 210, ballastKg: 240, openFaceDeg: 200, gustLimitKmh: 65, meanLimitKmh: 0, leadMin: 45 },
  { label: 'Hot Cocoa Kiosk', kind: 'stall', heightM: 2.6, widthM: 3.0, areaM2: 6.0, selfKg: 100, ballastKg: 170, openFaceDeg: 150, gustLimitKmh: 60, meanLimitKmh: 0, leadMin: 30 },
  { label: 'Pine Wreath Stall', kind: 'stall', heightM: 2.6, widthM: 3.0, areaM2: 6.0, selfKg: 85, ballastKg: 160, openFaceDeg: 100, gustLimitKmh: 60, meanLimitKmh: 0, leadMin: 30 },
  { label: 'Ticket Booth', kind: 'stall', heightM: 2.8, widthM: 3.2, areaM2: 7.0, selfKg: 260, ballastKg: 220, openFaceDeg: 180, gustLimitKmh: 68, meanLimitKmh: 0, leadMin: 30 },
];

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const [admin, manager] = ctx.people;
  const eventRepo = store.repo('MarketEvent');
  const structureRepo = store.repo('Structure');
  const windRepo = store.repo('WindHour');
  const callRepo = store.repo('GustCall');

  const baseHour = new Date(ctx.now);
  baseHour.setUTCMinutes(0, 0, 0);

  const event = await eventRepo.create({
    name: 'Winter Wharf Market & Lights Trail',
    venue: 'North Basin Promenade',
    startsAt: baseHour.toISOString(),
    endsAt: addHours(baseHour, 72),
    terrainAlpha: 0.22,
    createdBy: admin.sub,
  });

  const createdStructures: Structure[] = [];
  for (const s of STRUCTURE_SEEDS) {
    const row = await structureRepo.create({
      eventId: event.id,
      ...s,
      createdBy: manager.sub,
    });
    createdStructures.push(row);
  }

  // 72 hours of wind from ctx.now with a gusty front around hours 30–36 reaching 62 km/h (mean 41 km/h)
  // Also include a brisk opening afternoon (hours 4–6) so TodayPanel has live calls in the next 6 hours!
  let peakHourIso = addHours(baseHour, 33);
  for (let h = 0; h < 72; h += 1) {
    const hourIso = addHours(baseHour, h);
    let meanKmh = 18 + Math.sin(h / 5) * 4;
    let gustKmh = 28 + Math.sin(h / 5) * 6;
    let dirDeg = 240;

    if (h >= 3 && h <= 6) {
      // Near-term brisk pulse (triggers 6h close/restrict warnings)
      meanKmh = 34 + (h === 5 ? 5 : 0);
      gustKmh = 49 + (h === 5 ? 7 : 0);
      dirDeg = 270;
    } else if (h >= 28 && h <= 38) {
      // Main gusty front peaking at hours 30–36 up to 62 km/h gust, 41 km/h mean
      const dist = Math.abs(h - 33);
      const factor = Math.max(0, 1 - dist / 6);
      meanKmh = 24 + factor * 17;
      gustKmh = 38 + factor * 24;
      dirDeg = 270;
      if (h === 33) peakHourIso = hourIso;
    }

    await windRepo.create({
      eventId: event.id,
      hour: hourIso,
      meanKmh: Number(meanKmh.toFixed(1)),
      gustKmh: Number(gustKmh.toFixed(1)),
      dirDeg,
      createdBy: manager.sub,
    });
  }

  // One approved override with a 40+ char reason on Rink LED Screen at peak hour
  const screen = createdStructures.find((s) => s.label === 'Rink LED Screen');
  if (screen) {
    await callRepo.create({
      eventId: event.id,
      structureId: screen.id,
      hour: peakHourIso,
      action: 'restrict',
      modelAction: 'close',
      reason: 'Lowered LED screen array to half-mast height and doubled rear kentledge ballast blocks.',
      decidedBy: admin.sub,
      decidedAt: ctx.now.toISOString(),
    });
  }
}
