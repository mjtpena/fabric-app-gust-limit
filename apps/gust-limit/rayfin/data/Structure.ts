import { decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type StructureKind =
  | 'marquee'
  | 'stall'
  | 'inflatable'
  | 'stage-truss'
  | 'screen'
  | 'lighting-mast'
  | 'observation-wheel';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class Structure {
  @uuid()
  id!: string;

  @uuid()
  eventId!: string;

  @text({ min: 3, max: 60 })
  label!: string;

  @set('marquee', 'stall', 'inflatable', 'stage-truss', 'screen', 'lighting-mast', 'observation-wheel')
  kind!: StructureKind;

  @decimal()
  heightM!: number;

  @decimal()
  widthM!: number;

  @decimal()
  areaM2!: number;

  @int()
  selfKg!: number;

  @int()
  ballastKg!: number;

  @int()
  openFaceDeg!: number;

  @int()
  gustLimitKmh!: number;

  @int()
  meanLimitKmh!: number;

  @int()
  leadMin!: number;

  @text({ max: 100 })
  createdBy!: string;
}
