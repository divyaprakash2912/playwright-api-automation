import type {
  CampaignPayload,
  UpdateCampaignPayload,
  AudiencePayload,
  UpdateAudiencePayload,
} from '@/models/Engage';

const DEFAULT_ENTITY_ID = process.env['DEFAULT_ENTITY_ID'] ?? '303';
const DEFAULT_ENTITY_TYPE: 'AGENCY' | 'CLIENT' = 'AGENCY';

export function buildEngageCampaignPayload(
  overrides: Partial<CampaignPayload> & { campaign?: Partial<CampaignPayload['campaign']> } = {},
): CampaignPayload {
  const now = Date.now();

  const defaultPayload: CampaignPayload = {
    entityId: DEFAULT_ENTITY_ID,
    entityType: DEFAULT_ENTITY_TYPE,
    userId: 6080,
    campaign: {
      name: `Test Campaign ${now}`,
      type: 'TTYA_AUDIENCE',
      country: 'india',
      status: 'DRAFT',
      objective: 'Visitors',
      category: 'Promotion',
      brief: 'Test campaign for automation',
      metadata: { test: 'automated' },
      startDate: now,
      endDate: now + 86_400_000,
      audienceIds: [],
    },
  };

  return {
    ...defaultPayload,
    ...overrides,
    campaign: {
      ...defaultPayload.campaign,
      ...(overrides.campaign ?? {}),
    },
  };
}

export function buildUpdateEngageCampaignPayload(
  campaignId: number,
  overrides: Partial<UpdateCampaignPayload> & { campaign?: Partial<UpdateCampaignPayload['campaign']> } = {},
): UpdateCampaignPayload {
  const now = Date.now();

  const defaultPayload: UpdateCampaignPayload = {
    entityId: DEFAULT_ENTITY_ID,
    entityType: DEFAULT_ENTITY_TYPE,
    campaign: {
      campaignId,
      name: `Updated Campaign ${now}`,
      category: 'Promotion',
      brief: 'Updated brief',
      metadata: { updated: true },
      startDate: now,
      endDate: now + 86_400_000,
    },
  };

  return {
    ...defaultPayload,
    ...overrides,
    campaign: {
      ...defaultPayload.campaign,
      ...(overrides.campaign ?? {}),
    },
  };
}

export function buildEngageAudiencePayload(
  overrides: Partial<AudiencePayload> & { audience?: Partial<AudiencePayload['audience']> } = {},
): AudiencePayload {
  const now = Date.now();

  const defaultPayload: AudiencePayload = {
    entityId: DEFAULT_ENTITY_ID,
    entityType: DEFAULT_ENTITY_TYPE,
    audience: {
      name: `Test Audience ${now}`,
      type: 'USER_ATTRIBUTES',
      info: {
        filters: [
          {
            column: 'age_band',
            operator: 'IN',
            value: ['45 - 49'],
          },
        ],
      },
    },
  };

  return {
    ...defaultPayload,
    ...overrides,
    audience: {
      ...defaultPayload.audience,
      ...(overrides.audience ?? {}),
    },
  };
}

export function buildUpdateEngageAudiencePayload(
  audienceId: string,
  overrides: Partial<UpdateAudiencePayload> & { audience?: Partial<UpdateAudiencePayload['audience']> } = {},
): UpdateAudiencePayload {
  const now = Date.now();

  const defaultPayload: UpdateAudiencePayload = {
    entityId: DEFAULT_ENTITY_ID,
    entityType: DEFAULT_ENTITY_TYPE,
    audience: {
      audienceId,
      name: `Updated Audience ${now}`,
      type: 'USER_ATTRIBUTES',
      info: {
        filters: [
          {
            column: 'age_band',
            operator: 'IN',
            value: ['35 - 39'],
          },
        ],
      },
    },
  };

  return {
    ...defaultPayload,
    ...overrides,
    audience: {
      ...defaultPayload.audience,
      ...(overrides.audience ?? {}),
    },
  };
}
