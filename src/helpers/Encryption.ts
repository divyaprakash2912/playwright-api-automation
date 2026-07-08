import { createHash } from 'crypto';

export function base64Encode(str: string): string {
  return Buffer.from(str, 'utf8').toString('base64');
}

export function base64Decode(str: string): string {
  return Buffer.from(str, 'base64').toString('utf8');
}

export function md5(str: string): string {
  return createHash('md5').update(str).digest('hex');
}

export function sha256(str: string): string {
  return createHash('sha256').update(str).digest('hex');
}

export function maskSensitive(str: string): string {
  if (str.length <= 4) return '***';
  const visibleChars = Math.max(1, Math.floor(str.length / 4));
  const start = str.slice(0, visibleChars);
  const end = str.slice(-visibleChars);
  return `${start}***${end}`;
}

export default { base64Encode, base64Decode, md5, sha256, maskSensitive };
