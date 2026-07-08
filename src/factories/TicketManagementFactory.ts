import type { CreateContactPayload, Contact, EntityType } from '@/models/TicketManagement';

export function buildContactPayload(overrides?: Partial<CreateContactPayload>): CreateContactPayload {
  return {
    agencyId: 303,
    entityId: 1234698,
    entityType: 'AGENCY',
    sourceDesk: 'ZOHO',
    contactList: [buildContact({ email: `test.${Date.now()}@test.com` })],
    ...overrides,
  };
}

export function buildContact(overrides?: Partial<Contact>): Contact {
  return {
    email: `contact.${Date.now()}@test.com`,
    metadata: {
      firstName: 'John',
      lastName: 'Doe',
      phone: '1234567890',
      mobile: '+919876543210',
      city: 'New York',
      ...overrides?.metadata,
    },
    ...overrides,
  };
}

export function buildMultipleContactsPayload(count: number): CreateContactPayload {
  const contacts: Contact[] = Array.from({ length: count }, (_, i) => ({
    email: `multi.${i}.${Date.now()}@test.com`,
    metadata: { firstName: `User${i}`, phone: `${1234567890 + i}` },
  }));
  return {
    agencyId: 303,
    entityId: 1234698,
    entityType: 'AGENCY',
    sourceDesk: 'ZOHO',
    contactList: contacts,
  };
}
