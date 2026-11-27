import { date, decimal, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.createdBy),
  exclude: ['createdBy'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.createdBy) })
export class MarketEvent {
  @uuid()
  id!: string;

  @text({ min: 3, max: 80 })
  name!: string;

  @text({ max: 80 })
  venue!: string;

  @date()
  startsAt!: Date;

  @date()
  endsAt!: Date;

  @decimal()
  terrainAlpha!: number;

  @text({ max: 100 })
  createdBy!: string;
}
