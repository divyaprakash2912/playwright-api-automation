export class JsonValidator {
  isValidJson(str: string): boolean {
    try {
      JSON.parse(str);
      return true;
    } catch {
      return false;
    }
  }

  parseOrNull<T>(str: string): T | null {
    try {
      return JSON.parse(str) as T;
    } catch {
      return null;
    }
  }

  stringify(obj: unknown, pretty = false): string {
    return pretty ? JSON.stringify(obj, null, 2) : JSON.stringify(obj);
  }

  deepEqual(a: unknown, b: unknown): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
  }
}

export const jsonValidator = new JsonValidator();
