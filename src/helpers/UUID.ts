import { randomUUID } from 'crypto';

export function generate(): string {
  return randomUUID();
}

export function generateShort(): string {
  return randomUUID().replace(/-/g, '').slice(0, 8);
}

export function generateWithPrefix(prefix: string): string {
  return `${prefix}-${randomUUID()}`;
}

export function isValid(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

export default { generate, generateShort, generateWithPrefix, isValid };
