export function now(): string {
  return new Date().toISOString();
}

export function today(): string {
  return new Date().toISOString().split('T')[0];
}

export function addDays(date: string, days: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function subtractDays(date: string, days: number): string {
  return addDays(date, -days);
}

export function formatDate(date: Date, format: string): string {
  const map: Record<string, string> = {
    YYYY: date.getFullYear().toString(),
    MM: String(date.getMonth() + 1).padStart(2, '0'),
    DD: String(date.getDate()).padStart(2, '0'),
    HH: String(date.getHours()).padStart(2, '0'),
    mm: String(date.getMinutes()).padStart(2, '0'),
    ss: String(date.getSeconds()).padStart(2, '0'),
  };
  return format.replace(/YYYY|MM|DD|HH|mm|ss/g, (token) => map[token] ?? token);
}

export function isExpired(date: string): boolean {
  return new Date(date) < new Date();
}

export function futureDate(daysFromNow: number): string {
  return addDays(today(), daysFromNow);
}

export function pastDate(daysAgo: number): string {
  return subtractDays(today(), daysAgo);
}

export default { now, today, addDays, subtractDays, formatDate, isExpired, futureDate, pastDate };
