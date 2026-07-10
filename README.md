# Playwright API Framework

Playwright + TypeScript API automation framework for testing Osmos platform APIs across internal and external domains. Uses JSON Schema validation, shared fixture caching, Allure reporting, and a Claude Code skill to scaffold new endpoints/services consistently.

## Tech Stack

| Tool | Purpose |
|---|---|
| [Playwright](https://playwright.dev) | HTTP test runner and request API |
| TypeScript | Language |
| [Allure](https://allurereport.org) | Test reporting |
| [ajv](https://ajv.js.org) | JSON Schema validation |
| pnpm | Package manager (CI uses `pnpm install --frozen-lockfile` — do not commit `package-lock.json`) |
| winston | Structured logging (`src/helpers/Logger.ts`) |

---

## Folder Structure

```
playwright-api-framework/
├── src/
│   ├── api/                  # Domain API client classes (extend ApiClient)
│   │   ├── ad-server/  asset-library/  audience/  audit/  billing/
│   │   ├── brand-ads/  catalog/  comments/  creative/  engage/
│   │   ├── events/     forecasting/    marketing/  onboarding/
│   │   ├── reporting/  retailer-admin/ ticket-management/
│   ├── clients/               # ApiClient (base HTTP) and AuthClient
│   ├── config/                # config.ts, environments.ts, globalSetup/Teardown
│   ├── constants/
│   │   ├── endpoints.ts       # All URL templates with {param} placeholders + buildUrl()
│   │   ├── headers.ts         # Per-service auth header factory functions
│   │   ├── messages.ts        # Expected error message strings
│   │   └── statusCodes.ts     # HTTP status code constants
│   ├── data/
│   │   ├── csv/ excel/        # Fixture data + reader README
│   │   ├── payloads/          # Static payload builders (e.g. billing.payloads.ts)
│   │   ├── schemas/           # JSON Schema files per domain + registry.ts
│   │   └── testData/          # Domain-specific test data constants
│   ├── factories/             # Payload builder classes (static methods per domain)
│   ├── fixtures/
│   │   └── apiFixture.ts      # test, assertApiResponse, testCache exports — ALWAYS import from here
│   ├── helpers/                # Logger, DateUtil, Encryption, Random, Retry, UUID
│   ├── models/                 # TypeScript interfaces for request/response payloads
│   ├── types/                  # Shared TypeScript types
│   └── utils/                  # CsvReader, ExcelReader, JsonReader/Validator, SchemaValidator, FileUtil, Environment
├── src/tests/
│   ├── Internal/               # Admin/ops-facing services
│   │   ├── asset-library/  audit/  billing/  brand-ads-ui/  comments-service/
│   │   ├── creative-upload/  engage-service/  kam-service/  onboarding/
│   │   ├── retailer-admin/  ticket-management/
│   └── External/                # Partner/external-facing APIs
│       ├── ad-server/  audience/  catalog/  events/  forecasting/
│       ├── marketing-v1/  marketing-v2/  reports/
├── templates/
│   └── new-endpoint-request.md  # Fill-in template to request a new endpoint/service from Claude
├── defects/                     # Generated defect reports (HTML/PDF) — tracked in git
├── .github/workflows/ci.yml     # quality (tsc + eslint) + test-smoke jobs
├── playwright.config.ts
├── tsconfig.json
├── package.json
└── CLAUDE.md                    # Claude Code architecture rules (source of truth for conventions)
```

Test placement rule: **Internal** = internal admin/ops tooling APIs, **External** = partner/external-facing APIs (`marketing-v1`/`marketing-v2`/`audience`/`forecasting`/`events`/`catalog`/`ad-server`/`reports`). New services follow the same split — see `CLAUDE.md → Bootstrapping a Brand-New Service`.

---

## Setup

### 1. Install dependencies

```bash
pnpm install
```

Use `pnpm`, not `npm`/`yarn` — CI runs `pnpm install --frozen-lockfile` against `pnpm-lock.yaml`. `package-lock.json` is gitignored; don't commit it.

### 2. Configure environment

```bash
cp .env.example .env
```

Then fill in real values in `.env`. Every variable in `.env.example` is used by at least one domain — see that file for the full list (per-service tokens like `MARKETING_TOKEN`, `BILLING_TOKEN`, `AUDIENCE_TOKEN`, etc., plus shared IDs like `DEFAULT_ADVERTISER_ID`, `DEFAULT_RETAILER_ID`, `DEFAULT_WALLET_ID`, and `ENV`). **Never commit `.env`** — it's gitignored.

### 3. Run all tests

```bash
pnpm test
```

---

## Running Tests

### By test type (tag)

```bash
pnpm test:smoke          # @smoke
pnpm test:regression     # @regression
pnpm test:sanity         # @sanity
pnpm test:integration    # @integration
pnpm test:contract       # @contract
pnpm test:security       # @security
```

Tags are applied per-test (not cascaded from `describe` titles), so each one is precise. Current counts across the full suite (2907 tests, 101 files):

| Tag | Tests | % of suite | Meaning |
|---|---|---|---|
| `@smoke` | 163 | 6% | one true happy-path test per endpoint |
| `@sanity` | 112 | 4% | curated cross-service business-critical checklist |
| `@contract` | 781 | 27% | schema/shape-validation tests |
| `@security` | 232 | 8% | auth/negative-auth tests |
| `@integration` | 116 | 4% | chained/dependent multi-call flows |
| `@regression` | 2654 | 91% | broad positive + negative coverage |

See `CLAUDE.md` → "Tag precision — current stats" for the full definitions and rules for tagging new tests.

### By domain (tag or folder — see `package.json` for the full list)

```bash
pnpm test:marketing            # --grep @marketing
pnpm test:marketing-v1         # src/tests/External/marketing-v1
pnpm test:marketing-v2         # src/tests/External/marketing-v2
pnpm test:audience
pnpm test:billing
pnpm test:events
pnpm test:forecasting
pnpm test:catalog
pnpm test:ad-server
pnpm test:reports
pnpm test:internal             # all of src/tests/Internal
pnpm test:brand-ads
pnpm test:kam-service
pnpm test:engage
pnpm test:retailer-admin
pnpm test:asset-library
pnpm test:creative-upload
pnpm test:audit
pnpm test:comments-service
pnpm test:onboarding
pnpm test:ticket-management
```

### By arbitrary grep / single file

```bash
npx playwright test --grep "@smoke.*@marketing|@marketing.*@smoke"
npx playwright test src/tests/Internal/billing/wallets/wallet-operations.spec.ts
```

### Against a specific environment

```bash
ENV=qa npx playwright test --grep @smoke
```

---

## How to Add a New Endpoint or Service

Use the `/new-endpoint` Claude Code skill (`.claude/skills/new-endpoint.md`) — it scaffolds every layer and enforces all rules in `CLAUDE.md` automatically.

```
/new-endpoint
```

Fastest path: copy `templates/new-endpoint-request.md`, fill in the placeholders (domain, method, path, payload fields, auth, schema, cleanup, test types), and hand it to Claude or paste it when the skill prompts you.

- **Existing domain** → the skill appends to the existing `Api`/`Factory`/schema files and generates a spec file.
- **Brand-new service** (no existing folder under `src/api/`, `src/factories/`, `src/models/`) → the skill also bootstraps the env var, headers factory function, endpoint constants block, domain folders, and Internal/External test placement first. See `CLAUDE.md → Bootstrapping a Brand-New Service` for the full breakdown if you're doing it by hand.

**Manual steps** (existing domain, if not using the skill):

1. Add URL template to `src/constants/endpoints.ts`
2. Add `ApiClient` method → `src/api/{domain}/XxxApi.ts`
3. Add payload builder → `src/factories/XxxFactory.ts`
4. Add schema → `src/data/schemas/{domain}/xxx.schema.json`
5. Register schema → `src/data/schemas/registry.ts`
6. Write spec following the standard template in `CLAUDE.md`

---

## Framework Rules (enforced via CLAUDE.md — read it before contributing)

1. Always import `test`, `assertApiResponse`, `testCache` from `@/fixtures/apiFixture` — never from `@playwright/test` directly.
2. Always place happy-path API calls in `test.beforeAll` using `testCache.call(key, fn)` — never inside `test()` bodies.
3. Always call `assertApiResponse(response, expectedStatus, schemaId)` for happy-path tests — no manual `expect(res.status)`.
4. Never call `response.status()` or `response.json()` — use `ApiResponse.status` (number) and `ApiResponse.body`.
5. Always tag every test with a test-type tag (`@smoke`/`@regression`/`@sanity`/`@integration`/`@contract`/`@security`) plus a domain tag (`@marketing`/`@billing`/etc.).
6. Negative tests may make fresh API calls inside `test()` if they need unique inputs — add a comment explaining why.
7. Always clean up created resources in `test.afterAll` (delete endpoint if one exists, otherwise at minimum `testCache.clear()`).

Full rules, the standard spec template, and the new-service bootstrap process live in [`CLAUDE.md`](./CLAUDE.md) — it is the source of truth; this README is a summary.

---

## Framework Architecture

```
┌─────────────────────────────────────────────────────┐
│                    spec file                        │
│  test.beforeAll → testCache.call → ApiClient.fn()  │
│  test() → assertApiResponse(response, 200, schema) │
└───────────────┬────────────────────────────────────┘
                │ ApiResponse { status, body, headers }
┌───────────────▼────────────────────────────────────┐
│              src/api/{domain}/XxxApi.ts             │
│  buildUrl(ENDPOINTS.X, params)                     │
│  this.client.request({ method, url, headers, data })│
└───────────────┬────────────────────────────────────┘
                │
      ┌─────────┴──────────┐
      ▼                    ▼
┌──────────────┐   ┌───────────────────┐
│  ApiClient   │   │  AuthClient       │
│  (base HTTP) │   │  (token refresh)  │
└──────────────┘   └───────────────────┘

Assertion layer:
assertApiResponse(res, expectedStatus, schemaId)
  → checks res.status === expectedStatus
  → schemaValidator.validateOrThrow(schemaId, res.body)

Schema registry (side-effect import):
import '@/data/schemas/registry'
  → registers all JSON schemas with schemaValidator (ajv)
```

---

## CI

`.github/workflows/ci.yml` runs on push/PR to `main`/`master`:

- **quality** — `tsc --noEmit` + `eslint src --ext .ts --max-warnings 0`
- **test-smoke** — `npx playwright test --grep @smoke` against `ENV=qa`, using `BASE_URL`/`MARKETING_TOKEN`/`BEARER_TOKEN` repo secrets

Run the same checks locally before pushing:

```bash
pnpm typecheck
pnpm lint
ENV=qa npx playwright test --grep @smoke
```

---

## Allure Report

```bash
pnpm allure:generate
pnpm allure:open
```

Results are written to `allure-results/` during the test run (gitignored). The generated report opens at `allure-report/index.html` (also gitignored). For CI, upload `allure-results/` as an artifact and run `allure generate` in a post-step.

Human-readable defect writeups (HTML/PDF) live in `defects/` and are tracked in git.

---

## Linting and Type Checking

```bash
pnpm lint        # ESLint over src/
pnpm typecheck   # tsc --noEmit
```

---

## Contributing

1. Branch off `main` (e.g. `<your-name>` or `feature/<short-description>`).
2. Follow `CLAUDE.md` conventions for any new spec/API/factory/schema — use `/new-endpoint` where possible.
3. Run `pnpm typecheck && pnpm lint && pnpm test:smoke` before opening a PR.
4. Do not commit `.env`, `package-lock.json`, `node_modules/`, `allure-results/`, `test-results/`, or `playwright-report/` — all are gitignored already.
5. Open a PR against `main`; CI must pass (`quality` + `test-smoke`) before merge.
