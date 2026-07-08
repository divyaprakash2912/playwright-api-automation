export interface RetryOptions {
  maxAttempts: number;
  delayMs: number;
  backoffMultiplier?: number;
  retryOn?: (error: unknown) => boolean;
}

const defaultRetryOn = (error: unknown): boolean => {
  if (error instanceof Error) {
    const networkErrors = ['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'fetch failed'];
    if (networkErrors.some((e) => error.message.includes(e))) return true;
  }
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status: number }).status;
    return status === 429 || status === 503;
  }
  return false;
};

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export async function retry<T>(fn: () => Promise<T>, options: RetryOptions): Promise<T> {
  const { maxAttempts, delayMs, backoffMultiplier = 1, retryOn = defaultRetryOn } = options;
  let lastError: unknown;
  let currentDelay = delayMs;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === maxAttempts || !retryOn(error)) {
        throw error;
      }
      await sleep(currentDelay);
      currentDelay = Math.floor(currentDelay * backoffMultiplier);
    }
  }

  throw lastError;
}

export async function withExponentialBackoff<T>(
  fn: () => Promise<T>,
  maxAttempts: number = 3,
  baseDelayMs: number = 1000
): Promise<T> {
  return retry(fn, {
    maxAttempts,
    delayMs: baseDelayMs,
    backoffMultiplier: 2,
    retryOn: defaultRetryOn,
  });
}
