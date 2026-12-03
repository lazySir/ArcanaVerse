export type SavedRecord = { id: string; title: string; tool: string; createdAt: string; data: unknown };
export const STORAGE_KEY = 'arcanaverse.records.v1';
export const BOOKMARK_KEY = 'arcanaverse.bookmarks.v1';

export function parseRecords(value: string | null): SavedRecord[] {
  if (!value || value.length > 8_000_000) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((r): r is SavedRecord =>
        Boolean(
          r &&
          typeof r === 'object' &&
          typeof r.id === 'string' &&
          typeof r.title === 'string' &&
          typeof r.tool === 'string' &&
          typeof r.createdAt === 'string' &&
          Number.isFinite(Date.parse(r.createdAt)) &&
          'data' in r,
        ),
      )
      .slice(0, 200);
  } catch {
    return [];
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
export function readRecords(): SavedRecord[] {
  try {
    return parseRecords(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}
export function writeRecords(records: SavedRecord[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, 200)));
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
