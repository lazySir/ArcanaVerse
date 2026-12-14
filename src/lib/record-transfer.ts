import type { SavedRecord } from './storage';

export const MAX_RECORDS = 200;
const MAX_TEXT_LENGTH = 8_000_000;
export type RecordImportPlan = {
  records: SavedRecord[];
  added: number;
  duplicates: number;
  conflicts: number;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validTimestamp(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.exec(
    value,
  );
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const [, year, month, day, hour, minute, second] = match.map(Number);
  const calendarDate = new Date(0);
  calendarDate.setUTCFullYear(year, month - 1, day);
  return (
    calendarDate.getUTCFullYear() === year &&
    calendarDate.getUTCMonth() === month - 1 &&
    calendarDate.getUTCDate() === day &&
    hour < 24 &&
    minute < 60 &&
    second < 60
  );
}

function validRecord(value: unknown): value is SavedRecord {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,199}$/.test(value.id) &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0 &&
    value.title.length <= 200 &&
    typeof value.tool === 'string' &&
    /^[a-z][a-z0-9-]{0,79}$/.test(value.tool) &&
    validTimestamp(value.createdAt) &&
    Object.hasOwn(value, 'data')
  );
}

/** Reads exploration-record exports or the raw local array; no interpretation is recomputed. */
export function parseRecordImport(text: string): SavedRecord[] {
  if (text.length > MAX_TEXT_LENGTH)
    throw new Error('备份文件过大，超过读取上限。请选择小于 8 MB 的记录文件。');
  let value: unknown;
  try {
    value = JSON.parse(text, (_key, item: unknown) => {
      if (typeof item === 'number' && !Number.isFinite(item)) throw new Error('无效数值');
      return item;
    });
  } catch {
    throw new Error('无法读取 JSON 文件，请选择 ArcanaVerse 导出的探索记录。');
  }
  let records: unknown[];
  if (Array.isArray(value)) {
    records = value;
  } else if (isObject(value) && Object.hasOwn(value, 'records')) {
    if (value.version !== 1) throw new Error('无法识别此备份版本，请选择版本 1 的探索记录文件。');
    if (!Array.isArray(value.records)) throw new Error('备份中的探索记录格式无效。');
    records = value.records;
  } else if (validRecord(value)) {
    records = [value];
  } else {
    throw new Error('不是可识别的探索记录备份，请选择单条记录或全部记录的导出文件。');
  }
  if (records.length > MAX_RECORDS) throw new Error('备份超过 200 条记录上限，请分批整理后再导入。');
  if (!records.every(validRecord)) throw new Error('备份中有记录缺失或格式损坏，整份文件未导入。');
  return records;
}

/** Compares JSON values without depending on object key order or recursive depth. */
export function sameSnapshot(left: unknown, right: unknown): boolean {
  const pending: [unknown, unknown][] = [[left, right]];
  while (pending.length) {
    const [a, b] = pending.pop()!;
    if (a === b) continue;
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      for (let index = 0; index < a.length; index++) pending.push([a[index], b[index]]);
    } else if (isObject(a) && isObject(b)) {
      const keys = Object.keys(a);
      if (keys.length !== Object.keys(b).length) return false;
      for (const key of keys) {
        if (!Object.hasOwn(b, key)) return false;
        pending.push([a[key], b[key]]);
      }
    } else return false;
  }
  return true;
}

function serializedRecordsLength(records: SavedRecord[]): number {
  try {
    return JSON.stringify(records).length;
  } catch {
    throw new Error('记录内容过于复杂，无法安全保存。请使用原始导出文件留存。');
  }
}

/** Keeps local snapshots on conflicts and refuses overflow rather than evicting records. */
export function planRecordImport(current: SavedRecord[], incoming: SavedRecord[]): RecordImportPlan {
  const records = [...current];
  const byId = new Map(current.map((record) => [record.id, record]));
  let added = 0,
    duplicates = 0,
    conflicts = 0;
  for (const record of incoming) {
    const existing = byId.get(record.id);
    if (existing) {
      if (sameSnapshot(existing, record)) duplicates++;
      else conflicts++;
    } else {
      records.push(record);
      byId.set(record.id, record);
      added++;
    }
  }
  if (records.length > MAX_RECORDS)
    throw new Error('合并后超过 200 条记录上限，请先导出并删除部分本机记录，再重新导入。');
  if (serializedRecordsLength(records) > MAX_TEXT_LENGTH)
    throw new Error('合并后的记录过大，超过本机读取上限。请先导出并删除部分本机记录，再重新导入。');
  records.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return { records, added, duplicates, conflicts };
}
