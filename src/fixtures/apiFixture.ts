import { test as base, expect } from '@playwright/test';
import { schemaValidator } from '@/utils/SchemaValidator';

// Register all JSON schemas once so assertApiResponse can validate any schemaId
import '@/data/schemas/registry';

// ---------------------------------------------------------------------------
// ApiResponse type — single source of truth, matches ApiClient return shape
// ---------------------------------------------------------------------------
export interface ApiResponse<T = any> {
  status: number;
  body: T;
  headers: Record<string, string>;
}

// ---------------------------------------------------------------------------
// testCache — request-deduplication helper for shared fixture data
// ---------------------------------------------------------------------------
class TestCache {
  private cache = new Map<string, unknown>();

  async call<T>(key: string, fn: () => Promise<T>): Promise<T> {
    if (this.cache.has(key)) {
      return this.cache.get(key) as T;
    }
    const result = await fn();
    this.cache.set(key, result);
    return result;
  }

  clear(): void {
    this.cache.clear();
  }
}

export const testCache = new TestCache();

// ---------------------------------------------------------------------------
// Assertion helpers
// ---------------------------------------------------------------------------
export function assertApiResponse(
  response: ApiResponse,
  expectedStatus: number,
  schemaId?: string
): void {
  if (response.status !== expectedStatus) {
    throw new Error(
      `Expected HTTP ${expectedStatus} but got ${response.status}.\n` +
        `Body: ${JSON.stringify(response.body, null, 2)}`
    );
  }
  if (schemaId) {
    schemaValidator.validateOrThrow(schemaId, response.body);
  }
}

export function assertAuthError(response: ApiResponse): void {
  if (response.status !== 401 && response.status !== 403) {
    throw new Error(
      `Expected HTTP 401 or 403 but got ${response.status}.\n` +
        `Body: ${JSON.stringify(response.body, null, 2)}`
    );
  }
}

export const test = base;

export { expect };
