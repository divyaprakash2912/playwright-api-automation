import * as XLSX from 'xlsx';
import * as path from 'path';

export class ExcelReader {
  private loadWorkbook(filePath: string): XLSX.WorkBook {
    const abs = path.resolve(filePath);
    return XLSX.readFile(abs);
  }

  readSheet<T>(filePath: string, sheetName?: string): T[] {
    const wb = this.loadWorkbook(filePath);
    const name = sheetName ?? wb.SheetNames[0];
    const ws = wb.Sheets[name];
    if (!ws) {
      throw new Error(`Sheet "${name}" not found in ${filePath}`);
    }
    return XLSX.utils.sheet_to_json<T>(ws);
  }

  readColumn(filePath: string, sheetName: string, column: string): unknown[] {
    const rows = this.readSheet<Record<string, unknown>>(filePath, sheetName);
    return rows.map((row) => row[column]);
  }

  getSheetNames(filePath: string): string[] {
    const wb = this.loadWorkbook(filePath);
    return wb.SheetNames;
  }
}

export const excelReader = new ExcelReader();
