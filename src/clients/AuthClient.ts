import { APIRequestContext } from '@playwright/test';
import { ApiClient } from './ApiClient';

export class AuthClient extends ApiClient {
  constructor(
    request: APIRequestContext,
    baseUrl: string,
    token: string,
  ) {
    super(request, baseUrl, { 'x-token': token });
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
    const token = process.env[envKey];
    if (!token) {
      throw new Error(`Environment variable "${envKey}" is not set or empty.`);
    }
    return new AuthClient(request, baseUrl, token);
  }
}
