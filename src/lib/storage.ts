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
export type BookmarksReadResult =
  { status: 'ok'; bookmarks: string[] } | { status: 'invalid'; raw: string } | { status: 'unavailable' };

/** The library and the vault must agree on what is safe to round-trip, including legacy IDs. */
export function parseBookmarks(raw: string | null): string[] {
  if (raw === null) return [];
  if (raw.length > 200_000) throw new Error('收藏数据超过容量上限。');
  const items: unknown = JSON.parse(raw);
  if (
    !Array.isArray(items) ||
    items.length > 1000 ||
    !items.every((id) => typeof id === 'string' && /^[a-zA-Z0-9][\w.:-]{0,199}$/.test(id)) ||
    new Set(items).size !== items.length
  )
    throw new Error('收藏列表格式异常、编号重复或超过上限。');
  return items;
}

export function readBookmarks(): BookmarksReadResult {
  let raw: string | null;
  try {
    raw = localStorage.getItem(BOOKMARK_KEY);
  } catch {
    return { status: 'unavailable' };
  }
  try {
    return { status: 'ok', bookmarks: parseBookmarks(raw) };
  } catch {
    return { status: 'invalid', raw: raw! };
  }
}

// Apply the action shown on the button to the freshest list. A second add must never undo the first.
export function setBookmark(id: string, saved: boolean): string[] {
  const current = readBookmarks();
  if (current.status !== 'ok') throw new Error('无法完整读取知识收藏，已暂停写入。');
  const ids = current.bookmarks;
  if (ids.includes(id) === saved) return ids;
  const next = saved ? [...ids, id] : ids.filter((entry) => entry !== id);
  const raw = JSON.stringify(next);
  parseBookmarks(raw);
  localStorage.setItem(BOOKMARK_KEY, raw);
  return next;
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
