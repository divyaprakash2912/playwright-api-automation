import { config as loadEnv } from 'dotenv';

loadEnv();

const env = process.env.ENV ?? 'qa';

export const Config = {
  baseUrl: process.env.BASE_URL ?? 'https://api.example.com',
  env,
  advertiserID: process.env.DEFAULT_ADVERTISER_ID ?? '12345',
  retailerID: process.env.DEFAULT_RETAILER_ID ?? '67890',
  walletID: process.env.DEFAULT_WALLET_ID ?? '',
  clientID: process.env.DEFAULT_CLIENT_ID ?? '',
  rateLimitMs: env === 'production' ? 7000 : 500,
} as const;

const SERVICE_TOKEN_MAP: Record<string, string> = {
  marketing: 'MARKETING_TOKEN',
  audience: 'AUDIENCE_TOKEN',
  billing: 'BILLING_TOKEN',
  forecasting: 'FORECASTING_TOKEN',
  kam: 'KAM_TOKEN',
  engage: 'ENGAGE_TOKEN',
  events: 'EVENTS_TOKEN',
  retailer_admin: 'RETAILER_ADMIN_TOKEN',
  default: 'BEARER_TOKEN',
};

export function getToken(service: string): string {
  const envVar = SERVICE_TOKEN_MAP[service.toLowerCase()] ?? SERVICE_TOKEN_MAP['default'];
  const token = process.env[envVar];
  if (!token) {
    throw new Error(`Token not found for service "${service}". Set ${envVar} in your .env file.`);
  }
  return token;
}
