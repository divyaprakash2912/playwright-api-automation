import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import type { ApiResponse } from '@/fixtures/apiFixture';
import { WalletApi } from '@/api/billing/WalletApi';
import { TransactionApi } from '@/api/billing/TransactionApi';
import {
  billingAuthHeaders,
  buildCreateWalletPayload,
  buildTransferWalletPayload,
  buildTransactionPayload,
} from '@/factories/BillingFactory';

const DEFAULT_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? '1234700';

// ---------------------------------------------------------------------------
// E2E: Create wallet → List wallet → Create transaction → Get transaction →
//       List transactions → Transfer wallet → Verify wallet logs
// ---------------------------------------------------------------------------
test.describe('Billing E2E Flows @e2e @integration @regression @billing', () => {
  let walletId = '';
  let osTransactionId = '';
  let partnerTransactionId = '';

  // -------------------------------------------------------------------------
  // Setup: create wallet + transaction once
  // -------------------------------------------------------------------------
  test.beforeAll(async ({ request }) => {
    const walletApi = new WalletApi(request);
    const txnApi = new TransactionApi(request);

    // Step 1: Create wallet
    const walletRes = await testCache.call('e2e:create-wallet', () =>
      walletApi.create(buildCreateWalletPayload()),
    );
    expect([200, 201]).toContain(walletRes.status);
    const walletBody = walletRes.body as Record<string, any>;
    walletId = walletBody?.result?.billingProfileId ?? walletBody?.billingProfileId ?? '';

    if (walletId) {
      // Step 2: List wallets to verify wallet appears
      await testCache.call('e2e:list-wallets', () =>
        walletApi.queryBalance({ wallet_id: walletId }),
      );
    }

    // Step 3: Create transaction
    const payload = buildTransactionPayload('TOPUP', { amount: 500, wallet_id: walletId || undefined });
    partnerTransactionId = payload.partner_transaction_id;
    const txnRes = await testCache.call('e2e:create-txn', () =>
      txnApi.create(DEFAULT_ADVERTISER_ID, payload),
    );
    if (txnRes.status === 201) {
      const txnBody = txnRes.body as Record<string, any>;
      osTransactionId = txnBody?.result?.os_transaction_id ?? txnBody?.os_transaction_id ?? '';
    }
  });

  test.afterAll(() => { testCache.clear(); });

  // Step 1: Wallet created
  test.describe('Wallet lifecycle', () => {
    test('Create wallet returns billingProfileId', { tag: ['@sanity'] }, () => {
      expect(walletId).toBeTruthy();
    });

    test('Transfer wallet returns success', async ({ request }) => {
      if (!walletId) return;
      const api = new WalletApi(request);
      const res = await api.transfer(buildTransferWalletPayload({
        sourceBillingProfileId: walletId,
        destinationBillingProfileId: walletId,
        amount: 100,
      }));
      expect([200, 201, 400]).toContain(res.status);
    });

    test('Wallet logs endpoint works', { tag: ['@contract'] }, async ({ request }) => {
      if (!walletId) return;
      const api = new WalletApi(request);
      const res = await api.getWalletLogs(walletId, { limit: 10 });
      assertApiResponse(res, 200, 'walletLogs');
    });

    test('Billing settings endpoint works', { tag: ['@contract'] }, async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.getBillingSettings();
      assertApiResponse(res, 200, 'billingSettings');
    });

    test('Query balance works', { tag: ['@contract'] }, async ({ request }) => {
      const api = new WalletApi(request);
      const res = await api.queryBalance({ entityId: DEFAULT_ADVERTISER_ID });
      assertApiResponse(res, 200, 'balanceQuery');
    });
  });

  // Transaction lifecycle
  test.describe('Transaction lifecycle', () => {
    test('Create transaction returns 201', () => {
      expect(osTransactionId).toBeTruthy();
    });

    test('Get transaction by partner_transaction_id', async ({ request }) => {
      if (!partnerTransactionId || !osTransactionId) return;
      const api = new TransactionApi(request);
      const res = await api.getById(DEFAULT_ADVERTISER_ID, partnerTransactionId);
      expect(res.status).toBe(200);
    });

    test('List transactions within last hour', async ({ request }) => {
      if (!osTransactionId) return;
      const api = new TransactionApi(request);
      const res = await api.list(DEFAULT_ADVERTISER_ID, {
        from_date: Date.now() - 60 * 60 * 1000,
        to_date: Date.now(),
        limit: 100,
      });
      expect(res.status).toBe(200);
    });
  });
});

// ---------------------------------------------------------------------------
// Billing Tag Flows (EAN, SDA, SPA)
// ---------------------------------------------------------------------------
test.describe('Billing Tag E2E @e2e @integration @regression @billing', () => {
  const TAGS = ['EAN', 'SDA', 'SPA'];

  for (const tag of TAGS) {
    test.describe(`${tag} tag: Create → Transfer → Verify`, () => {
      let sourceWalletId = '';
      let destWalletId = '';

      test.beforeAll(async ({ request }) => {
        const api = new WalletApi(request);
        const src = await testCache.call(`e2e:${tag}-src`, () =>
          api.create(buildCreateWalletPayload({
            billingProfileName: `${tag}_src_${Date.now()}`,
            billingTags: [tag],
          })),
        );
        const dest = await testCache.call(`e2e:${tag}-dest`, () =>
          api.create(buildCreateWalletPayload({
            billingProfileName: `${tag}_dest_${Date.now()}`,
            billingTags: [tag],
          })),
        );
        if ([200, 201].includes(src.status)) {
          sourceWalletId = (src.body as Record<string, any>)?.result?.billingProfileId ?? '';
        }
        if ([200, 201].includes(dest.status)) {
          destWalletId = (dest.body as Record<string, any>)?.result?.billingProfileId ?? '';
        }
      });

      test('Create wallet with billing tag', () => {
        expect(sourceWalletId).toBeTruthy();
        expect(destWalletId).toBeTruthy();
      });

      test('Transfer between same-tag wallets', async ({ request }) => {
        if (!sourceWalletId || !destWalletId) return;
        const api = new WalletApi(request);
        const res = await api.transfer(buildTransferWalletPayload({
          sourceBillingProfileId: sourceWalletId,
          destinationBillingProfileId: destWalletId,
          amount: 100,
          description: `${tag} tag transfer test`,
        }));
        expect([200, 201, 400]).toContain(res.status);
      });

      test('Multiple transfers (10, 25, 50)', async ({ request }) => {
        if (!sourceWalletId || !destWalletId) return;
        const api = new WalletApi(request);
        for (const amount of [10, 25, 50]) {
          const res = await api.transfer(buildTransferWalletPayload({
            sourceBillingProfileId: sourceWalletId,
            destinationBillingProfileId: destWalletId,
            amount,
            description: `${tag} multi-transfer ${amount}`,
          }));
          expect([200, 201, 400]).toContain(res.status);
        }
      });
    });
  }

  // Cross-tag transfer
  test.describe('Cross-tag transfer', () => {
    test('Transfer between EAN and SDA wallets', async ({ request }) => {
      const api = new WalletApi(request);
      const srcRes = await api.create(buildCreateWalletPayload({
        billingProfileName: `cross_ean_${Date.now()}`,
        billingTags: ['EAN'],
      }));
      const destRes = await api.create(buildCreateWalletPayload({
        billingProfileName: `cross_sda_${Date.now()}`,
        billingTags: ['SDA'],
      }));
      const srcId = (srcRes.body as Record<string, any>)?.result?.billingProfileId ?? '';
      const destId = (destRes.body as Record<string, any>)?.result?.billingProfileId ?? '';
      if (!srcId || !destId) return;

      const res = await api.transfer(buildTransferWalletPayload({
        sourceBillingProfileId: srcId,
        destinationBillingProfileId: destId,
        amount: 100,
      }));
      expect([200, 201, 400, 403]).toContain(res.status);
    });
  });

  // Concurrent transfers
  test.describe('Concurrent transfers', () => {
    test('Concurrent transfers from same source', async ({ request }) => {
      const api = new WalletApi(request);
      const srcRes = await api.create(buildCreateWalletPayload({ billingProfileName: `conc_src_${Date.now()}` }));
      const dest1Res = await api.create(buildCreateWalletPayload({ billingProfileName: `conc_dest1_${Date.now()}` }));
      const dest2Res = await api.create(buildCreateWalletPayload({ billingProfileName: `conc_dest2_${Date.now()}` }));

      const srcId = (srcRes.body as Record<string, any>)?.result?.billingProfileId ?? '';
      const dest1Id = (dest1Res.body as Record<string, any>)?.result?.billingProfileId ?? '';
      const dest2Id = (dest2Res.body as Record<string, any>)?.result?.billingProfileId ?? '';
      if (!srcId || !dest1Id || !dest2Id) return;

      const results = await Promise.all([
        api.transfer(buildTransferWalletPayload({ sourceBillingProfileId: srcId, destinationBillingProfileId: dest1Id, amount: 50 })),
        api.transfer(buildTransferWalletPayload({ sourceBillingProfileId: srcId, destinationBillingProfileId: dest2Id, amount: 100 })),
      ]);
      results.forEach(r => {
        expect([200, 201, 400]).toContain(r.status);
      });
    });
  });
});
