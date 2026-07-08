// Canonical ApiResponse — re-exported from ApiClient so all layers share one definition
export type { ApiResponse } from '@/clients/ApiClient';

export interface ApiError {
  status: number;
  message: string;
  code?: string;
}

export type Environment = 'qa' | 'staging' | 'production';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type TestTag =
  | '@smoke'
  | '@regression'
  | '@sanity'
  | '@integration'
  | '@contract'
  | '@security';
