# Playwright API Framework — Claude Rules

## Framework Overview

Playwright + TypeScript API automation framework covering these domains:
- **internal/** — audit, billing (wallets, transactions), brand-ads-ui, comments-service, creative-upload, engage-service, kam-service, onboarding, retailer-admin, ticket-management, asset-library
- **external/marketing-v1** — V1 campaigns, creatives, targeting
- **external/marketing-v2** — V2 campaigns, ad groups, creatives, targeting
- **external/audience** — segments, user tags
- **external/forecasting** — campaign forecasts, inventory forecasts, async forecasts
- **external/events** — event tracking (impression, click, purchase, etc.)
- **external/catalog** — product catalog sync
- **external/ad-server** — tagged product ads, category page, search page
- **external/reports** — async reports, sync reports, job status
- **mobile/trackm** — TrackM event tracking (all events, CAPI, batch, appsflyer, c2o, optout, audience tsegment) via `TrackmApi` at `https://t.o-s.io`
- **mobile/display-ads** — BSDA (Brand Sponsored Display Ads) campaign, adgroup, creative, targeting CRUD via `DisplayAdsApi` at `https://demo-ba.o-s.io/v2/bsda`

Stack: Playwright, TypeScript, Allure, pnpm, JSON Schema validation via `ajv`.

---

## Architecture Rules (Mandatory for every new spec file)

1. **ALWAYS** import `test`, `assertApiResponse`, `testCache` from `@/fixtures/apiFixture` — **never** from `@playwright/test` directly.
2. **ALWAYS** place ALL API calls in `test.beforeAll` using `testCache.call(cacheKey, fn)` — never in `test()` bodies for happy-path tests.
3. **ALWAYS** call `assertApiResponse(response, expectedStatus, schemaId)` for every happy-path test.
4. **NEVER** call `response.status()` or `response.json()` in tests — use `response.body` and `response.status` from the `ApiResponse` shape.
5. **ALWAYS** add test tags: one of `@smoke` `@regression` `@sanity` `@integration` `@contract` `@security`, plus a domain tag `@marketing` `@audience` `@billing` etc.
6. **Negative tests** (validation errors, auth tests) MAY make fresh API calls inside `test()` if they need unique inputs — add a comment explaining why (e.g. `// inline: needs unique invalid payload`).
7. **ALWAYS** clean up created resources in `test.afterAll`. If the API has no delete endpoint, call `testCache.clear()` at minimum.

---

## Standard Spec Template

```typescript
import { test, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { MarketingApi } from '@/api/marketing/MarketingApi';
import { MarketingFactory } from '@/factories/MarketingFactory';
import type { ApiResponse } from '@/fixtures/apiFixture';

test.describe('POST /marketing/v2/advertiser/{id}/campaigns @smoke @marketing', () => {
  let createResponse: ApiResponse;
  let listResponse: ApiResponse;

  test.beforeAll(async ({ request }) => {
    const api = new MarketingApi(request);
    const payload = MarketingFactory.createCampaign({ name: 'Test Campaign' });

    createResponse = await testCache.call('create-campaign', () =>
      api.createCampaign(payload)
    );

    listResponse = await testCache.call('list-campaigns', () =>
      api.listCampaigns()
    );
  });

  test.afterAll(async ({ request }) => {
    const api = new MarketingApi(request);
    if (createResponse?.body?.id) {
      await api.deleteCampaign(createResponse.body.id);
    }
    testCache.clear();
  });

  test.describe('Create Campaign', () => {
    test('returns 201 and matches schema', () => {
      assertApiResponse(createResponse, 201, 'marketingCampaign');
    });

    test('response body contains expected fields', () => {
      const body = createResponse.body as Record<string, unknown>;
      expect(body.name).toBe('Test Campaign');
      expect(body.status).toBeDefined();
    });
  });

  test.describe('List Campaigns', () => {
    test('returns 200 and matches schema', () => {
      assertApiResponse(listResponse, 200, 'marketingCampaign');
    });
  });

  test.describe('Negative - Create Campaign', () => {
    test('returns 400 when name is missing @regression @marketing', async ({ request }) => {
      // inline: needs unique invalid payload
      const api = new MarketingApi(request);
      const response = await api.createCampaign({});
      assertApiResponse(response, 400);
    });
  });
});
```

---

## Layer Reference

| Layer | Path | Purpose |
|---|---|---|
| API client methods | `src/api/{domain}/XxxApi.ts` | Wraps HTTP calls, returns `ApiResponse` |
| Auth headers + payload builders | `src/factories/XxxFactory.ts` | Builds request payloads and auth headers |
| JSON schemas | `src/data/schemas/{domain}/xxx.schema.json` | Response shape contracts |
| Schema registry | `src/data/schemas/registry.ts` | Side-effect import that registers all schemas |
| Models / interfaces | `src/models/Xxx.ts` | TypeScript types for domain entities |
| Assertion helper | `src/fixtures/apiFixture.ts → assertApiResponse` | Status + schema assertion in one call |
| Endpoint URL constants | `src/constants/endpoints.ts` | All URL templates with `{param}` placeholders |
| Auth / common headers | `src/constants/headers.ts` | Token injection helpers |

---

## Adding a New Endpoint (existing service/domain)

1. Add the endpoint URL template to `src/constants/endpoints.ts`.
2. Create (or append) an `ApiClient` method in `src/api/{domain}/XxxApi.ts` that calls `this.client.request(...)` and returns `ApiResponse`.
3. Add a payload builder static method to `src/factories/XxxFactory.ts`.
4. Create a JSON schema at `src/data/schemas/{domain}/{operationName}.schema.json`.
5. Register the schema in `src/data/schemas/registry.ts` — import the JSON and call `schemaValidator.addSchema('schemaId', schema)`.
6. Run `/new-endpoint` skill to scaffold the spec file automatically.

---

## Bootstrapping a Brand-New Service (domain doesn't exist yet)

Use this when the incoming API belongs to a service that has **no existing folder** under `src/api/`, `src/factories/`, or `src/models/` (e.g. a new microservice the platform team just stood up). The `/new-endpoint` skill runs all of these steps automatically when you tell it "new service" — this section documents what it does so you can verify or do it by hand.

1. **Classify scope** — decide `internal/` vs `external/{domain}` based on whether the API is consumed by internal admin/ops tooling or by external partner-facing products. This determines the test folder: `src/tests/Internal/{service}/` or `src/tests/External/{domain}/`.

2. **Add the auth token env var** — append to `.env.example` (placeholder value only, never a real token):
   ```
   # {Service Name}
   {SERVICE}_TOKEN=your_{service}_token_here
   ```

3. **Add a headers factory function** to `src/constants/headers.ts`, following the existing `createXxxHeaders` pattern:
   ```typescript
   export function create{Service}Headers(token?: string): Record<string, string> {
     return {
       ...COMMON_HEADERS,
       'x-token': token ?? process.env['{SERVICE}_TOKEN'] ?? '',
     };
   }
   ```
   Add any service-specific headers (`x-retailer-id`, `x-ubid`, etc.) only if the API requires them — check the API contract/Postman collection first, don't guess.

4. **Add an endpoint constants block** to `src/constants/endpoints.ts`:
   ```typescript
   // ---------------------------------------------------------------------------
   // {Service Name} Endpoints
   // ---------------------------------------------------------------------------
   export const {SERVICE}_ENDPOINTS = {
     {OPERATION}: '/{service}/v1/{resource}',
   } as const;
   ```

5. **Create the domain folders**:
   - `src/api/{domain}/{Domain}Api.ts` — extends `ApiClient`, constructed with `Config.baseUrl` and the new headers function.
   - `src/models/{Domain}.ts` — TypeScript interfaces for request payloads and response shapes.
   - `src/factories/{Domain}Factory.ts` — static payload builder methods, following existing factories (see `BillingFactory.ts` for the pattern of co-locating auth-header helpers + `Uid()`/unique-value helpers alongside payload builders).
   - `src/data/schemas/{domain}/` — JSON schemas for each response shape, registered in `src/data/schemas/registry.ts`.

6. **Add the domain to CLAUDE.md's Framework Overview list** at the top of this file so future contributors (and Claude) know it exists.

7. **Continue with the standard "Adding a New Endpoint" steps above** for the actual endpoint(s), then run `/new-endpoint` to scaffold the spec file.

All framework rules (test tagging, `beforeAll` + `testCache`, `assertApiResponse`, cleanup in `afterAll`, no raw `response.status()`/`response.json()`) apply identically to new services — there is no exception for "new" domains.

---

## New Endpoint / New Service Request Template

Copy `templates/new-endpoint-request.md`, fill in the placeholders, and hand it to Claude (or run `/new-endpoint` and paste the answers when prompted). Claude will scaffold every layer listed above automatically and follow all rules in this file by default — no need to re-explain the framework conventions each time.

---

## CI Workflow

Located at `.github/workflows/ci.yml`. Runs on push/PR to main:
- `quality`: `tsc --noEmit` + `eslint`
- `test-smoke`: runs `@smoke`-tagged tests against QA (requires secrets)

Run locally: `ENV=qa npx playwright test --grep @smoke`

### Tag precision — current stats

Category tags (`@smoke`, `@regression`, `@contract`, `@security`, `@sanity`, `@integration`) are tagged per-test via Playwright's structured `{ tag: [...] }` API, not cascaded from `test.describe(...)` titles. A describe-level tag makes Playwright's `--grep` match every test nested under it (full describe+test title path), so cascading category tags at the describe level silently inflates that tag to "every test in this block" regardless of whether each one is actually smoke/contract-worthy. Only the domain tag (e.g. `@billing`, `@audience`) and the broad `@regression` tag are safe to cascade at the describe level — everything else is applied per-test.

Measured across the full suite (2907 tests, 101 files):

| Filter | Tests matched | % of suite |
|---|---|---|
| `@smoke` | 163 | 6% |
| `@sanity` | 112 | 4% |
| `@contract` | 781 | 27% |
| `@security` | 232 | 8% |
| `@integration` | 116 | 4% |
| `@regression` | 2654 | 91% |

Definitions, applied consistently across every domain:
- **`@smoke`** — exactly one true happy-path test per endpoint ("does this basically work"), not every positive-case test.
- **`@sanity`** — a curated, cross-service checklist of business-critical flows, for post-deployment checks.
- **`@contract`** — broad; every schema/shape-validation test (`assertApiResponse(..., schemaId)` or equivalent field-shape assertions).
- **`@security`** — auth/negative-auth tests (missing/invalid tokens, tenant isolation, injection handling).
- **`@regression`** — broad; most positive and negative cases, safe to cascade at the describe level.

When writing new specs, follow this same split: tag the individual test for `@smoke`/`@sanity`/`@contract`/`@security`, and reserve describe-level tags for the domain tag and `@regression`, to avoid regressing this precision.

Use `npm run test -- --grep <tag>` (or `npm run test:tag <tag> -- <playwright-args>`) to run any tag ad hoc; the predefined `test:smoke`/`test:regression`/`test:contract`/etc. scripts are shortcuts for the same thing.

---

## Banned Patterns

```typescript
// BAD — import test from @playwright/test
import { test } from '@playwright/test';
// GOOD
import { test } from '@/fixtures/apiFixture';

// BAD — calling response methods in test body
test('check status', async () => {
  const res = await api.getCampaign();
  expect(res.status()).toBe(200);   // response.status() is a Playwright method
  const body = await res.json();    // response.json() is a Playwright method
});
// GOOD
test('check status', () => {
  expect(createResponse.status).toBe(200);  // ApiResponse.status (number)
  expect(createResponse.body).toBeDefined();
});

// BAD — API call inside test() for positive case
test('creates campaign', async ({ request }) => {
  const api = new MarketingApi(request);
  const res = await api.createCampaign(payload);  // should be in beforeAll
  assertApiResponse(res, 201, 'marketingCampaign');
});

// BAD — hardcoded tokens or base URLs
const token = 'Bearer abc123';
const url = 'https://api.staging.example.com';
// GOOD — use env vars
import { HEADERS } from '@/constants/headers';
import { BASE_URL } from '@/constants/endpoints';
```
