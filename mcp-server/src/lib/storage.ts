// Typed JSON read/write helpers for all local data files.
// Auto-creates data/ and data/documents/ on first access so callers
// don't need to check for directory existence.

import fs from 'fs';
import path from 'path';

// Resolve data/ relative to the project root (two levels up from mcp-server/src/lib/)
const DATA_DIR = path.resolve(new URL('../../..', import.meta.url).pathname, 'data');
const DOCUMENTS_DIR = path.join(DATA_DIR, 'documents');
const INPUT_RESUMES_DIR = path.join(DATA_DIR, 'input', 'resumes');
const INPUT_PROJECTS_DIR = path.join(DATA_DIR, 'input', 'projects');

function ensureDataDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(DOCUMENTS_DIR, { recursive: true });
  fs.mkdirSync(INPUT_RESUMES_DIR, { recursive: true });
  fs.mkdirSync(INPUT_PROJECTS_DIR, { recursive: true });
}

export function readJson<T>(filename: string, defaultValue: T): T {
  ensureDataDirs();
  const filePath = path.join(DATA_DIR, filename);
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return defaultValue;
  }
}

export function writeJson<T>(filename: string, data: T): void {
  ensureDataDirs();
  const filePath = path.join(DATA_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// Append a record to a JSON array file (used for logs).
export function appendJsonArray<T>(filename: string, record: T): void {
  const existing = readJson<T[]>(filename, []);
  existing.push(record);
  writeJson(filename, existing);
}

export { DATA_DIR, DOCUMENTS_DIR, INPUT_RESUMES_DIR, INPUT_PROJECTS_DIR };
