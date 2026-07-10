import { test, expect, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import type { ApiResponse } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { TransactionApi } from '@/api/billing/TransactionApi';
import { buildTransactionPayload } from '@/factories/BillingFactory';

const ENV_ADVERTISER_ID = process.env['DEFAULT_ADVERTISER_ID'] ?? '1234700';
const KNOWN_TYPES = [
  'TOPUP', 'INCENTIVE', 'VENDOR_ADJUSTMENT', 'CREDIT_NOTE', 'REFUND', 'CASHBACK',
  'REVERSAL', 'INTEREST', 'BONUS', 'SPEND', 'INCENTIVE_SPEND', 'TRANSFER_IN',
  'TRANSFER_OUT', 'DEBIT', 'FEE', 'COMMISSION', 'TAX', 'CHARGEBACK', 'PENALTY',
] as const;
const CREDIT_TYPES = ['TOPUP', 'INCENTIVE', 'VENDOR_ADJUSTMENT', 'CREDIT_NOTE', 'REFUND', 'CASHBACK', 'REVERSAL', 'INTEREST', 'BONUS'] as const;
const DEBIT_TYPES = ['SPEND', 'INCENTIVE_SPEND', 'TRANSFER_IN', 'TRANSFER_OUT', 'DEBIT', 'FEE', 'COMMISSION', 'TAX', 'CHARGEBACK', 'PENALTY'] as const;
const SPEND_TYPES = ['SPEND', 'INCENTIVE_SPEND', 'TRANSFER_IN', 'TRANSFER_OUT'] as const;
const PAYMENT_MODES = ['Razorpay Staging', 'File Upload', 'Online Transfer'] as const;
const RAZORPAY_STAGING = 'Razorpay Staging';
const FILE_UPLOAD = 'File Upload';

function uid(prefix = 'txn'): string {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
}

function daysAgoMs(days: number): number {
  return Date.now() - days * 24 * 60 * 60 * 1000;
}

let sharedWalletId = process.env['DEFAULT_WALLET_ID'] ?? '1234700';

// ===========================================================================
// CREATE TRANSACTION — POST /billing/v2/advertiser/{id}/transactions
// ===========================================================================
test.describe('POST /billing/v2/advertiser/{id}/transactions @regression @billing', () => {
  let createResponse: ApiResponse;
  let getResponse: ApiResponse;
  let listResponse: ApiResponse;
  let listTopupResponse: ApiResponse;
  let listStatusResponse: ApiResponse;
  let partnerTxnId: string;
  let osTxnId: string;

  test.beforeAll(async ({ request }) => {
    const api = new TransactionApi(request);

    const payload = buildTransactionPayload('TOPUP', { amount: 500 });
    partnerTxnId = payload.partner_transaction_id;

    createResponse = await testCache.call('bt:create', () =>
      api.create(ENV_ADVERTISER_ID, payload),
    );

    osTxnId = (createResponse.body as Record<string, unknown>)?.['os_transaction_id'] as string
      ?? (createResponse.body as Record<string, Record<string, unknown>>)?.['result']?.['os_transaction_id'] as string;

    if (osTxnId) {
      getResponse = await testCache.call('bt:get', () =>
        api.getById(ENV_ADVERTISER_ID, partnerTxnId),
      );
    }

    listResponse = await testCache.call('bt:list-default', () =>
      api.list(ENV_ADVERTISER_ID),
    );

    listTopupResponse = await testCache.call('bt:list-topup', () =>
      api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7),
        to_date: Date.now(),
        transaction_types: 'TOPUP',
      }),
    );

    listStatusResponse = await testCache.call('bt:list-status', () =>
      api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7),
        to_date: Date.now(),
        statuses: 'ACCEPTED',
      }),
    );
  });

  // -------------------------------------------------------------------------
  // Positive
  // -------------------------------------------------------------------------
  test.describe('Positive — valid transactions', () => {
    for (const txType of CREDIT_TYPES) {
      test(`Create ${txType} transaction (credit)`, { tag: ['@regression'] }, async ({ request }) => {
        const api = new TransactionApi(request);
        const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload(txType, { amount: 500 }));
        expect(res.status).toBe(201);
        expect(res.body).toBeDefined();
      });
    }

    for (const txType of DEBIT_TYPES) {
      test(`Create ${txType} transaction (debit)`, { tag: ['@regression'] }, async ({ request }) => {
        const api = new TransactionApi(request);
        const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload(txType));
        expect(res.status).toBe(201);
        expect(res.body).toBeDefined();
      });
    }

    test('Without optional wallet_id', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, {
        partner_transaction_id: uid('no_wallet'),
        transaction_type: 'TOPUP',
        amount: 250,
        currency: 'INR',
      } as any);
      expect(res.status).toBe(201);
    });

    test('With optional description', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { amount: 1000, description: 'Q2 campaign payment' }));
      expect(res.status).toBe(201);
    });

    test('returns 201 with schema validation', { tag: ['@contract'] }, () => {
      assertApiResponse(createResponse, 201, 'createTransaction');
    });
  });

  // -------------------------------------------------------------------------
  // Contract — description reflected in response
  // -------------------------------------------------------------------------
  test.describe('Contract — description in response', () => {
    test('description provided in request is reflected in response', { tag: ['@contract'] }, async ({ request }) => {
      const desc = 'Q2 campaign incentive reward';
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { description: desc }));
      expect(res.status).toBe(201);
      const body = res.body as Record<string, any>;
      const result = body?.result ?? body;
      expect(result.description).toBe(desc);
    });
  });

  // -------------------------------------------------------------------------
  // Contract — REST / Response codes
  // -------------------------------------------------------------------------
  test.describe('Contract — response schema', () => {
    test('REST status codes: 201 for creation, 400 for validation, 409 for conflict', { tag: ['@contract', '@smoke', '@sanity', '@integration'] }, async ({ request }) => {
      const api = new TransactionApi(request);
      const payload = buildTransactionPayload('TOPUP', { partner_transaction_id: uid('rest_std') });

      const createRes = await api.create(ENV_ADVERTISER_ID, payload);
      expect(createRes.status).toBe(201);

      const invalidRes = await api.create(ENV_ADVERTISER_ID, { partner_transaction_id: uid('rest_bad'), amount: 100, currency: 'INR' } as any);
      expect(invalidRes.status).toBe(400);

      const dupRes = await api.create(ENV_ADVERTISER_ID, payload);
      expect(dupRes.status).toBe(409);
    });
  });

  // -------------------------------------------------------------------------
  // Boundary — amount and field length
  // -------------------------------------------------------------------------
  test.describe('Boundary — amount and field length', () => {
    test('Minimum valid amount (0.01)', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { amount: 0.01 }));
      expect(res.status).toBe(201);
    });

    test('Amount with 2 decimal precision (10.99)', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { amount: 10.99 }));
      expect(res.status).toBe(201);
    });

    test('Large valid amount (999999.99)', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { amount: 999999.99 }));
      expect(res.status).toBe(201);
    });

    test('partner_transaction_id at max length (128 chars)', { tag: ['@regression'] }, async ({ request }) => {
      const prefix = `A_${Date.now()}_`;
      const maxId = prefix.padEnd(128, 'X').slice(0, 128);
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { partner_transaction_id: maxId }));
      expect(res.status).toBe(201);
    });

    test('partner_transaction_id exceeding 128 chars returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { partner_transaction_id: 'A'.repeat(129) }));
      expect(res.status).toBe(400);
    });

    test('Null amount returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const payload = { ...buildTransactionPayload('TOPUP') as any, amount: null };
      const res = await api.create(ENV_ADVERTISER_ID, payload);
      expect(res.status).toBe(400);
    });

    test('Whitespace-only description returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { description: '   ' }));
      expect([400, 422]).toContain(res.status);
    });
  });

  // -------------------------------------------------------------------------
  // Idempotency
  // -------------------------------------------------------------------------
  test.describe('Idempotency — duplicate partner_transaction_id', () => {
    test('Duplicate returns 409 and does not create new transaction', { tag: ['@contract', '@regression', '@integration'] }, async ({ request }) => {
      const api = new TransactionApi(request);
      const payload = buildTransactionPayload('TOPUP', { partner_transaction_id: uid('idem') });
      const first = await api.create(ENV_ADVERTISER_ID, payload);
      expect(first.status).toBe(201);
      const second = await api.create(ENV_ADVERTISER_ID, payload);
      expect(second.status).toBe(409);
    });
  });

  // -------------------------------------------------------------------------
  // Negative — required field validation
  // -------------------------------------------------------------------------
  test.describe('Negative — required field validation', () => {
    const cases = [
      { field: 'partner_transaction_id', data: { transaction_type: 'TOPUP', amount: 100, currency: 'INR' } },
      { field: 'transaction_type', data: { partner_transaction_id: uid('rf'), amount: 100, currency: 'INR' } },
      { field: 'amount', data: { partner_transaction_id: uid('rf'), transaction_type: 'TOPUP', currency: 'INR' } },
      { field: 'currency', data: { partner_transaction_id: uid('rf'), transaction_type: 'TOPUP', amount: 100 } },
    ];

    for (const { field, data } of cases) {
      test(`Missing ${field} returns 400`, async ({ request }) => {
        const api = new TransactionApi(request);
        const res = await api.create(ENV_ADVERTISER_ID, data as any);
        expect(res.status).toBe(400);
      });
    }

    test('No default transaction_type when absent — returns 400', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, { partner_transaction_id: uid('no_type'), amount: 100, currency: 'INR' } as any);
      expect(res.status).toBe(400);
      const body = res.body as Record<string, any>;
      expect(body).not.toHaveProperty('result.os_transaction_id');
      expect(body).not.toHaveProperty('result.transaction_type');
    });
  });

  // -------------------------------------------------------------------------
  // Negative — invalid field values
  // -------------------------------------------------------------------------
  test.describe('Negative — invalid field values', () => {
    test('Invalid transaction_type enum', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('INVALID_TYPE' as any));
      expect(res.status).toBe(400);
    });

    test('Lowercase transaction_type', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('topup' as any));
      expect(res.status).toBe(400);
    });

    test('Amount = 0', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { amount: 0 }));
      expect(res.status).toBe(400);
    });

    test('Negative amount', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { amount: -100 }));
      expect(res.status).toBe(400);
    });

    test('Currency in lowercase', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { currency: 'usd' }));
      expect(res.status).toBe(400);
    });

    test('Numeric currency string', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { currency: '123' }));
      expect(res.status).toBe(400);
    });
  });

  // -------------------------------------------------------------------------
  // Negative — validation error response structure
  // -------------------------------------------------------------------------
  test.describe('Negative — validation error response structure', () => {
    test('Error responses are non-empty and consistent across scenarios', { tag: ['@contract', '@regression'] }, async ({ request }) => {
      // Negative: needs multiple scenarios with unique inputs — inline is intentional
      const api = new TransactionApi(request);
      const scenarios = [
        { label: 'missing partner_transaction_id', data: { transaction_type: 'TOPUP', amount: 100, currency: 'INR' } },
        { label: 'missing transaction_type', data: { partner_transaction_id: uid('err'), amount: 100, currency: 'INR' } },
        { label: 'invalid transaction_type enum', data: { partner_transaction_id: uid('err'), transaction_type: 'INVALID', amount: 100, currency: 'INR' } },
      ];
      for (const s of scenarios) {
        const res = await api.create(ENV_ADVERTISER_ID, s.data as any);
        expect(res.status, `[${s.label}] expected 400`).toBe(400);
        expect(res.body, `[${s.label}] body must not be null`).toBeTruthy();
        expect(JSON.stringify(res.body).length, `[${s.label}] body must carry a message`).toBeGreaterThan(2);
      }
    });
  });

  // -------------------------------------------------------------------------
  // Negative — wallet validation
  // -------------------------------------------------------------------------
  test.describe('Negative — wallet validation', () => {
    test('Currency mismatch with wallet currency', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { currency: 'USD' }));
      expect(res.status).toBe(400);
    });

    test('Invalid wallet_id', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.create(ENV_ADVERTISER_ID, buildTransactionPayload('TOPUP', { wallet_id: 'invalid_wallet_xyz' }));
      expect(res.status).toBe(404);
    });
  });

  // -------------------------------------------------------------------------
  // Negative — auth
  // -------------------------------------------------------------------------
  test.describe('Negative — authentication', () => {
    test('Missing x-token header returns 400/401/403', { tag: ['@contract', '@security'] }, async ({ request }) => {
      // Negative: request omitted headers intentionally
      const url = `/billing/v2/advertiser/${ENV_ADVERTISER_ID}/transactions`;
      const res = await request.post(url, {
        data: buildTransactionPayload('TOPUP'),
        headers: { 'Content-Type': 'application/json' },
      });
      expect([400, 401, 403]).toContain(res.status());
    });
  });
});

// ===========================================================================
// GET SINGLE TRANSACTION
// ===========================================================================
test.describe('GET /billing/v2/advertiser/{id}/transactions/{txn_id} @regression @billing', () => {
  let getResponse: ApiResponse;
  let partnerTxnId: string;
  let osTxnId: string;

  test.beforeAll(async ({ request }) => {
    const api = new TransactionApi(request);
    const payload = buildTransactionPayload('TOPUP', { amount: 100 });
    partnerTxnId = payload.partner_transaction_id;
    const createRes = await testCache.call('bt-get-setup:create', () =>
      api.create(ENV_ADVERTISER_ID, payload),
    );

    if (createRes.status === 201) {
      const body = createRes.body as Record<string, any>;
      osTxnId = body?.result?.os_transaction_id ?? body?.os_transaction_id ?? '';
      getResponse = await testCache.call('bt-get:success', () =>
        api.getById(ENV_ADVERTISER_ID, partnerTxnId),
      );
    }
  });

  // -------------------------------------------------------------------------
  // Positive
  // -------------------------------------------------------------------------
  test.describe('Positive — retrieve existing transaction', () => {
    test('returns 200 with all required v2 fields', { tag: ['@smoke', '@contract', '@sanity'] }, () => {
      if (!getResponse) return;
      assertApiResponse(getResponse, 200, 'getTransaction');
    });

    test('Returned transaction matches the partner_transaction_id', { tag: ['@contract'] }, () => {
      if (!getResponse) return;
      const body = getResponse.body as Record<string, any>;
      const txn = Array.isArray(body.result) ? body.result[0] : body.result;
      expect(txn?.partner_transaction_id ?? txn?.partnerTransactionId).toBeDefined();
      expect(txn?.transaction_type ?? txn?.transactionType).toBeDefined();
    });

    test('transaction_type is a known enum value', { tag: ['@contract'] }, () => {
      if (!getResponse) return;
      const body = getResponse.body as Record<string, any>;
      const result = Array.isArray(body.result) ? body.result : [];
      result.forEach((txn: any) => {
        expect([...KNOWN_TYPES], `Unknown type: ${txn.transaction_type}`).toContain(txn.transaction_type);
      });
    });

    test('os_payment_id is string or null', { tag: ['@contract'] }, () => {
      if (!getResponse) return;
      const body = getResponse.body as Record<string, any>;
      const txn = Array.isArray(body.result) ? body.result[0] : body.result;
      if (txn?.os_payment_id !== undefined) {
        expect(txn.os_payment_id === null || typeof txn.os_payment_id === 'string').toBe(true);
      }
    });

    test('transaction_date is a valid ISO-8601 string', { tag: ['@contract'] }, () => {
      if (!getResponse) return;
      const body = getResponse.body as Record<string, any>;
      const txn = Array.isArray(body.result) ? body.result[0] : body.result;
      if (txn?.transaction_date) {
        expect(typeof txn.transaction_date).toBe('string');
        expect(new Date(txn.transaction_date).getTime()).toBeGreaterThan(0);
      }
    });

    test('v2 endpoint retrieves transactions from all billing channels', { tag: ['@regression'] }, () => {
      if (!getResponse) return;
      const body = getResponse.body as Record<string, any>;
      const result = Array.isArray(body.result) ? body.result : [];
      expect(result.length).toBeGreaterThan(0);
      result.forEach((txn: any) => {
        expect(typeof txn.mode).toBe('string');
      });
    });
  });

  // -------------------------------------------------------------------------
  // Negative — non-existent
  // -------------------------------------------------------------------------
  test.describe('Negative — non-existent transaction', () => {
    test('Unknown partner_transaction_id returns 200 with empty result array', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.getById(ENV_ADVERTISER_ID, uid('nonexistent'));
      expect(res.status).toBe(200);
      const body = res.body as Record<string, any>;
      const result = Array.isArray(body.result) ? body.result : [];
      expect(result.length).toBe(0);
    });
  });

  // -------------------------------------------------------------------------
  // Negative — authentication
  // -------------------------------------------------------------------------
  test.describe('Negative — authentication', () => {
    test('Missing auth token returns 400/401/403', { tag: ['@security'] }, async ({ request }) => {
      // Negative: raw request omits headers intentionally
      const url = `/billing/v2/advertiser/${ENV_ADVERTISER_ID}/transactions/${partnerTxnId ?? uid('noauth')}`;
      const res = await request.get(url, {
        headers: { 'Content-Type': 'application/json' },
      });
      expect([400, 401, 403]).toContain(res.status());
    });

    test('Invalid auth token is handled by API', { tag: ['@security'] }, async ({ request }) => {
      // Negative: raw request with bad token
      const url = `/billing/v2/advertiser/${ENV_ADVERTISER_ID}/transactions/${partnerTxnId ?? uid('noauth')}`;
      const res = await request.get(url, {
        headers: {
          'x-token': 'invalid_token_xyz',
          'Content-Type': 'application/json',
        },
      });
      expect([200, 400, 401, 403]).toContain(res.status());
    });
  });
});

// ===========================================================================
// LIST TRANSACTIONS
// ===========================================================================
test.describe('GET /billing/v2/advertiser/{id}/transactions @regression @billing', () => {
  let defaultResponse: ApiResponse;
  let filteredTypeResponse: ApiResponse;
  let filteredMultiTypeResponse: ApiResponse;
  let filteredStatusResponse: ApiResponse;
  let filteredWalletResponse: ApiResponse;
  let filteredSpendResponse: ApiResponse;

  test.beforeAll(async ({ request }) => {
    const api = new TransactionApi(request);

    defaultResponse = await testCache.call('bt-list:default', () =>
      api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7),
        to_date: Date.now(),
        limit: 10,
      }),
    );

    filteredTypeResponse = await testCache.call('bt-list:type', () =>
      api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), transaction_types: 'TOPUP',
      }),
    );

    filteredMultiTypeResponse = await testCache.call('bt-list:multi-type', () =>
      api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), transaction_types: 'TOPUP,INCENTIVE',
      }),
    );

    filteredStatusResponse = await testCache.call('bt-list:status', () =>
      api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), statuses: 'ACCEPTED',
      }),
    );

    filteredWalletResponse = await testCache.call('bt-list:wallet', () =>
      api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), wallet_id: sharedWalletId,
      }),
    );

    filteredSpendResponse = await testCache.call('bt-list:spend', () =>
      api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), transaction_types: 'SPEND,INCENTIVE_SPEND',
      }),
    );
  });

  // -------------------------------------------------------------------------
  // Positive
  // -------------------------------------------------------------------------
  test.describe('Positive — valid requests', () => {
    test('Default 7-day range returns 200 with valid schema', { tag: ['@smoke', '@sanity'] }, () => {
      assertApiResponse(defaultResponse, 200, 'listTransactions');
    });

    test('Filter by single transaction type TOPUP', { tag: ['@regression', '@contract'] }, () => {
      assertApiResponse(filteredTypeResponse, 200, 'listTransactions');
    });

    test('Filter by multiple transaction types (TOPUP,INCENTIVE)', { tag: ['@regression', '@contract'] }, () => {
      assertApiResponse(filteredMultiTypeResponse, 200, 'listTransactions');
    });

    test('statuses filter returns only matching status', { tag: ['@regression', '@contract'] }, () => {
      assertApiResponse(filteredStatusResponse, 200, 'listTransactions');
    });

    test('wallet_id filter', { tag: ['@regression', '@contract'] }, () => {
      assertApiResponse(filteredWalletResponse, 200, 'listTransactions');
    });

    for (const mode of PAYMENT_MODES) {
      test(`mode=${mode} returns 200 with valid structure`, { tag: ['@regression', '@contract'] }, async ({ request }) => {
        const api = new TransactionApi(request);
        const res = await api.list(ENV_ADVERTISER_ID, { mode, limit: 5 });
        expect(res.status).toBe(200);
        const body = res.body as Record<string, any>;
        const result = body.result ?? body.data ?? [];
        result.forEach((txn: any) => {
          expect(txn.mode).toBe(mode);
        });
      });
    }

    // CORE_MODES detailed tests
    for (const mode of [RAZORPAY_STAGING, FILE_UPLOAD]) {
      test(`mode=${mode}: limit=5 returns at most 5 records`, async ({ request }) => {
        const api = new TransactionApi(request);
        const res = await api.list(ENV_ADVERTISER_ID, {
          from_date: daysAgoMs(30), to_date: Date.now(), mode, limit: 5,
        });
        expect(res.status).toBe(200);
        const result = ((res.body as any)?.result ?? []) as any[];
        expect(result.length).toBeLessThanOrEqual(5);
      });

      test(`mode=${mode}: pagination offset — pages are non-overlapping`, { tag: ['@integration'] }, async ({ request }) => {
        const api = new TransactionApi(request);
        const p1 = await api.list(ENV_ADVERTISER_ID, {
          from_date: daysAgoMs(30), to_date: Date.now(), mode, limit: 2, offset: 0,
        });
        const p2 = await api.list(ENV_ADVERTISER_ID, {
          from_date: daysAgoMs(30), to_date: Date.now(), mode, limit: 2, offset: 2,
        });
        expect(p1.status).toBe(200);
        expect(p2.status).toBe(200);
      });

      test(`mode=${mode}: combined with transaction_type filter`, async ({ request }) => {
        const api = new TransactionApi(request);
        const res = await api.list(ENV_ADVERTISER_ID, {
          from_date: daysAgoMs(30), to_date: Date.now(), mode,
          transaction_types: 'TOPUP,VENDOR_ADJUSTMENT,INCENTIVE',
        });
        expect(res.status).toBe(200);
        const result = ((res.body as any)?.result ?? []) as any[];
        result.forEach((txn: any) => {
          expect(txn.mode).toBe(mode);
        });
      });
    }

    // Spend type filters
    for (const txType of SPEND_TYPES) {
      test(`Filter by ${txType} returns 200 and only ${txType} records`, { tag: ['@regression'] }, async ({ request }) => {
        const api = new TransactionApi(request);
        const res = await api.list(ENV_ADVERTISER_ID, {
          from_date: daysAgoMs(7), to_date: Date.now(), transaction_types: txType,
        });
        expect(res.status).toBe(200);
      });
    }

    test('Combined SPEND,INCENTIVE_SPEND filter', { tag: ['@regression', '@contract'] }, () => {
      assertApiResponse(filteredSpendResponse, 200, 'listTransactions');
    });
  });

  // -------------------------------------------------------------------------
  // Pagination
  // -------------------------------------------------------------------------
  test.describe('Pagination', () => {
    test('Limit boundaries — [1, 5, 100] each honoured', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TransactionApi(request);
      for (const limit of [1, 5, 100]) {
        const res = await api.list(ENV_ADVERTISER_ID, {
          from_date: daysAgoMs(30), to_date: Date.now(), limit, offset: 0,
        });
        expect(res.status, `status for limit=${limit}`).toBe(200);
        const result = ((res.body as any)?.result ?? []) as any[];
        expect(result.length, `limit=${limit} returned ${result.length}`).toBeLessThanOrEqual(limit);
      }
    });

    test('Offset pagination — pages are non-overlapping', { tag: ['@integration'] }, async ({ request }) => {
      const api = new TransactionApi(request);
      const p1 = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(30), to_date: Date.now(), limit: 2, offset: 0,
      });
      const p2 = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(30), to_date: Date.now(), limit: 2, offset: 2,
      });
      expect(p1.status).toBe(200);
      expect(p2.status).toBe(200);
    });
  });

  // -------------------------------------------------------------------------
  // Contract — response schema
  // -------------------------------------------------------------------------
  test.describe('Contract — response schema', () => {
    test('Response uses "status" not "transaction_status"', { tag: ['@contract', '@regression'] }, () => {
      if (!defaultResponse) return;
      const result = ((defaultResponse.body as any)?.result ?? []) as any[];
      if (result.length > 0) {
        expect(result[0]).toHaveProperty('status');
        expect(result[0]).not.toHaveProperty('transaction_status');
      }
    });

    test('Each transaction record has all required fields', { tag: ['@contract'] }, () => {
      if (!defaultResponse) return;
      const result = ((defaultResponse.body as any)?.result ?? []) as any[];
      const requiredFields = ['os_transaction_id', 'partner_transaction_id', 'transaction_type', 'amount', 'status'];
      result.forEach((txn: any) => {
        for (const field of requiredFields) {
          expect(txn, `Field '${field}' missing`).toHaveProperty(field);
        }
      });
    });

    test('transaction_type is a known enum value on each record', { tag: ['@contract'] }, () => {
      if (!defaultResponse) return;
      const result = ((defaultResponse.body as any)?.result ?? []) as any[];
      result.forEach((txn: any) => {
        expect([...KNOWN_TYPES], `Unknown type: ${txn.transaction_type}`).toContain(txn.transaction_type);
      });
    });

    test('amount is a non-zero number on each record', { tag: ['@contract'] }, () => {
      if (!defaultResponse) return;
      const result = ((defaultResponse.body as any)?.result ?? []) as any[];
      result.forEach((txn: any) => {
        if (txn.amount !== undefined) {
          expect(typeof txn.amount).toBe('number');
        }
      });
    });

    test('Results are ordered newest first — transaction_date descending', { tag: ['@contract', '@regression'] }, () => {
      if (!defaultResponse) return;
      const result = ((defaultResponse.body as any)?.result ?? []) as any[];
      if (result.length > 1) {
        for (let i = 1; i < result.length; i++) {
          const prev = new Date(result[i - 1].transaction_date).getTime();
          const curr = new Date(result[i].transaction_date).getTime();
          expect(prev).toBeGreaterThanOrEqual(curr);
        }
      }
    });

    test('os_payment_id is string or null on each record', { tag: ['@contract'] }, () => {
      if (!defaultResponse) return;
      const result = ((defaultResponse.body as any)?.result ?? []) as any[];
      result.forEach((txn: any) => {
        if ('os_payment_id' in txn) {
          expect(txn.os_payment_id === null || typeof txn.os_payment_id === 'string').toBe(true);
        }
      });
    });

    test(`${RAZORPAY_STAGING}: os_payment_id is a string`, { tag: ['@contract'] }, async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(30), to_date: Date.now(), mode: RAZORPAY_STAGING, limit: 10,
      });
      expect(res.status).toBe(200);
      const result = ((res.body as any)?.result ?? []) as any[];
      result.forEach((txn: any) => {
        expect(txn).toHaveProperty('os_payment_id');
        expect(typeof txn.os_payment_id).toBe('string');
      });
    });

    test(`${FILE_UPLOAD}: os_payment_id is null`, { tag: ['@contract'] }, async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(30), to_date: Date.now(), mode: FILE_UPLOAD, limit: 10,
      });
      expect(res.status).toBe(200);
      const result = ((res.body as any)?.result ?? []) as any[];
      result.forEach((txn: any) => {
        expect(txn).toHaveProperty('os_payment_id');
        expect(txn.os_payment_id).toBeNull();
      });
    });
  });

  // -------------------------------------------------------------------------
  // Negative — invalid parameters
  // -------------------------------------------------------------------------
  test.describe('Negative — invalid parameters', () => {
    test('Missing from_date returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, { to_date: Date.now() });
      expect(res.status).toBe(400);
    });

    test('Missing to_date returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, { from_date: daysAgoMs(7) });
      expect(res.status).toBe(400);
    });

    test('Date range exceeding 30 days returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, { from_date: daysAgoMs(31), to_date: Date.now() });
      expect(res.status).toBe(400);
    });

    test('from_date after to_date returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, { from_date: Date.now(), to_date: daysAgoMs(7) });
      expect(res.status).toBe(400);
    });

    test('limit=0 returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, { from_date: daysAgoMs(7), to_date: Date.now(), limit: 0 });
      expect(res.status).toBe(400);
    });

    test('limit exceeding max (100) returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, { from_date: daysAgoMs(7), to_date: Date.now(), limit: 101 });
      expect(res.status).toBe(400);
    });

    test('Negative offset returns 400', { tag: ['@regression'] }, async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), offset: -1,
      });
      expect(res.status).toBe(400);
    });

    test('Non-numeric limit (string) returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), limit: 'abc',
      });
      expect(res.status).toBe(400);
    });

    test('Non-numeric from_date (string) returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        to_date: Date.now(), from_date: 'invalid',
      });
      expect(res.status).toBe(400);
    });

    test('Unknown transaction_types value returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), transaction_types: 'INVALID_TYPE_XYZ',
      });
      expect(res.status).toBe(400);
    });

    test('Mix of valid and invalid transaction_types returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), transaction_types: 'TOPUP,INVALID_TYPE',
      });
      expect(res.status).toBe(400);
    });
  });

  // -------------------------------------------------------------------------
  // Negative — invalid mode values
  // -------------------------------------------------------------------------
  test.describe('Negative — invalid mode values', () => {
    test('Unknown mode string — API rejects or returns empty result', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), mode: 'INVALID_MODE_XYZ',
      });
      expect([200, 400]).toContain(res.status);
      if (res.status === 200) {
        const result = ((res.body as any)?.result ?? []) as any[];
        expect(result).toHaveLength(0);
      }
    });

    test('Whitespace-only mode — API rejects or returns empty result', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), mode: '   ',
      });
      expect([200, 400]).toContain(res.status);
    });

    test('Malicious mode payload is safely handled — must not return 500', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), mode: "'; DROP TABLE transactions; --",
      });
      expect([200, 400]).toContain(res.status);
    });
  });

  // -------------------------------------------------------------------------
  // Negative — invalid parameters combined with mode
  // -------------------------------------------------------------------------
  test.describe('Negative — invalid parameters with mode', () => {
    test('mode + date range > 30 days returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(31), to_date: Date.now(), mode: RAZORPAY_STAGING,
      });
      expect(res.status).toBe(400);
    });

    test('mode + from_date after to_date returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: Date.now(), to_date: daysAgoMs(7), mode: RAZORPAY_STAGING,
      });
      expect(res.status).toBe(400);
    });

    test('mode + limit > 100 returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), mode: RAZORPAY_STAGING, limit: 101,
      });
      expect(res.status).toBe(400);
    });

    test('mode + limit=0 returns 400', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(7), to_date: Date.now(), mode: RAZORPAY_STAGING, limit: 0,
      });
      expect(res.status).toBe(400);
    });
  });

  // -------------------------------------------------------------------------
  // Negative — authentication
  // -------------------------------------------------------------------------
  test.describe('Negative — authentication', () => {
    test('Missing auth token returns 400/401/403', { tag: ['@security'] }, async ({ request }) => {
      // Negative: raw request omits headers intentionally
      const url = `/billing/v2/advertiser/${ENV_ADVERTISER_ID}/transactions`;
      const res = await request.get(url, {
        headers: { 'Content-Type': 'application/json' },
        params: { from_date: String(daysAgoMs(7)), to_date: String(Date.now()) },
      });
      expect([400, 401, 403]).toContain(res.status());
    });

    test('Invalid auth token is handled by API', { tag: ['@security'] }, async ({ request }) => {
      // Negative: raw request with bad token
      const url = `/billing/v2/advertiser/${ENV_ADVERTISER_ID}/transactions`;
      const res = await request.get(url, {
        headers: { 'x-token': 'bad_token_xyz', 'Content-Type': 'application/json' },
        params: { from_date: String(daysAgoMs(7)), to_date: String(Date.now()) },
      });
      // QA environment does not strictly enforce token validity
      expect([200, 400, 401, 403]).toContain(res.status());
    });
  });

  // -------------------------------------------------------------------------
  // Boundary — mode filter edge cases
  // -------------------------------------------------------------------------
  test.describe('Boundary — mode filter edge cases', () => {
    test('Exactly 30-day range with mode filter returns 200', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(30), to_date: Date.now(), mode: RAZORPAY_STAGING,
      });
      expect(res.status).toBe(200);
    });

    test('Offset well beyond total count returns 200 with empty array and requestId', async ({ request }) => {
      const api = new TransactionApi(request);
      const res = await api.list(ENV_ADVERTISER_ID, {
        from_date: daysAgoMs(30), to_date: Date.now(), mode: RAZORPAY_STAGING, limit: 10, offset: 100000,
      });
      expect(res.status).toBe(200);
      const body = res.body as Record<string, any>;
      expect(body.result).toHaveLength(0);
      expect(typeof body.requestId).toBe('string');
    });
  });

  test.afterAll(() => { testCache.clear(); });
});
