import { generate } from './UUID';

const ALPHANUMERIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const NAMES = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Hank', 'Ivy', 'Jack'];
const DOMAINS = ['example.com', 'test.org', 'qa.io', 'demo.net'];

export function string(length: number): string {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += ALPHANUMERIC.charAt(Math.floor(Math.random() * ALPHANUMERIC.length));
  }
  return result;
}

export function number(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function email(): string {
  const user = string(8).toLowerCase();
  const domain = pick(DOMAINS);
  return `${user}@${domain}`;
}

export function name(): string {
  return pick(NAMES);
}

export function uuid(): string {
  return generate();
}

export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function boolean(): boolean {
  return Math.random() < 0.5;
}

export default { string, number, email, name, uuid, pick, boolean };
