export type EntityType = 'AGENCY' | 'CUSTOMER' | 'VENDOR' | 'PARTNER';
export type SourceDesk = 'ZOHO' | 'ZENDESK' | 'FRESHDESK' | 'INTERNAL';

export interface ContactMetadata {
  firstName?: string;
  lastName?: string;
  phone?: string;
  mobile?: string;
  secondaryEmail?: string;
  description?: string;
  city?: string;
  state?: string;
  country?: string;
  zip?: string;
  street?: string;
  type?: string;
  facebook?: string;
  twitter?: string;
  linkedin?: string;
  title?: string;
  [key: string]: unknown;
}

export interface Contact {
  email: string;
  metadata?: ContactMetadata;
}

export interface CreateContactPayload {
  agencyId: number;
  entityId: number;
  entityType: EntityType;
  sourceDesk?: SourceDesk;
  isFetchContactDetails?: boolean;
  contactList: Contact[];
}

export interface ContactQuery {
  agencyId?: number;
  entityId?: number;
  entityType?: EntityType;
  email?: string;
  limit?: number;
  offset?: number;
}
