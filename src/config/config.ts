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

export function getToken(_service?: string): string {
  const token = process.env['X_TOKEN'];
  if (!token) {
    throw new Error('Token not found. Set X_TOKEN in your .env file.');
  }
  return token;
}
