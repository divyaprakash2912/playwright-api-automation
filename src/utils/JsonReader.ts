import * as fs from 'fs';
import * as path from 'path';

export class JsonReader {
  read<T>(filePath: string): T {
    const abs = path.resolve(filePath);
    const raw = fs.readFileSync(abs, 'utf-8');
    return JSON.parse(raw) as T;
  }

  readArray<T>(filePath: string): T[] {
    const data = this.read<T[]>(filePath);
    if (!Array.isArray(data)) {
      throw new Error(`Expected array in file: ${filePath}`);
    }
    return data;
  }

  write(filePath: string, data: unknown): void {
    const abs = path.resolve(filePath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, JSON.stringify(data, null, 2), 'utf-8');
  }

  merge<T>(base: T, override: Partial<T>): T {
    return { ...base, ...override };
  }
}

export const jsonReader = new JsonReader();
