import { date, decimal, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class WindHour {
  @uuid()
  id!: string;

  @uuid()
  eventId!: string;

  @date()
  hour!: Date;

  @decimal()
  meanKmh!: number;

  @decimal()
  gustKmh!: number;

  @int()
  dirDeg!: number;

  @text({ max: 100 })
  createdBy!: string;
}
