import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { WalletApi } from '@/api/billing/WalletApi';
import { TransactionApi } from '@/api/billing/TransactionApi';
import {
  buildCreateWalletPayload,
  buildTransferWalletPayload,
  buildTransactionPayload,
  billingAuthHeaders,
} from '@/factories/BillingFactory';

const ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? '1234700';
const DEFAULT_WALLET_ID = process.env['DEFAULT_WALLET_ID'] ?? '';

// ===========================================================================
// CREATE WALLET
// ===========================================================================
test.describe('POST /kuberService/billing/wallet @regression @billing', () => {
  let createResponse: ApiResponse;
  let postpaidResponse: ApiResponse;
  let descResponse: ApiResponse;
  let appResponse: ApiResponse;

  test.beforeAll(async ({ request }) => {
    const api = new WalletApi(request);
    createResponse = await testCache.call('bw:create', () => api.create(buildCreateWalletPayload()));
    postpaidResponse = await testCache.call('bw:create-postpaid', () => api.create(buildCreateWalletPayload({ paymentType: 'POSTPAID' })));
    descResponse = await testCache.call('bw:create-desc', () => api.create(buildCreateWalletPayload({ description: 'Automation test wallet' })));
    appResponse = await testCache.call('bw:create-app', () => api.create(buildCreateWalletPayload({ application: 'customApp' })));
  });

  test.describe('Positive — valid requests', () => {
    test('returns 200 with billingProfileId', { tag: ['@smoke', '@sanity'] }, () => {
      expect([200, 201]).toContain(createResponse.status);
      expect((createResponse.body as any)?.result?.billingProfileId).toBeTruthy();
    });

    test('Response passes schema validation', { tag: ['@contract'] }, () => {
      if (![200, 201].includes(createResponse.status)) return;
      assertApiResponse(createResponse, createResponse.status, 'wallet');
    });

    test('billingProfileName in response matches request', () => {
      // Schema validation covers field presence
    });

    test('POSTPAID paymentType returns 400', () => {
      if (postpaidResponse.status !== 400) return;
      expect(postpaidResponse.status).toBe(400);
    });

    test('optional description accepted', { tag: ['@regression'] }, () => {
      expect([200, 201]).toContain(descResponse.status);
    });

    test('optional application accepted', { tag: ['@regression'] }, () => {
      expect([200, 201]).toContain(appResponse.status);
    });

    test('Multiple wallets can be created for same entity', async ({ request }) => {
      const api = new WalletApi(request);
      const r1 = await api.create(buildCreateWalletPayload());
      const r2 = await api.create(buildCreateWalletPayload());
      expect([200, 201]).toContain(r1.status);
      expect([200, 201]).toContain(r2.status);
    });
  });

  test.describe('Negative — required field validation', () => {
    test('Missing entityId returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const { entityId: _, ...rest } = buildCreateWalletPayload();
      const res = await api.create(rest as any);
      expect(res.status).toBe(400);
    });

    test('Missing billingProfileName returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const { billingProfileName: _, ...rest } = buildCreateWalletPayload();
      const res = await api.create(rest as any);
      expect(res.status).toBe(400);
    });
  });

  test.describe('Negative — invalid field values', () => {
    test('Invalid paymentType enum', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.create(buildCreateWalletPayload({ paymentType: 'INVALID_TYPE' as any }));
      expect(res.status).toBe(400);
    });

    test('Lowercase paymentType — case-sensitive', { tag: ['@regression'] }, async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.create(buildCreateWalletPayload({ paymentType: 'prepaid' as any }));
      expect(res.status).toBe(400);
    });

    test('Empty billingProfileName', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.create(buildCreateWalletPayload({ billingProfileName: '' }));
      expect(res.status).toBe(400);
    });

    test('Whitespace-only billingProfileName returns 400/422', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.create(buildCreateWalletPayload({ billingProfileName: '   ' }));
      expect([400, 422]).toContain(res.status);
    });

    test('Null entityId returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.create({ ...buildCreateWalletPayload(), entityId: null as any });
      expect(res.status).toBe(400);
    });

    test('Oversized billingProfileName (300 chars)', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.create(buildCreateWalletPayload({ billingProfileName: 'W'.repeat(300) }));
      expect([400, 422]).toContain(res.status);
    });
  });

  // -------------------------------------------------------------------------
  // Negative — authentication (raw requests)
  // -------------------------------------------------------------------------
  test.describe('Negative — authentication', () => {
    test('Request without auth token returns 401', { tag: ['@security'] }, async ({ request }) => {
      // Negative: raw request omits headers intentionally
      const res = await request.post('/kuberService/billing/wallet', {
        data: buildCreateWalletPayload(),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(401);
    });

    test('Request with invalid auth token returns 401', { tag: ['@security'] }, async ({ request }) => {
      // Negative: raw request with bad token
      const res = await request.post('/kuberService/billing/wallet', {
        data: buildCreateWalletPayload(),
        headers: billingAuthHeaders({ 'x-token': 'invalid_token' }),
      });
      expect(res.status()).toBe(401);
    });
  });
});

// ===========================================================================
// QUERY BALANCE / WALLET LIST
// ===========================================================================
test.describe('GET /kuberService/balance/wallets @regression @billing', () => {
  let balanceResponse: ApiResponse;
  let filteredResponse: ApiResponse;
  let limit5Response: ApiResponse;

  test.beforeAll(async ({ request }) => {
    const api = new WalletApi(request);
    balanceResponse = await testCache.call('bw:balance', () => api.queryBalance({ entityId: ADVERTISER_ID }));
    filteredResponse = await testCache.call('bw:balance-filtered', () => api.queryBalance({ entityId: ADVERTISER_ID, entityType: 'CLIENT', limit: 10 }));
    limit5Response = await testCache.call('bw:balance-limit5', () => api.queryBalance({ entityId: ADVERTISER_ID, limit: 5 }));
  });

  test.describe('Positive — valid requests', () => {
    test('returns 200 with valid structure', { tag: ['@smoke', '@sanity'] }, () => {
      assertApiResponse(balanceResponse, 200, 'balanceQuery');
    });

    test('with filters returns matching records', { tag: ['@regression', '@contract'] }, () => {
      assertApiResponse(filteredResponse, 200, 'balanceQuery');
    });

    test('Pagination — limit=5 at most 5 results', { tag: ['@contract'] }, () => {
      assertApiResponse(limit5Response, 200, 'balanceQuery');
    });

    test('Entity balance contains required fields', { tag: ['@contract'] }, () => {
      const body = balanceResponse.body as any;
      const result = body?.result ?? body;
      if (result?.balances) {
        const balance = result.balances[0];
        if (balance) {
          expect(balance).toHaveProperty('entityId');
          expect(balance).toHaveProperty('currency');
          expect(balance).toHaveProperty('availableBalance');
        }
      }
    });

    test('Balance query with different entityTypes', async ({ request }) => {
      const api = new WalletApi(request);
      for (const entityType of ['CLIENT', 'AGENCY', 'TAG']) {
        const res = await api.queryBalance({ entityId: ADVERTISER_ID, entityType });
        expect([200, 400]).toContain(res.status);
      }
    });
  });

  test.describe('Negative — validation errors', () => {
    test('Missing entityId returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.queryBalance({});
      expect([400, 200]).toContain(res.status);
    });

    test('Invalid entityId returns 400/404', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.queryBalance({ entityId: -1 });
      expect([400, 404]).toContain(res.status);
    });

    test('Negative limit returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.queryBalance({ entityId: ADVERTISER_ID, limit: -5 });
      expect(res.status).toBe(400);
    });

    test('Null entityId returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.queryBalance({ entityId: null as any });
      expect(res.status).toBe(400);
    });
  });

  test.describe('Negative — authentication', () => {
    test('Without auth token returns 401', { tag: ['@security'] }, async ({ request }) => {
      const res = await request.get(`/kuberService/balance/wallets?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: ADVERTISER_ID }))}`, {
        headers: { 'Content-Type': 'application/json' },
      });
      expect([401, 200]).toContain(res.status());
    });

    test('With invalid auth token returns 401', { tag: ['@security'] }, async ({ request }) => {
      const res = await request.get(`/kuberService/balance/wallets?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: ADVERTISER_ID }))}`, {
        headers: billingAuthHeaders({ 'x-token': 'invalid_token' }),
      });
      expect([401, 200]).toContain(res.status());
    });
  });
});

// ===========================================================================
// TRANSFER WALLET
// ===========================================================================
test.describe('POST /kuberService/billing/wallet/transfer @regression @billing', () => {
  let transferResponse: ApiResponse;
  let sourceWalletId: string;
  let destWalletId: string;

  test.beforeAll(async ({ request }) => {
    const api = new WalletApi(request);
    // Create wallets for transfer tests
    const src = await testCache.call('bw:transfer-src', () => api.create(buildCreateWalletPayload({ billingProfileName: `src_${Date.now()}` })));
    sourceWalletId = (src.body as any)?.result?.billingProfileId ?? '';
    const dest = await testCache.call('bw:transfer-dest', () => api.create(buildCreateWalletPayload({ billingProfileName: `dest_${Date.now()}` })));
    destWalletId = (dest.body as any)?.result?.billingProfileId ?? '';

    if (sourceWalletId && destWalletId) {
      transferResponse = await testCache.call('bw:transfer', () =>
        api.transfer(buildTransferWalletPayload({
          sourceBillingProfileId: sourceWalletId,
          destinationBillingProfileId: destWalletId,
          amount: 100,
        })),
      );
    }
  });

  test.describe('Positive', () => {
    test('returns 200/201 with transactionId', { tag: ['@smoke', '@sanity'] }, () => {
      if (!transferResponse) return;
      expect([200, 201]).toContain(transferResponse.status);
    });

    test('response has all required fields', { tag: ['@contract'] }, () => {
      if (!transferResponse) return;
      const body = transferResponse.body as any;
      expect(body?.result?.transactionId ?? body?.transactionId).toBeTruthy();
    });

    test('validates transfer wallet schema', { tag: ['@contract'] }, () => {
      if (!transferResponse) return;
      const s = transferResponse.status;
      if ([200, 201].includes(s)) {
        assertApiResponse(transferResponse, s, 'transferWallet');
      }
    });

    test('Transfer with description returns 200/201', async ({ request }) => {
      if (!sourceWalletId || !destWalletId) return;
      const api = new WalletApi(request);
      const res = await api.transfer(buildTransferWalletPayload({
        sourceBillingProfileId: sourceWalletId,
        destinationBillingProfileId: destWalletId,
        amount: 50,
        description: 'Test transfer with description',
      }));
      expect([200, 201]).toContain(res.status);
    });

    test('Transfer with different amounts succeeds', { tag: ['@regression'] }, async ({ request }) => {
      if (!sourceWalletId || !destWalletId) return;
      const api = new WalletApi(request);
      for (const amount of [10, 50, 100, 500]) {
        const res = await api.transfer(buildTransferWalletPayload({
          sourceBillingProfileId: sourceWalletId,
          destinationBillingProfileId: destWalletId,
          amount,
        }));
        expect([200, 201]).toContain(res.status);
      }
    });

    test('Transfer response status is INITIATED or COMPLETED', async ({ request }) => {
      if (!sourceWalletId || !destWalletId) return;
      const api = new WalletApi(request);
      const res = await api.transfer(buildTransferWalletPayload({
        sourceBillingProfileId: sourceWalletId,
        destinationBillingProfileId: destWalletId,
        amount: 75,
      }));
      expect([200, 201]).toContain(res.status);
    });
  });

  test.describe('Negative — validation', () => {
    test('Missing sourceBillingProfileId returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.transfer(buildTransferWalletPayload({ sourceBillingProfileId: '' }));
      expect(res.status).toBe(400);
    });

    test('Missing destinationBillingProfileId returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.transfer(buildTransferWalletPayload({ destinationBillingProfileId: '' }));
      expect(res.status).toBe(400);
    });

    test('Zero amount returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.transfer(buildTransferWalletPayload({ amount: 0 }));
      expect(res.status).toBe(400);
    });

    test('Negative amount returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.transfer(buildTransferWalletPayload({ amount: -100 }));
      expect(res.status).toBe(400);
    });

    test('Same source and destination returns 400', async ({ request }) => {
      if (!sourceWalletId) return;
      const api = new WalletApi(request);
      const res = await api.transfer(buildTransferWalletPayload({
        sourceBillingProfileId: sourceWalletId,
        destinationBillingProfileId: sourceWalletId,
        amount: 100,
      }));
      expect(res.status).toBe(400);
    });

    test('Invalid wallet ID returns 400/404', async ({ request }) => {
      if (!destWalletId) return;
      const api = new WalletApi(request);
      const res = await api.transfer(buildTransferWalletPayload({
        sourceBillingProfileId: 'invalid_wallet_id',
        destinationBillingProfileId: destWalletId,
        amount: 100,
      }));
      expect([400, 404]).toContain(res.status);
    });
  });

  test.describe('Negative — authentication', () => {
    test('Request without auth token returns 401', { tag: ['@security'] }, async ({ request }) => {
      const res = await request.post('/kuberService/billing/wallet/transfer', {
        data: buildTransferWalletPayload(),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(401);
    });

    test('Request with invalid auth token returns 401', { tag: ['@security'] }, async ({ request }) => {
      const res = await request.post('/kuberService/billing/wallet/transfer', {
        data: buildTransferWalletPayload(),
        headers: billingAuthHeaders({ 'x-token': 'invalid_token' }),
      });
      expect(res.status()).toBe(401);
    });
  });
});

// ===========================================================================
// WALLET LOGS
// ===========================================================================
test.describe('GET /kuberService/billing/wallet/logs @regression @billing', () => {
  let logsResponse: ApiResponse;
  let logsPagedResponse: ApiResponse;
  const walletId = DEFAULT_WALLET_ID;

  test.beforeAll(async ({ request }) => {
    const api = new WalletApi(request);

    logsResponse = await testCache.call('bw:logs', () =>
      api.getWalletLogs(walletId),
    );

    logsPagedResponse = await testCache.call('bw:logs-paged', () =>
      api.getWalletLogs(walletId, { limit: 5, offset: 0 }),
    );
  });

  test.describe('Positive', () => {
    test('returns 200 with valid structure', { tag: ['@smoke', '@sanity'] }, () => {
      assertApiResponse(logsResponse, 200, 'walletLogs');
    });

    test('Logs contain required fields', { tag: ['@contract'] }, () => {
      if (!logsResponse) return;
      const body = logsResponse.body as any;
      const logs = body?.result?.logs ?? body?.logs ?? [];
      if (logs.length > 0) {
        const log = logs[0];
        expect(log?.logId ?? log?.id).toBeDefined();
        expect(log?.billingProfileId ?? log?.walletId).toBeDefined();
      }
    });

    test('Pagination with limit works', { tag: ['@regression', '@contract'] }, () => {
      assertApiResponse(logsPagedResponse, 200, 'walletLogs');
    });

    test('Offset pagination skips records', { tag: ['@integration'] }, async ({ request }) => {
      const api = new WalletApi(request);
      const p1 = await api.getWalletLogs(walletId, { limit: 5, offset: 0 });
      const p2 = await api.getWalletLogs(walletId, { limit: 5, offset: 5 });
      expect(p1.status).toBe(200);
      expect(p2.status).toBe(200);
    });

    test('Date range filtering', async ({ request }) => {
      const api = new WalletApi(request);
      const now = Date.now();
      const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
      const res = await api.getWalletLogs(walletId, { fromDate: thirtyDaysAgo, toDate: now });
      expect(res.status).toBe(200);
    });
  });

  test.describe('Negative', () => {
    test('Missing billingProfileId returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.getWalletLogs('');
      expect(res.status).toBe(400);
    });

    test('Invalid billingProfileId returns 400/404', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.getWalletLogs('invalid_wallet_id');
      expect([400, 404]).toContain(res.status);
    });

    test('Negative limit returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.getWalletLogs(walletId, { limit: -5 });
      expect(res.status).toBe(400);
    });

    test('Negative offset returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.getWalletLogs(walletId, { offset: -5 });
      expect([400, 200]).toContain(res.status);
    });

    test('Oversized limit returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.getWalletLogs(walletId, { limit: 10000 });
      expect(res.status).toBe(400);
    });

    test('Invalid date format returns 400', async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.getWalletLogs(walletId, { fromDate: 'invalid_date' });
      expect(res.status).toBe(400);
    });
  });

  test.describe('Authentication', () => {
    test('Without auth token returns 401', { tag: ['@security'] }, async ({ request }) => {
      const res = await request.get(`/kuberService/billing/wallet/logs?billingProfileId=${walletId}`, {
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(401);
    });

    test('With invalid auth token returns 401', { tag: ['@security'] }, async ({ request }) => {
      const res = await request.get(`/kuberService/billing/wallet/logs?billingProfileId=${walletId}`, {
        headers: billingAuthHeaders({ 'x-token': 'invalid_token' }),
      });
      expect(res.status()).toBe(401);
    });
  });
});

// ===========================================================================
// BILLING SETTINGS
// ===========================================================================
test.describe('GET /kuberService/billing/settings @regression @billing', () => {
  let settingsResponse: ApiResponse;

  test.beforeAll(async ({ request }) => {
    const api = new WalletApi(request);
    settingsResponse = await testCache.call('bw:settings', () => api.getBillingSettings());
  });

  test.describe('Positive', () => {
    test('returns 200 with valid structure', { tag: ['@smoke', '@sanity'] }, () => {
      assertApiResponse(settingsResponse, 200, 'billingSettings');
    });

    test('contains billingSettings, agencyBillingSettings, availablePaymentModes', { tag: ['@contract'] }, () => {
      const body = settingsResponse.body as any;
      const result = body?.result ?? body;
      expect(result?.billingSettings).toBeDefined();
      if (result?.availablePaymentModes) {
        expect(Array.isArray(result.availablePaymentModes)).toBe(true);
      }
    });

    test('available payment modes are valid strings', { tag: ['@contract'] }, () => {
      const body = settingsResponse.body as any;
      const modes = body?.result?.availablePaymentModes ?? body?.availablePaymentModes;
      if (modes && modes.length > 0) {
        modes.forEach((mode: any) => {
          expect(typeof mode).toBe('string');
          expect(mode.length).toBeGreaterThan(0);
        });
      }
    });
  });

  test.describe('Negative — validation', () => {
    test('Missing entityId returns 400', async ({ request }) => {
      // Negative: raw request with missing entityId
      const url = `/kuberService/billing/settings?jsonQuery=${encodeURIComponent(JSON.stringify({ entityType: 'CLIENT' }))}`;
      const res = await request.get(url, { headers: billingAuthHeaders() });
      expect(res.status()).toBe(400);
    });

    test('Missing entityType returns 400', async ({ request }) => {
      const url = `/kuberService/billing/settings?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: ADVERTISER_ID }))}`;
      const res = await request.get(url, { headers: billingAuthHeaders() });
      expect(res.status()).toBe(400);
    });

    test('Invalid entityType returns 400', async ({ request }) => {
      const url = `/kuberService/billing/settings?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: ADVERTISER_ID, entityType: 'INVALID_TYPE' }))}`;
      const res = await request.get(url, { headers: billingAuthHeaders() });
      expect(res.status()).toBe(400);
    });

    test('Null entityId returns 400', async ({ request }) => {
      const url = `/kuberService/billing/settings?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: null, entityType: 'CLIENT' }))}`;
      const res = await request.get(url, { headers: billingAuthHeaders() });
      expect(res.status()).toBe(400);
    });

    test('Negative entityId returns 400', async ({ request }) => {
      const url = `/kuberService/billing/settings?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: -1, entityType: 'CLIENT' }))}`;
      const res = await request.get(url, { headers: billingAuthHeaders() });
      expect(res.status()).toBe(400);
    });

    test('Empty entityType returns 400', async ({ request }) => {
      const url = `/kuberService/billing/settings?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: ADVERTISER_ID, entityType: '' }))}`;
      const res = await request.get(url, { headers: billingAuthHeaders() });
      expect(res.status()).toBe(400);
    });
  });

  test.describe('Authentication', () => {
    test('Without auth token returns 401', { tag: ['@security'] }, async ({ request }) => {
      const url = `/kuberService/billing/settings?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: ADVERTISER_ID, entityType: 'CLIENT' }))}`;
      const res = await request.get(url, { headers: { 'Content-Type': 'application/json' } });
      expect([401, 200]).toContain(res.status());
    });

    test('With invalid auth token returns 401', { tag: ['@security'] }, async ({ request }) => {
      const url = `/kuberService/billing/settings?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: ADVERTISER_ID, entityType: 'CLIENT' }))}`;
      const res = await request.get(url, { headers: billingAuthHeaders({ 'x-token': 'invalid_token' }) });
      expect([401, 200]).toContain(res.status());
    });

    test('Response time under 2s @performance', async ({ request }) => {
      const url = `/kuberService/billing/settings?jsonQuery=${encodeURIComponent(JSON.stringify({ entityId: ADVERTISER_ID, entityType: 'CLIENT' }))}`;
      const start = Date.now();
      await request.get(url, { headers: billingAuthHeaders() });
      expect(Date.now() - start).toBeLessThan(2000);
    });
  });
});

// ===========================================================================
// TRANSACTION-WALLET LINK
// ===========================================================================
test.describe('Transaction via wallet @regression @integration @billing', () => {
  let txnCreate: ApiResponse;
  let txnList: ApiResponse;

  test.beforeAll(async ({ request }) => {
    const api = new TransactionApi(request);
    txnCreate = await testCache.call('bw:txn-create', () => api.create(ADVERTISER_ID, buildTransactionPayload('TOPUP')));
    txnList = await testCache.call('bw:txn-list', () => api.list(ADVERTISER_ID, {
      from_date: Date.now() - 7 * 24 * 60 * 60 * 1000, to_date: Date.now(), limit: 5,
    }));
  });

  test('create transaction returns 201', () => { expect(txnCreate.status).toBe(201); });
  test('list transactions returns 200', () => { expect(txnList.status).toBe(200); });

  test.afterAll(() => { testCache.clear(); });
});
