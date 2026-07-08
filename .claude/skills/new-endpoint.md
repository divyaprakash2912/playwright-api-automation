---
description: Scaffold a complete spec file for a new API endpoint following framework standards
---

When the user invokes /new-endpoint, first check if they've supplied a filled `templates/new-endpoint-request.md` (or pasted equivalent answers). If not, gather the following inputs interactively (ask all at once):

0. **Is this a brand-new service?** (no existing folder under `src/api/`, `src/factories/`, `src/models/`) — `yes` / `no`
   - If **yes**, also ask: scope (`internal`/`external`), auth header style (`x-token`/`Bearer`/custom), env var name for the token, and any extra required headers. Run **Step 0 — New Service Bootstrap** below before proceeding.
1. **Domain** — one of the existing domains listed in CLAUDE.md's Framework Overview, or the new domain name from step 0
2. **HTTP Method** — `GET` / `POST` / `PUT` / `PATCH` / `DELETE`
3. **Endpoint path** — e.g. `/marketing/v2/advertiser/{advertiser_id}/campaigns`
4. **Response schema ID** — existing ID from `src/data/schemas/registry.ts`, or type `new` to generate one
5. **Test types to include** — `smoke` / `regression` / `contract` / `security` / `all`
6. **Cleanup** — does a DELETE/revert endpoint exist for the created resource?

---

## Step 0 — New Service Bootstrap (only if domain doesn't exist yet)

Before generating the endpoint itself, scaffold the service skeleton:

**a) Env var** — append to `.env.example`:
```
# {Service Name}
{SERVICE}_TOKEN=your_{service}_token_here
```

**b) Headers factory** — append to `src/constants/headers.ts`:
```typescript
export function create{Service}Headers(token?: string): Record<string, string> {
  return {
    ...COMMON_HEADERS,
    'x-token': token ?? process.env['{SERVICE}_TOKEN'] ?? '',
    // add extra headers here only if the API contract requires them
  };
}
```

**c) Endpoint constants block** — append to `src/constants/endpoints.ts`:
```typescript
// ---------------------------------------------------------------------------
// {Service Name} Endpoints
// ---------------------------------------------------------------------------
export const {SERVICE}_ENDPOINTS = {} as const;
```

**d) Domain folders** — create:
- `src/api/{domain}/{Domain}Api.ts` (extends `ApiClient`, constructed with `Config.baseUrl` + new headers fn)
- `src/models/{Domain}.ts` (empty interfaces to be filled per-endpoint)
- `src/factories/{Domain}Factory.ts` (empty factory to be filled per-endpoint)
- `src/data/schemas/{domain}/` directory
- Test folder: `src/tests/Internal/{service}/` or `src/tests/External/{domain}/` per chosen scope

**e) Update CLAUDE.md** — add the new domain to the Framework Overview bullet list at the top of the file.

Then continue with the normal Generation Steps below, using the newly created files instead of "append to existing file".

---

## Generation Steps

### a) If schema is 'new': Create JSON schema + registry entry

Create `src/data/schemas/{domain}/{operationName}.schema.json`:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "{OperationName} Response",
  "type": "object",
  "required": ["id"],
  "properties": {
    "id": { "type": ["string", "integer"] }
  },
  "additionalProperties": true
}
```

Append to `src/data/schemas/registry.ts`:

```typescript
import {operationName}Schema from './{domain}/{operationName}.schema.json';
schemaValidator.addSchema('{operationName}', {operationName}Schema);
```

---

### b) ApiClient method — append to `src/api/{domain}/{Domain}Api.ts`

```typescript
async {operationName}(
  params: Record<string, string | number>,
  payload?: Record<string, unknown>,
): Promise<ApiResponse> {
  const url = buildUrl(ENDPOINTS.{DOMAIN}_{OPERATION}, params);
  return this.client.request({
    method: '{METHOD}',
    url,
    headers: HEADERS.authJson(),
    data: payload,
  });
}
```

---

### c) Payload builder — append to `src/factories/{Domain}Factory.ts`

```typescript
static {operationName}(overrides: Partial<{OperationName}Payload> = {}): {OperationName}Payload {
  return {
    // TODO: add required fields for {operationName}
    ...overrides,
  };
}
```

---

### d) Spec file — create `src/tests/regression/{domain}/{operationName}.spec.ts`

Use the EXACT template from CLAUDE.md. All rules apply:

```typescript
import { test, assertApiResponse, testCache } from '@/fixtures/apiFixture';
import '@/data/schemas/registry';
import { {Domain}Api } from '@/api/{domain}/{Domain}Api';
import { {Domain}Factory } from '@/factories/{Domain}Factory';
import type { ApiResponse } from '@/fixtures/apiFixture';

/**
 * {METHOD} {endpoint}
 *
 * Tags: @{testType} @{domain}
 */
test.describe('{METHOD} {endpoint} @{testType} @{domain}', () => {
  let {operationName}Response: ApiResponse;
  // Add more response holders if the spec tests multiple endpoints

  test.beforeAll(async ({ request }) => {
    const api = new {Domain}Api(request);
    const payload = {Domain}Factory.{operationName}();

    // All happy-path API calls go in beforeAll via testCache
    {operationName}Response = await testCache.call('{operationName}', () =>
      api.{operationName}({/* params */}, payload)
    );
  });

  test.afterAll(async ({ request }) => {
    const api = new {Domain}Api(request);
    // TODO: delete or revert the resource created above if applicable
    testCache.clear();
  });

  // --- Happy path ---
  test.describe('{OperationName}', () => {
    test('returns {expectedStatus} and matches schema @{testType} @{domain}', () => {
      assertApiResponse({operationName}Response, {expectedStatus}, '{operationName}');
    });

    test('response body contains required fields @{testType} @{domain}', () => {
      const body = {operationName}Response.body as Record<string, unknown>;
      expect(body.id).toBeDefined();
      // TODO: assert domain-specific fields
    });
  });

  // --- Auth ---
  test.describe('Authorization', () => {
    test('returns 401 when auth header is missing @contract @{domain}', async ({ request }) => {
      // Negative test: needs a fresh unauthenticated call — inline is intentional
      const api = new {Domain}Api(request);
      const response = await api.{operationName}Unauthenticated({/* params */});
      assertApiResponse(response, 401);
    });
  });

  // --- Negative / Validation ---
  test.describe('Validation Errors', () => {
    test('returns 400 when required fields are missing @regression @{domain}', async ({ request }) => {
      // Negative test: needs a unique invalid payload — inline call is intentional
      const api = new {Domain}Api(request);
      const response = await api.{operationName}({/* params */}, {});
      assertApiResponse(response, 400);
    });
  });
});
```

If `all` was selected for test types, include sections for: `@smoke`, `@regression`, `@contract`, `@security`.

---

## Rules Checklist (always verify before writing files)

- [ ] Imports use `@/fixtures/apiFixture`, never `@playwright/test`
- [ ] All positive API calls are in `test.beforeAll` with `testCache.call`
- [ ] All tests call `assertApiResponse`, never `response.status()` or `response.json()`
- [ ] Tags include test-type tag + domain tag on every `test()` call
- [ ] Negative tests have a comment explaining why the inline call is needed
- [ ] `test.afterAll` cleans up created resources and calls `testCache.clear()`

---

## Summary Output

After generating, show the user:

```
Files created / modified:
  NEW  src/data/schemas/{domain}/{operationName}.schema.json
  MOD  src/data/schemas/registry.ts
  MOD  src/api/{domain}/{Domain}Api.ts
  MOD  src/factories/{Domain}Factory.ts
  NEW  src/tests/regression/{domain}/{operationName}.spec.ts

Run:
  pnpm test --grep @{testType} --grep @{domain}
```
