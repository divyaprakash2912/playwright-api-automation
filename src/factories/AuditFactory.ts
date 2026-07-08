import type { AuditFiltersQuery, AuditLogsQuery } from '@/models/Audit';

export function buildAuditFiltersPayload(
  overrides?: Partial<AuditFiltersQuery>,
): AuditFiltersQuery {
  return {
    lang: 'en',
    fields: ['scope', 'changeLevel', 'changeType', 'impact'],
    ...overrides,
  };
}

export function buildAuditLogsPayload(
  overrides?: Partial<AuditLogsQuery>,
): AuditLogsQuery {
  return {
    entityId: 1234698,
    entityType: 'CLIENT',
    limit: 20,
    offset: 0,
    orderBy: [{ column: 'timestamp', order: 'DESC' }],
    lang: 'en',
    filters: [
      {
        key: 'timestamp',
        operator: '>',
        values: ['2025-02-08 00:00:00'],
      },
    ],
    ...overrides,
  };
}
