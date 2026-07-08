import * as fs from 'fs';
import * as path from 'path';

export class FileUtil {
  readText(filePath: string): string {
    return fs.readFileSync(path.resolve(filePath), 'utf-8');
  }

  writeText(filePath: string, content: string): void {
    const abs = path.resolve(filePath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf-8');
  }

  exists(filePath: string): boolean {
    return fs.existsSync(path.resolve(filePath));
  }

  ensureDir(dirPath: string): void {
    fs.mkdirSync(path.resolve(dirPath), { recursive: true });
  }

  joinPath(...parts: string[]): string {
    return path.join(...parts);
  }
}

export const fileUtil = new FileUtil();
