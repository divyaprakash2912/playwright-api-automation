import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

export class CsvReader {
  readSync(filePath: string): string[][] {
    const abs = path.resolve(filePath);
    const content = fs.readFileSync(abs, 'utf-8');
    return parse(content, {
      relax_quotes: true,
      skip_empty_lines: true,
    }) as string[][];
  }

  readAsObjects<T>(filePath: string, headers: string[]): T[] {
    const rows = this.readSync(filePath);
    return rows.map((row) => {
      const obj: Record<string, string> = {};
      headers.forEach((header, index) => {
        obj[header] = row[index] ?? '';
      });
      return obj as unknown as T;
    });
  }

  readColumn(filePath: string, columnIndex: number): string[] {
    const rows = this.readSync(filePath);
    return rows.map((row) => row[columnIndex] ?? '');
  }
}

export const csvReader = new CsvReader();
