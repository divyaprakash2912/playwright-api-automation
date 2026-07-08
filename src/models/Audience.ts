export interface AudienceDefinition {
  type: 'activity' | 'attribute';
  activities?: ActivityDefinition[];
  rules?: AttributeRule[];
  match_type?: 'ANY' | 'ALL';
}

export interface ActivityDefinition {
  event_name: string;
  filters?: ActivityFilter[];
}

export interface ActivityFilter {
  field: string;
  operator: string;
  value: string;
}

export interface AttributeRule {
  field: string;
  operator: string;
  value: string;
}

export interface AudienceSegmentPayload {
  name: string;
  display_name: string;
  ttl: number;
  is_visible: boolean;
  description?: string;
  audience_type?: string;
  audience_definition?: AudienceDefinition;
}

export interface UploadAudiencePayload {
  segmentId: string;
  csvContent: string;
  mode: 'APPEND' | 'REPLACE';
  audience_type?: string;
  is_visible?: boolean;
  display_name?: string;
  name?: string;
}

export interface EstimateReachPayload {
  audience_segment_id?: string;
  audience_definition?: AudienceDefinition | Record<string, unknown>;
  [key: string]: unknown;
}

export interface RegisterTagValidation {
  type: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
}

export interface RegisterTagPayload {
  client_id?: number;
  tag: string;
  type: 'STRING' | 'NUMBER';
  entity_type: string;
  tag_type: string;
  tag_dropdown_enabled?: boolean;
  tag_alias?: string;
  visibility?: boolean;
  validation?: RegisterTagValidation;
}

export interface UserTagEntry {
  id: string;
  tags: Record<string, string[]>;
}

export interface PostUserTagsPayload {
  client_id: number;
  data: UserTagEntry[];
}
