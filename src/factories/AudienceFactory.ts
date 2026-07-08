import type {
  AudienceSegmentPayload,
  AudienceDefinition,
  ActivityDefinition,
  AttributeRule,
  UploadAudiencePayload,
  EstimateReachPayload,
  RegisterTagPayload,
  PostUserTagsPayload,
} from '@/models/Audience';

const AUDIENCE_TOKEN =
  process.env['AUDIENCE_TOKEN'] ??
  process.env['AUDIENCE_SEGMENT_TOKEN'] ??
  process.env['BEARER_TOKEN'] ??
  '';
const RETAILER_ID = process.env['DEFAULT_RETAILER_ID'] ?? '303';
const CLIENT_ID = parseInt(
  process.env['CLIENT_ID'] ?? process.env['USER_TAGGING_CLIENT_ID'] ?? '1234700',
  10,
);
const UA_TOKEN =
  process.env['UA_TOKEN'] ??
  process.env['USER_TAGGING_UA_TOKEN'] ??
  process.env['AUDIENCE_TOKEN'] ??
  '';
const UBID = process.env['UBID'] ?? process.env['USER_TAGGING_UBID'] ?? 'unique12345';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function segmentUid(prefix = 'test_seg'): string {
  const ts = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}_${ts}_${suffix}`;
}

function tagUid(): string {
  const ts = Date.now().toString().slice(-8);
  return `auto_tag_${ts}`;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

// ---------------------------------------------------------------------------
// Auth headers
// ---------------------------------------------------------------------------

/** Headers for Audience Segment API calls using AUDIENCE_TOKEN. */
export function audienceAuthHeaders(
  overrides?: Record<string, string>,
): Record<string, string> {
  return {
    'x-token': AUDIENCE_TOKEN,
    'x-retailer-id': RETAILER_ID,
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Definition builders
// ---------------------------------------------------------------------------

export function buildActivityDefinition(
  overrides?: Partial<AudienceDefinition> & { eventName?: string; filterField?: string; filterOperator?: string; filterValue?: string },
): AudienceDefinition {
  return {
    type: 'activity',
    match_type: 'ANY',
    activities: [
      {
        event_name: overrides?.eventName ?? 'purchase',
        filters: [
          {
            field: overrides?.filterField ?? 'amount',
            operator: (overrides?.filterOperator as any) ?? 'GREATER_THAN',
            value: overrides?.filterValue ?? '50',
          },
        ],
      },
    ],
    ...overrides,
  };
}

export function buildAttributeDefinition(
  overrides?: Partial<AudienceDefinition> & { ruleField?: string; ruleOperator?: string; ruleValue?: string },
): AudienceDefinition {
  return {
    type: 'attribute',
    rules: [
      {
        field: overrides?.ruleField ?? 'age',
        operator: (overrides?.ruleOperator as any) ?? 'GREATER_THAN',
        value: overrides?.ruleValue ?? '25',
      },
    ],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Factory functions
// ---------------------------------------------------------------------------

export function buildAudienceSegmentPayload(
  overrides?: Partial<AudienceSegmentPayload>,
): AudienceSegmentPayload {
  const uid = segmentUid();
  return {
    name: uid,
    display_name: `Test Segment ${uid}`,
    ttl: 30,
    is_visible: true,
    ...overrides,
  };
}

export function buildRegisterTagPayload(
  overrides?: any,
): RegisterTagPayload {
  return {
    client_id: CLIENT_ID,
    tag: tagUid(),
    type: 'STRING',
    entity_type: 'user',
    tag_type: 'native',
    visibility: true,
    tag_dropdown_enabled: false,
    validation: {
      type: 'string',
      minLength: 1,
      maxLength: 100,
      required: false,
    },
    ...overrides,
  };
}

export function buildPostUserTagsPayload(
  ubid: string,
  tagKey = 'customer_type',
  values: string[] = ['premium'],
  overrides?: Partial<PostUserTagsPayload>,
): PostUserTagsPayload {
  return {
    client_id: CLIENT_ID,
    data: [{ id: ubid, tags: { [tagKey]: values } }],
    ...overrides,
  };
}

export function buildCsvContent(rowCount = 3, columns = 'email'): string {
  const lines: string[] = [columns];
  for (let i = 0; i < rowCount; i++) {
    lines.push(`test${i}@example.com`);
  }
  return lines.join('\n');
}

export function buildUploadAudiencePayload(
  segmentId: string,
  overrides?: Partial<Omit<UploadAudiencePayload, 'segmentId'>>,
): UploadAudiencePayload {
  return {
    segmentId,
    csvContent: buildCsvContent(),
    mode: 'REPLACE',
    audience_type: 'USER_INFO',
    is_visible: true,
    ...overrides,
  };
}

export function buildEstimateReachPayload(
  overrides?: Partial<EstimateReachPayload>,
): EstimateReachPayload {
  return {
    audience_segment_id: process.env['KNOWN_AUDIENCE_SEGMENT_ID'] ?? '',
    ...overrides,
  };
}

/** Headers for User Tagging API calls (x-ua-token + x-ubid). */
export function userTaggingAuthHeaders(
  overrides?: Record<string, string>,
): Record<string, string> {
  return {
    'x-ua-token': UA_TOKEN,
    'x-ubid': UBID,
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...overrides,
  };
}
