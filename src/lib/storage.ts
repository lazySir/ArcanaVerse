import { parseRecordImport } from './record-transfer';

export type SavedRecord = { id: string; title: string; tool: string; createdAt: string; data: unknown };
export const STORAGE_KEY = 'arcanaverse.records.v1';
export const BOOKMARK_KEY = 'arcanaverse.bookmarks.v1';
export type RecordsReadResult =
  | { status: 'ok'; records: SavedRecord[]; raw: string | null }
  | { status: 'invalid'; raw: string }
  | { status: 'unavailable' };

/** A damaged collection is never treated as an empty collection or partially restored. */
export function parseRecords(value: string | null): Exclude<RecordsReadResult, { status: 'unavailable' }> {
  if (value === null) return { status: 'ok', records: [], raw: null };
  if (value.length > 8_000_000 || !value.trimStart().startsWith('['))
    return { status: 'invalid', raw: value };
  try {
    const records = parseRecordImport(value);
    if (new Set(records.map((record) => record.id)).size !== records.length)
      return { status: 'invalid', raw: value };
    return { status: 'ok', records, raw: value };
  } catch {
    return { status: 'invalid', raw: value };
  }
}
export function createRecord(title: string, tool: string, data: unknown): SavedRecord {
  return {
    id: crypto.randomUUID(),
    title: title.slice(0, 200),
    tool,
    createdAt: new Date().toISOString(),
    data: JSON.parse(JSON.stringify(data)),
  };
}
export function readRecords(): RecordsReadResult {
  try {
    return parseRecords(localStorage.getItem(STORAGE_KEY));
  } catch {
    return { status: 'unavailable' };
  }
}
export function writeRecords(records: SavedRecord[]): void {
  // Check again at the write boundary, including callers outside the main save flow.
  const current = readRecords();
  if (current.status !== 'ok') throw new Error('现有记录无法完整读取，已停止写入以保护原始数据。');
  const raw = JSON.stringify(records);
  if (parseRecords(raw).status !== 'ok') throw new Error('记录格式或大小超出保存范围，尚未写入本机。');
  localStorage.setItem(STORAGE_KEY, raw);
}
export function readBookmarks(): string[] {
  try {
    const p: unknown = JSON.parse(localStorage.getItem(BOOKMARK_KEY) || '[]');
    return Array.isArray(p) ? p.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
export function downloadJson(filename: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
