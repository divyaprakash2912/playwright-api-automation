import { APIRequestContext } from '@playwright/test';
import { ApiClient } from './ApiClient';

export class AuthClient extends ApiClient {
  constructor(
    request: APIRequestContext,
    baseUrl: string,
    token?: string,
  ) {
    super(request, baseUrl, { 'x-token': token ?? process.env['X_TOKEN'] ?? '' });
  }

  setToken(token: string): void {
    this.defaultHeaders['x-token'] = token;
  }

  getToken(): string {
    return this.defaultHeaders['x-token'] ?? '';
  }

  static fromEnv(
    request: APIRequestContext,
    baseUrl: string,
    envKey: string,
  ): AuthClient {
    const token = process.env[envKey] ?? process.env['X_TOKEN'];
    if (!token) {
      throw new Error(`Environment variable "${envKey}" (or X_TOKEN) is not set or empty.`);
    }
    return new AuthClient(request, baseUrl, token);
  }
}
