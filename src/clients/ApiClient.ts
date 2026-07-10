import { APIRequestContext, APIResponse } from '@playwright/test';

export interface ApiResponse {
  status: number;
  body: any;
  headers: Record<string, string>;
}

type HttpMethod = 'get' | 'post' | 'put' | 'patch' | 'delete';

interface RequestOptions {
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean>;
  data?: any;
  json?: any;
}

function resolveMinInterval(): number {
  if (process.env.MIN_INTERVAL_MS) {
    const parsed = Number(process.env.MIN_INTERVAL_MS);
    if (!isNaN(parsed)) return parsed;
  }
  return process.env.TEST_ENV === 'prod' ? 7000 : 500;
}

const MAX_RETRIES = 3;
const MIN_INTERVAL_MS = resolveMinInterval();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function jitteredBackoff(attempt: number): number {
  const base = Math.pow(2, attempt) * 1000;
  const jitter = Math.random() * 1000;
  return base + jitter;
}

// Global throttle — shared across all ApiClient instances and workers
// so the effective request rate stays within limits regardless of parallelism.
const globalThrottle = { lastRequestTime: 0 };

export class ApiClient {
  protected readonly request: APIRequestContext;
  protected readonly baseUrl: string;
  protected defaultHeaders: Record<string, string>;

  constructor(
    request: APIRequestContext,
    baseUrl: string,
    defaultHeaders: Record<string, string> = {},
  ) {
    this.request = request;
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.defaultHeaders = { ...defaultHeaders };
  }

  private async throttle(): Promise<void> {
    const now = Date.now();
    const elapsed = now - globalThrottle.lastRequestTime;
    const wait = MIN_INTERVAL_MS - elapsed;
    if (wait > 0) {
      await sleep(wait);
    }
    globalThrottle.lastRequestTime = Date.now();
  }

  private mergeHeaders(perCallHeaders?: Record<string, string>): Record<string, string> {
    return { ...this.defaultHeaders, ...(perCallHeaders ?? {}) };
  }

  private buildUrl(url: string): string {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `${this.baseUrl}/${url.replace(/^\//, '')}`;
  }

  private async parseResponse(response: APIResponse): Promise<ApiResponse> {
    let body: any = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    const rawHeaders = response.headers();
    const headers: Record<string, string> = {};
    for (const [key, value] of Object.entries(rawHeaders)) {
      headers[key] = value;
    }

    return {
      status: response.status(),
      body,
      headers,
    };
  }

  protected async callWithRetry(
    method: HttpMethod,
    url: string,
    options: RequestOptions = {},
  ): Promise<ApiResponse> {
    const fullUrl = this.buildUrl(url);
    const mergedHeaders = this.mergeHeaders(options.headers);

    const playwrightOptions: Record<string, any> = {
      headers: mergedHeaders,
    };
    if (options.params) playwrightOptions.params = options.params;
    if (options.json !== undefined) playwrightOptions.data = options.json;
    else if (options.data !== undefined) playwrightOptions.data = options.data;

    let lastResponse: ApiResponse | null = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      await this.throttle();

      const startTime = Date.now();
      let rawResponse: APIResponse | null = null;

      try {
        rawResponse = await this.request[method](fullUrl, playwrightOptions);
      } catch (networkError) {
        const duration = Date.now() - startTime;
        console.log(`[${method.toUpperCase()}] ${fullUrl} — network error after ${duration}ms (attempt ${attempt + 1}/${MAX_RETRIES + 1}):`, networkError);
        if (attempt < MAX_RETRIES) {
          await sleep(jitteredBackoff(attempt));
          continue;
        }
        throw networkError;
      }

      const duration = Date.now() - startTime;
      const apiResponse = await this.parseResponse(rawResponse);

      console.log(
        `[${method.toUpperCase()}] ${fullUrl} — ${apiResponse.status} (${duration}ms, attempt ${attempt + 1}/${MAX_RETRIES + 1})`,
      );

      lastResponse = apiResponse;

      const retryable = apiResponse.status === 429 || apiResponse.status === 503;
      if (!retryable || attempt >= MAX_RETRIES) {
        return apiResponse;
      }

      const backoff = jitteredBackoff(attempt);
      console.log(`  Retrying in ${Math.round(backoff)}ms due to status ${apiResponse.status}...`);
      await sleep(backoff);
    }

    return lastResponse!;
  }

  async get(url: string, options?: RequestOptions): Promise<ApiResponse> {
    return this.callWithRetry('get', url, options);
  }

  async post(url: string, options?: RequestOptions): Promise<ApiResponse> {
    return this.callWithRetry('post', url, options);
  }

  async put(url: string, options?: RequestOptions): Promise<ApiResponse> {
    return this.callWithRetry('put', url, options);
  }

  async patch(url: string, options?: RequestOptions): Promise<ApiResponse> {
    return this.callWithRetry('patch', url, options);
  }

  async delete(url: string, options?: RequestOptions): Promise<ApiResponse> {
    return this.callWithRetry('delete', url, options);
  }
}
