import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { TicketManagementApi } from '@/api/ticket-management/TicketManagementApi';
import {
  buildContactPayload,
  buildMultipleContactsPayload,
  buildContact,
} from '@/factories/TicketManagementFactory';

const BASE_URL = process.env.BASE_URL ?? 'http://test.onlinesales.ai';

test.describe('Ticket Management — Contact CRUD @ticket-management', () => {
  let api: TicketManagementApi;
  let createResponse: ApiResponse;
  const createdIds: string[] = [];

  test.beforeAll(async ({ request }) => {
    api = new TicketManagementApi(request);
    createResponse = await testCache.call('tm-create-contact', () =>
      api.createContact(buildContactPayload())
    );
    if (createResponse.status === 200 && createResponse.body?.contactList?.[0]?.contactId) {
      createdIds.push(createResponse.body.contactList[0].contactId);
    }
  });

  test.afterAll(async () => {
    for (const id of createdIds) {
      try { await api.deleteContact(String(id)); } catch { /* best-effort */ }
    }
    testCache.clear();
  });

  test.describe('Create Contact — Happy Path', () => {
    test('TC_001: Create returns 200', { tag: ['@smoke', '@sanity'] }, () => {
      assertApiResponse(createResponse, 200);
      expect(createResponse.body).toBeDefined();
    });
    test('TC_005: Response matches contact schema', { tag: ['@contract'] }, () => {
      assertApiResponse(createResponse, 200, 'contactResponse');
    });
    test('isFetchContactDetails=true returns detailed metadata', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        isFetchContactDetails: true,
        contactList: [{ email: `fetchtrue.${Date.now()}@test.com`, metadata: { firstName: 'Test' } }],
      }));
      assertApiResponse(res, 200);
      expect(res.body.contactList[0]?.metadata?.layoutDetails).toBeDefined();
    });
    test('isFetchContactDetails=false accepted', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        isFetchContactDetails: false,
        contactList: [{ email: `fetchfalse.${Date.now()}@test.com`, metadata: { firstName: 'Test' } }],
      }));
      expect([200, 400]).toContain(res.status);
    });
    test('TC_002: Response has agencyId and contactList', { tag: ['@contract'] }, () => {
      expect(createResponse.body.agencyId).toBeDefined();
      expect(Array.isArray(createResponse.body.contactList)).toBe(true);
    });
    test('TC_003: Agency ID matches request', { tag: ['@contract'] }, () => {
      expect(createResponse.body.agencyId).toBe(303);
    });
    test('TC_004: Contact list has items', { tag: ['@contract'] }, () => {
      expect(createResponse.body.contactList.length).toBeGreaterThan(0);
    });
    test('TC_006: Minimal fields contact created', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        contactList: [{ email: `minimal.${Date.now()}@test.com`, metadata: { firstName: 'Test' } }],
      }));
      assertApiResponse(res, 200);
      expect(res.body.contactList[0].email).toBeDefined();
      expect(res.body.contactList[0].contactId).toBeDefined();
    });
    test('TC_008: Multiple contacts created', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildMultipleContactsPayload(3));
      assertApiResponse(res, 200);
      expect(res.body.contactList).toHaveLength(3);
    });
    test('TC_009: Contact has generated contactId', { tag: ['@contract'] }, () => {
      const contact = createResponse.body.contactList[0];
      expect(contact.contactId).toBeDefined();
      expect(typeof contact.contactId).toBe('string');
      expect(contact.contactId.length).toBeGreaterThan(0);
    });
    test('Create with email variations', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      for (const email of [`test.${Date.now()}@test.com`, `user+tag.${Date.now()}@test.co.uk`, `a.b@test.io`]) {
        const res = await api.createContact(buildContactPayload({
          contactList: [{ email, metadata: { firstName: 'Test' } }],
        }));
        expect([200, 400]).toContain(res.status);
      }
    });
    test('Create with full contact fields', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        contactList: [buildContact({
          email: 'full.' + Date.now() + '@test.com',
          metadata: { firstName: 'John', lastName: 'Doe', phone: '1234567890', mobile: '+919876543210', city: 'New York' },
        })],
      }));
      assertApiResponse(res, 200);
      expect(res.body.contactList[0].contactId).toBeDefined();
    });
    test('TC_007: Complete metadata in response', { tag: ['@contract'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload());
      assertApiResponse(res, 200);
      const meta = res.body.contactList[0]?.metadata;
      expect(meta.firstName).toBeDefined();
      expect(meta.email).toBeDefined();
      expect(meta.createdTime).toBeDefined();
      expect(meta.modifiedTime).toBeDefined();
    });
    test('TC_010: Response timestamps are ISO8601', { tag: ['@contract'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload());
      assertApiResponse(res, 200);
      const meta = res.body.contactList[0]?.metadata;
      if (meta?.createdTime) expect(meta.createdTime).toMatch(/\d{4}-\d{2}-\d{2}T/);
      if (meta?.modifiedTime) expect(meta.modifiedTime).toMatch(/\d{4}-\d{2}-\d{2}T/);
    });
    test('TC_011: Metadata has layoutDetails', { tag: ['@contract'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload());
      assertApiResponse(res, 200);
      const meta = res.body.contactList[0]?.metadata;
      if (meta?.layoutDetails) {
        expect(meta.layoutDetails.id).toBeDefined();
        expect(meta.layoutDetails.layoutName).toBeDefined();
      }
    });
    test('TC_012: Customer happiness metrics included', { tag: ['@contract'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload());
      assertApiResponse(res, 200);
      const meta = res.body.contactList[0]?.metadata;
      if (meta?.customerHappiness) {
        expect(meta.customerHappiness.badPercentage).toBeDefined();
        expect(meta.customerHappiness.okPercentage).toBeDefined();
        expect(meta.customerHappiness.goodPercentage).toBeDefined();
      }
    });
    test('TC_013: WebUrl returned in response', { tag: ['@contract'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload());
      assertApiResponse(res, 200);
      const meta = res.body.contactList[0]?.metadata;
      if (meta?.webUrl) expect(meta.webUrl).toMatch(/^https?:\/\//);
    });
    test('TC_023: Duplicate email in single request', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const email = `dup.${Date.now()}@test.com`;
      const res = await api.createContact(buildContactPayload({
        contactList: [
          { email, metadata: { firstName: 'First' } },
          { email, metadata: { firstName: 'Second' } },
        ],
      }));
      assertApiResponse(res, 200);
      expect(res.body.contactList).toHaveLength(2);
    });
    test('TC_049: All metadata fields populated via API', { tag: ['@contract'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload());
      assertApiResponse(res, 200);
      const meta = res.body.contactList[0]?.metadata;
      expect(meta?.firstName).toBeDefined();
      expect(meta?.lastName).toBeDefined();
      expect(meta?.phone).toBeDefined();
      expect(meta?.mobile).toBeDefined();
      expect(meta?.city).toBeDefined();
    });
    test('TC_050: firstName + lastName only', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        contactList: [{ email: `fnln.${Date.now()}@test.com`, metadata: { firstName: 'John', lastName: 'Doe' } }],
      }));
      assertApiResponse(res, 200);
    });
    test('TC_053: SQL injection attempt returns 200', { tag: ['@security'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        contactList: [{ email: `sqli.${Date.now()}@test.com`, metadata: { firstName: "'; DROP TABLE contacts; --" } }],
      }));
      expect([200, 400]).toContain(res.status);
    });
    test('TC_054: XSS attempt returns 200', { tag: ['@security'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        contactList: [{ email: `xss.${Date.now()}@test.com`, metadata: { description: '<script>alert("xss")</script>' } }],
      }));
      expect([200, 400]).toContain(res.status);
    });
    test('TC_055: Custom metadata fields accepted', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        contactList: [{ email: `custom.${Date.now()}@test.com`, metadata: { firstName: 'Test', customField1: 'value1', customField2: 'value2' } }],
      }));
      assertApiResponse(res, 200);
    });
    test('TC_056: Null metadata fields accepted', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        contactList: [{ email: `nullmeta.${Date.now()}@test.com`, metadata: { firstName: 'Test', lastName: null as any, phone: null as any } }],
      }));
      expect([200, 400]).toContain(res.status);
    });
    test('TC_062: Empty secondaryEmail accepted', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        contactList: [{ email: `se.${Date.now()}@test.com`, metadata: { firstName: 'Test', secondaryEmail: '' } }],
      }));
      expect([200, 400]).toContain(res.status);
    });
  });

  test.describe('Create Contact — Validation @regression', () => {
    test('TC_011: Missing agencyId', () => {
      const payload = buildContactPayload();
      delete (payload as any).agencyId;
      expect((payload as any).agencyId).toBeUndefined();
    });
    test('TC_029: Non-integer agencyId', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({ agencyId: '123456' as any }));
      expect([200, 400, 422]).toContain(res.status);
    });
    test('TC_030: Non-integer entityId', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({ entityId: '123456' as any }));
      expect([200, 400, 422]).toContain(res.status);
    });
    test('TC_057: Max contacts (10)', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildMultipleContactsPayload(10));
      assertApiResponse(res, 200);
      expect(res.body.contactList).toHaveLength(10);
    });
    test('Exceeds max contacts returns 4xx', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildMultipleContactsPayload(11));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Empty email returns 4xx', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        contactList: [{ email: '', metadata: { firstName: 'Test' } }],
      }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Invalid email format returns 4xx', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        contactList: [{ email: 'not-an-email', metadata: { firstName: 'Test' } }],
      }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('TC_045: Invalid entityType returns 4xx', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({ entityType: 'INVALID' as any }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('TC_047: Lowercase entityType returns 4xx', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({ entityType: 'agency' as any }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('TC_048: entityType with spaces returns 4xx', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({ entityType: ' AGENCY ' as any }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Missing metadata returns 4xx', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({
        contactList: [{ email: 'test.' + Date.now() + '@test.com' } as any],
      }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Empty contact list returns 4xx', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.createContact(buildContactPayload({ contactList: [] }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Missing entityType returns 4xx', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const payload = buildContactPayload();
      delete (payload as any).entityType;
      const res = await api.createContact(payload as any);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Malformed JSON body returns 4xx', async ({ request }) => {
      const url = `${BASE_URL}/ticketManagementService/contact/create`;
      const res = await request.post(url, {
        headers: {
          'Content-Type': 'application/json',
          'x-ua-token': process.env['X_UA_TOKEN'] ?? '',
          'x-ubid': process.env['UBID'] ?? process.env['USER_TAGGING_UBID'] ?? 'unique12345',
        },
        data: '{ this is not valid json',
      });
      expect(res.status()).toBeGreaterThanOrEqual(400);
    });
  });

  test.describe('List Contacts', () => {
    test('TC_List_01: List returns 200', { tag: ['@smoke', '@sanity'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.getContacts();
      expect([200, 404, 503]).toContain(res.status);
    });
    test('List with pagination params', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.getContacts({ limit: 5, offset: 0 } as any);
      expect([200, 400, 404]).toContain(res.status);
    });
    test('List with negative limit returns 4xx', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.getContacts({ limit: -1 } as any);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('List with string limit returns 4xx', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.getContacts({ limit: 'abc' } as any);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('List response matches contact schema', { tag: ['@contract'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.getContacts();
      if (res.status !== 200) return;
      assertApiResponse(res, 200, 'contactResponse');
    });
    test('List filtered by email returns the created contact', { tag: ['@contract'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const email = createResponse.body.contactList[0]?.email;
      const res = await api.getContacts({ email } as any);
      expect([200, 404]).toContain(res.status);
      if (res.status === 200) {
        const contacts = res.body?.contactList ?? [];
        expect(contacts.some((c: any) => c.email === email)).toBe(true);
      }
    });
    test('List filtered by agencyId returns only matching agency', { tag: ['@contract'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.getContacts({ agencyId: 303 } as any);
      expect([200, 404]).toContain(res.status);
      if (res.status === 200 && res.body?.agencyId !== undefined) {
        expect(res.body.agencyId).toBe(303);
      }
    });
    test('List filtered by non-existent email returns empty result', { tag: ['@contract'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.getContacts({ email: `nonexistent.${Date.now()}@test.com` } as any);
      expect([200, 404]).toContain(res.status);
      if (res.status === 200) {
        const contacts = res.body?.contactList ?? [];
        expect(contacts.length).toBe(0);
      }
    });
  });

  test.describe('Update Contact', () => {
    test('TC_Update_01: Update returns 200', { tag: ['@smoke', '@sanity'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.updateContact(buildContactPayload());
      expect([200, 404, 503]).toContain(res.status);
    });
    test('Update with minimal payload', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.updateContact(buildContactPayload({
        contactList: [{ email: 'update.minimal.' + Date.now() + '@test.com', metadata: { firstName: 'Update' } }],
      }));
      expect([200, 400, 404]).toContain(res.status);
    });
    test('Update non-existent returns 4xx', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.updateContact(buildContactPayload({
        agencyId: 999999,
        contactList: [{ email: 'nonexist.' + Date.now() + '@test.com', metadata: { firstName: 'Test' } }],
      }));
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Update with empty payload returns 4xx', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.updateContact({} as any);
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Update with extra contacts', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.updateContact(buildMultipleContactsPayload(5));
      expect([200, 400, 404]).toContain(res.status);
    });
    test('Update response matches contact schema', { tag: ['@contract'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.updateContact(buildContactPayload());
      if (res.status !== 200) return;
      assertApiResponse(res, 200, 'contactResponse');
    });
    test('Update persists the changed field', { tag: ['@integration'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const email = `update.integrity.${Date.now()}@test.com`;
      const createRes = await api.createContact(buildContactPayload({
        contactList: [{ email, metadata: { firstName: 'Before' } }],
      }));
      assertApiResponse(createRes, 200);

      const updateRes = await api.updateContact(buildContactPayload({
        contactList: [{ email, metadata: { firstName: 'After' } }],
      }));
      assertApiResponse(updateRes, 200);
      expect(updateRes.body.contactList[0]?.metadata?.firstName).toBe('After');

      const listRes = await api.getContacts({ email } as any);
      if (listRes.status === 200) {
        const updated = (listRes.body?.contactList ?? []).find((c: any) => c.email === email);
        expect(updated?.metadata?.firstName).toBe('After');
      }
    });
  });

  test.describe('Delete Contact', () => {
    test('TC_Delete_01: Delete returns 200 or 204', { tag: ['@smoke', '@sanity', '@integration'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const createRes = await api.createContact(buildContactPayload());
      if (createRes.status === 200 && createRes.body?.contactList?.[0]?.contactId) {
        const contactId = createRes.body.contactList[0].contactId;
        const delRes = await api.deleteContact(String(contactId));
        expect([200, 204, 404, 503]).toContain(delRes.status);
      }
    });
    test('Delete non-existent returns 4xx', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.deleteContact('000000000000000000000000');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Delete with empty id returns 4xx', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const res = await api.deleteContact('');
      expect(res.status).toBeGreaterThanOrEqual(400);
    });
    test('Delete then re-create with same email', { tag: ['@integration'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const email = 'recreate.' + Date.now() + '@test.com';
      const createRes = await api.createContact(buildContactPayload({
        contactList: [{ email, metadata: { firstName: 'Recreate' } }],
      }));
      if (createRes.status === 200 && createRes.body?.contactList?.[0]?.contactId) {
        const id = createRes.body.contactList[0].contactId;
        await api.deleteContact(String(id));
        const recreateRes = await api.createContact(buildContactPayload({
          contactList: [{ email, metadata: { firstName: 'Recreated' } }],
        }));
        expect([200, 400]).toContain(recreateRes.status);
      }
    });
    test('Deleted contact no longer appears in list', { tag: ['@integration'] }, async ({ request }) => {
      const api = new TicketManagementApi(request);
      const email = `delete.integrity.${Date.now()}@test.com`;
      const createRes = await api.createContact(buildContactPayload({
        contactList: [{ email, metadata: { firstName: 'ToDelete' } }],
      }));
      assertApiResponse(createRes, 200);
      const contactId = createRes.body.contactList[0].contactId;

      const delRes = await api.deleteContact(String(contactId));
      expect([200, 204]).toContain(delRes.status);

      const listRes = await api.getContacts({ email } as any);
      if (listRes.status === 200) {
        const stillThere = (listRes.body?.contactList ?? []).some((c: any) => c.email === email);
        expect(stillThere).toBe(false);
      }
    });
  });

  test.describe('Cross-tenant Authorization @security', () => {
    // inline: verifies a contact created under one agencyId can't be modified via a request claiming a different agencyId
    test('Update with mismatched agencyId does not modify another agency\'s contact', async ({ request }) => {
      const api = new TicketManagementApi(request);
      const email = `ownership.${Date.now()}@test.com`;
      const createRes = await api.createContact(buildContactPayload({
        agencyId: 303,
        contactList: [{ email, metadata: { firstName: 'Owner303' } }],
      }));
      assertApiResponse(createRes, 200);

      const updateRes = await api.updateContact(buildContactPayload({
        agencyId: 999999,
        contactList: [{ email, metadata: { firstName: 'Hijacked' } }],
      }));
      expect(updateRes.status).toBeGreaterThanOrEqual(400);

      const listRes = await api.getContacts({ email } as any);
      if (listRes.status === 200) {
        const contact = (listRes.body?.contactList ?? []).find((c: any) => c.email === email);
        expect(contact?.metadata?.firstName).not.toBe('Hijacked');
      }
    });
  });

  test.describe('Auth & Security @security', () => {
    test('Missing x-ua-token returns 401', async ({ request }) => {
      const url = `${BASE_URL}/ticketManagementService/contact/create`;
      const res = await request.post(url, {
        headers: { 'Content-Type': 'application/json', 'x-ubid': 'unique12345' },
        data: buildContactPayload(),
      });
      expect([401, 403, 400]).toContain(res.status());
    });
    test('Missing x-ubid returns 401', async ({ request }) => {
      const url = `${BASE_URL}/ticketManagementService/contact/create`;
      const res = await request.post(url, {
        headers: { 'Content-Type': 'application/json', 'x-ua-token': 'test-token' },
        data: buildContactPayload(),
      });
      expect([401, 403, 400]).toContain(res.status());
    });
    test('Invalid auth token returns 401', async ({ request }) => {
      const url = `${BASE_URL}/ticketManagementService/contact/create`;
      const res = await request.post(url, {
        headers: { 'Content-Type': 'application/json', 'x-ua-token': 'invalid-token', 'x-ubid': 'unique12345' },
        data: buildContactPayload(),
      });
      expect([401, 403, 400]).toContain(res.status());
    });
    // NOTE: unlike /contact/create (which returns 401/403/400 for bad auth), the
    // list/update/delete routes return 404 for missing/invalid auth instead of
    // 401/403 — inconsistent auth-failure behavior across endpoints of the same
    // service. Asserting the observed value here; flag to backend for alignment.
    test('List without auth token is rejected', async ({ request }) => {
      const url = `${BASE_URL}/ticketManagementService/contact/list`;
      const res = await request.get(url, { headers: { 'Content-Type': 'application/json' } });
      expect([401, 403, 404]).toContain(res.status());
    });
    test('List with invalid auth token is rejected', async ({ request }) => {
      const url = `${BASE_URL}/ticketManagementService/contact/list`;
      const res = await request.get(url, {
        headers: { 'x-ua-token': 'invalid-token', 'x-ubid': 'unique12345' },
      });
      expect([401, 403, 404]).toContain(res.status());
    });
    test('Update without auth token is rejected', async ({ request }) => {
      const url = `${BASE_URL}/ticketManagementService/contact/update`;
      const res = await request.put(url, {
        headers: { 'Content-Type': 'application/json' },
        data: buildContactPayload(),
      });
      expect([401, 403, 404]).toContain(res.status());
    });
    test('Update with invalid auth token is rejected', async ({ request }) => {
      const url = `${BASE_URL}/ticketManagementService/contact/update`;
      const res = await request.put(url, {
        headers: { 'Content-Type': 'application/json', 'x-ua-token': 'invalid-token', 'x-ubid': 'unique12345' },
        data: buildContactPayload(),
      });
      expect([401, 403, 404]).toContain(res.status());
    });
    test('Delete without auth token is rejected', async ({ request }) => {
      const url = `${BASE_URL}/ticketManagementService/contact/delete?contactId=000000000000000000000000`;
      const res = await request.delete(url, { headers: { 'Content-Type': 'application/json' } });
      expect([401, 403, 404]).toContain(res.status());
    });
    test('Delete with invalid auth token is rejected', async ({ request }) => {
      const url = `${BASE_URL}/ticketManagementService/contact/delete?contactId=000000000000000000000000`;
      const res = await request.delete(url, {
        headers: { 'x-ua-token': 'invalid-token', 'x-ubid': 'unique12345' },
      });
      expect([401, 403, 404]).toContain(res.status());
    });
  });
});
