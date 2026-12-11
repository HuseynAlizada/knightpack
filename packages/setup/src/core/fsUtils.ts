import fs from 'node:fs';
import path from 'node:path';

import type { IJsonObject, TJsonValue } from './types.js';

export function isFile(filePath: string) {
  return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
}

export function isDirectory(filePath: string) {
  return fs.existsSync(filePath) && fs.statSync(filePath).isDirectory();
}

export function readText(filePath: string) {
  return isFile(filePath) ? fs.readFileSync(filePath, 'utf8') : null;
}

export function isJsonObject(value: unknown): value is IJsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseJson(text: string): TJsonValue | null {
  try {
    return JSON.parse(text) as TJsonValue;
  } catch {
    return null;
  }
}

export function readJsonObject(filePath: string): IJsonObject | null {
  const text = readText(filePath);
  if (text === null) return null;
  const parsed = parseJson(text);
  return isJsonObject(parsed) ? parsed : null;
}

export function toJsonText(value: unknown) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export function writeFileEnsured(filePath: string, content: string, mode?: number) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
  if (mode !== undefined) fs.chmodSync(filePath, mode);
}

export function listFilesRecursive(rootDir: string): string[] {
  return fs.readdirSync(rootDir, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(rootDir, entry.name);
    if (entry.isDirectory()) return listFilesRecursive(entryPath);
    return entry.isFile() ? [entryPath] : [];
  });
}

export function hasAnyFile(cwd: string, fileNames: string[]) {
  return fileNames.some((fileName) => isFile(path.join(cwd, fileName)));
}

export function getExistingFiles(cwd: string, fileNames: string[]) {
  return fileNames.filter((fileName) => isFile(path.join(cwd, fileName)));
}
