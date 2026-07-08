export interface AuditFiltersQuery {
  lang?: string;
  fields?: string[];
}

export interface AuditLogsQuery {
  entityId: number | string;
  entityType: string;
  limit?: number;
  offset?: number;
  orderBy?: Array<{ column: string; order: 'ASC' | 'DESC' }>;
  lang?: string;
  filters?: Array<{
    key: string;
    operator: string;
    values: unknown[];
  }>;
}
