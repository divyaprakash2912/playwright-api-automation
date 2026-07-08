/**
 * API Response Message Constants
 */

export const ERROR_MESSAGES = {
  // Authentication
  UNAUTHORIZED: 'Unauthorized',
  FORBIDDEN: 'Access denied',
  INVALID_TOKEN: 'Invalid or expired token',
  MISSING_TOKEN: 'Authentication token is required',
  TOKEN_EXPIRED: 'Token has expired',

  // Resource
  NOT_FOUND: 'Resource not found',
  ALREADY_EXISTS: 'Resource already exists',
  CONFLICT: 'Conflict with existing resource',

  // Validation
  INVALID_REQUEST: 'Invalid request',
  MISSING_REQUIRED_FIELD: 'Required field is missing',
  INVALID_FIELD_VALUE: 'Invalid field value',
  FIELD_TOO_LONG: 'Field value exceeds maximum length',
  FIELD_TOO_SHORT: 'Field value is below minimum length',

  // Business Logic
  INSUFFICIENT_BALANCE: 'Insufficient wallet balance',
  INVALID_WALLET: 'Invalid wallet',
  INVALID_ADVERTISER: 'Invalid advertiser',
  CURRENCY_MISMATCH: 'Currency mismatch',
  DUPLICATE_TRANSACTION: 'Duplicate transaction',

  // Server
  INTERNAL_SERVER_ERROR: 'Internal server error',
  SERVICE_UNAVAILABLE: 'Service temporarily unavailable',
  RATE_LIMIT_EXCEEDED: 'Rate limit exceeded',
  TIMEOUT: 'Request timed out',
} as const;

export const SUCCESS_MESSAGES = {
  // Generic
  OK: 'Success',
  CREATED: 'Resource created successfully',
  UPDATED: 'Resource updated successfully',
  DELETED: 'Resource deleted successfully',

  // Campaign
  CAMPAIGN_CREATED: 'Campaign created successfully',
  CAMPAIGN_UPDATED: 'Campaign updated successfully',
  CAMPAIGN_DELETED: 'Campaign deleted successfully',
  CAMPAIGN_PUBLISHED: 'Campaign published successfully',
  CAMPAIGN_UNPUBLISHED: 'Campaign unpublished successfully',

  // Audience
  SEGMENT_CREATED: 'Audience segment created successfully',
  SEGMENT_UPLOADED: 'Audience segment data uploaded successfully',

  // Billing
  TRANSACTION_CREATED: 'Transaction created successfully',
  WALLET_CREATED: 'Wallet created successfully',
  TRANSFER_COMPLETE: 'Wallet transfer completed successfully',
} as const;

export const VALIDATION_MESSAGES = {
  REQUIRED: (field: string) => `${field} is required`,
  MIN_LENGTH: (field: string, min: number) => `${field} must be at least ${min} characters`,
  MAX_LENGTH: (field: string, max: number) => `${field} must not exceed ${max} characters`,
  MIN_VALUE: (field: string, min: number) => `${field} must be at least ${min}`,
  MAX_VALUE: (field: string, max: number) => `${field} must not exceed ${max}`,
  INVALID_FORMAT: (field: string) => `${field} has an invalid format`,
  INVALID_DATE_RANGE: 'End date must be after start date',
  MAX_DATE_RANGE: (days: number) => `Date range must not exceed ${days} days`,
  INVALID_CURRENCY: 'Currency must be a valid ISO 4217 code',
  INVALID_EMAIL: 'Invalid email address',
  INVALID_UUID: 'Invalid UUID format',
  PATTERN_MISMATCH: (field: string, pattern: string) => `${field} must match pattern: ${pattern}`,
} as const;
