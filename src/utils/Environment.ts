export class Environment {
  isQa(): boolean {
    return (process.env.ENV ?? '').toLowerCase() === 'qa';
  }

  isStaging(): boolean {
    return (process.env.ENV ?? '').toLowerCase() === 'staging';
  }

  isProd(): boolean {
    return (process.env.ENV ?? '').toLowerCase() === 'prod';
  }

  get(key: string, defaultValue?: string): string {
    return process.env[key] ?? defaultValue ?? '';
  }

  getRequired(key: string): string {
    const value = process.env[key];
    if (value === undefined || value === '') {
      throw new Error(`Required environment variable not set: ${key}`);
    }
    return value;
  }

  getNumber(key: string, defaultValue?: number): number {
    const value = process.env[key];
    if (value === undefined) {
      if (defaultValue !== undefined) return defaultValue;
      throw new Error(`Environment variable not set: ${key}`);
    }
    const num = Number(value);
    if (isNaN(num)) {
      throw new Error(`Environment variable "${key}" is not a valid number: ${value}`);
    }
    return num;
  }

  getBoolean(key: string, defaultValue?: boolean): boolean {
    const value = process.env[key];
    if (value === undefined) {
      if (defaultValue !== undefined) return defaultValue;
      throw new Error(`Environment variable not set: ${key}`);
    }
    return value.toLowerCase() === 'true' || value === '1';
  }
}

export const environment = new Environment();
