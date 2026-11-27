import { date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type CallAction = 'open' | 'restrict' | 'close' | 'strike';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.decidedBy) })
export class GustCall {
  @uuid()
  id!: string;

  @uuid()
  eventId!: string;

  @uuid()
  structureId!: string;

  @date()
  hour!: Date;

  @set('open', 'restrict', 'close', 'strike')
  action!: CallAction;

  @set('open', 'restrict', 'close', 'strike')
  modelAction!: CallAction;

  @text({ max: 400, optional: true })
  reason?: string;

  @text({ max: 100 })
  decidedBy!: string;

  @date()
  decidedAt!: Date;
}
