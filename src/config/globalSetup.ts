import { config as loadEnv } from 'dotenv';

export default async function globalSetup(): Promise<void> {
  loadEnv();

  const requiredVars = ['BASE_URL'];
  const missing = requiredVars.filter((v) => !process.env[v]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  const env = process.env.ENV ?? 'qa';
  const baseUrl = process.env.BASE_URL;
  const rateLimitMs = env === 'production' ? 7000 : 500;

  console.log('=== API Test Framework Starting ===');
  console.log(`Environment : ${env}`);
  console.log(`Base URL    : ${baseUrl}`);
  console.log(`Rate limit  : ${rateLimitMs}ms`);
  console.log('===================================');
}
