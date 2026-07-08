export enum Environment {
  QA = 'qa',
  STAGING = 'staging',
  PROD = 'production',
}

export interface EnvironmentConfig {
  baseUrl: string;
  rateLimitMs: number;
  maxRetries: number;
  timeout: number;
}

export const environmentConfigs: Record<Environment, EnvironmentConfig> = {
  [Environment.QA]: {
    baseUrl: process.env.BASE_URL ?? 'https://api-qa.example.com',
    rateLimitMs: 500,
    maxRetries: 3,
    timeout: 30000,
  },
  [Environment.STAGING]: {
    baseUrl: process.env.BASE_URL ?? 'https://api-staging.example.com',
    rateLimitMs: 1000,
    maxRetries: 3,
    timeout: 45000,
  },
  [Environment.PROD]: {
    baseUrl: process.env.BASE_URL ?? 'https://api.example.com',
    rateLimitMs: 7000,
    maxRetries: 2,
    timeout: 60000,
  },
};

export function getEnvironmentConfig(): EnvironmentConfig {
  const envKey = (process.env.ENV ?? Environment.QA) as Environment;
  const cfg = environmentConfigs[envKey];
  if (!cfg) {
    throw new Error(`Unknown environment: "${envKey}". Valid values: ${Object.values(Environment).join(', ')}`);
  }
  return cfg;
}
