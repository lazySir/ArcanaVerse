import { snapshotKey } from './snapshot-key';
import { validDailyDate } from './daily-date';
import { TAROT_DECK } from '../engine/western';
import type { MethodDailyReading } from '../engine/method-daily';
import { parseMethodSnapshot } from './method-snapshot';

export { validDailyDate };

export const DAILY_PROFILE_KEY = 'arcanaverse.daily-profile.v1';
export const DAILY_ENTRIES_KEY = 'arcanaverse.daily-entries.v1';
export const DAILY_DRAFT_KEY = 'arcanaverse.daily-draft.v1';
export type DayEntry = {
  date: string;
  cardId: string;
  action: string;
  reflection: string;
  updatedAt: string;
  methodReading?: MethodDailyReading;
  reading?: {
    version: string;
    birthDate: string;
    dayMaster: string;
    god: string;
    title: string;
    focus: string;
    conclusion?: {
      verdict: string;
      suitable: string[];
      avoid: string[];
    };
  };
};
function isConclusionList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= 8 &&
    value.every((item) => typeof item === 'string' && item.trim().length > 0 && item.length <= 80)
  );
}

export function parseDailyProfile(raw: string | null): string | undefined {
  if (!raw || raw.length > 1000) return undefined;
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && 'birthDate' in value && validDailyDate(value.birthDate)
      ? value.birthDate
      : undefined;
  } catch {
    return undefined;
  }
}
export function emptyDay(date: string): DayEntry {
  return { date, cardId: '', action: '', reflection: '', updatedAt: new Date().toISOString() };
}
export function parseDayEntry(value: unknown): DayEntry | null {
  if (!value || typeof value !== 'object') return null;
  const entry = value as Record<string, unknown>;
  const methodReading =
    entry.methodReading === undefined ? undefined : parseMethodSnapshot(entry.methodReading);
  if (entry.methodReading !== undefined && (!methodReading || methodReading.date !== entry.date)) return null;
  let reading: DayEntry['reading'];
  if (entry.reading !== undefined) {
    if (!entry.reading || typeof entry.reading !== 'object') return null;
    const saved = entry.reading as Record<string, unknown>;
    if (
      !['version', 'birthDate', 'dayMaster', 'god', 'title', 'focus'].every(
        (key) =>
          typeof saved[key] === 'string' &&
          (saved[key] as string).length > 0 &&
          (saved[key] as string).length < 200,
      ) ||
      !validDailyDate(saved.birthDate) ||
      !/^[甲乙丙丁戊己庚辛壬癸]$/.test(saved.dayMaster as string) ||
      !['比肩', '劫财', '食神', '伤官', '正财', '偏财', '正官', '七杀', '正印', '偏印'].includes(
        saved.god as string,
      ) ||
      !['work', 'relationships', 'money'].includes(saved.focus as string)
    )
      return null;
    let conclusion: NonNullable<DayEntry['reading']>['conclusion'];
    if (saved.conclusion !== undefined) {
      if (!saved.conclusion || typeof saved.conclusion !== 'object' || Array.isArray(saved.conclusion))
        return null;
      const snapshot = saved.conclusion as Record<string, unknown>;
      if (
        typeof snapshot.verdict !== 'string' ||
        snapshot.verdict.trim().length === 0 ||
        snapshot.verdict.length > 1200 ||
        !isConclusionList(snapshot.suitable) ||
        !isConclusionList(snapshot.avoid)
      )
        return null;
      conclusion = {
        verdict: snapshot.verdict,
        suitable: [...snapshot.suitable],
        avoid: [...snapshot.avoid],
      };
    }
    reading = {
      version: saved.version as string,
      birthDate: saved.birthDate,
      dayMaster: saved.dayMaster as string,
      god: saved.god as string,
      title: saved.title as string,
      focus: saved.focus as string,
      ...(conclusion ? { conclusion } : {}),
    };
  }
  if (
    !validDailyDate(entry.date) ||
    typeof entry.cardId !== 'string' ||
    (entry.cardId !== '' && !TAROT_DECK.some((card) => card.id === entry.cardId)) ||
    typeof entry.action !== 'string' ||
    entry.action.length > 1200 ||
    typeof entry.reflection !== 'string' ||
    entry.reflection.length > 2000 ||
    typeof entry.updatedAt !== 'string' ||
    !Number.isFinite(Date.parse(entry.updatedAt))
  )
    return null;
  return {
    date: entry.date,
    cardId: entry.cardId,
    action: entry.action,
    reflection: entry.reflection,
    updatedAt: entry.updatedAt,
    ...(methodReading ? { methodReading } : {}),
    ...(reading ? { reading } : {}),
  };
}
export type DailyDraft = DayEntry & { baseVersion?: string | null };

export function dayVersion(day?: DayEntry) {
  return day ? snapshotKey(JSON.stringify(parseDayEntry(day))) : null;
}

export function parseDailyEntries(raw: string | null): DayEntry[] {
  return parseCollection(raw, false);
}
export function parseDailyDrafts(raw: string | null): DailyDraft[] {
  return parseCollection(raw, true);
}
function parseCollection(raw: string | null, drafts: boolean): DailyDraft[] {
  if (raw === null) return [];
  if (raw.length > 500_000) throw new Error('今日记录超过读取上限，原数据已保留。请先导出原数据。');
  let values: unknown;
  try {
    values = JSON.parse(raw);
  } catch {
    throw new Error('今日记录格式损坏，原数据已保留。请先导出原数据。');
  }
  if (!Array.isArray(values) || values.length > 60)
    throw new Error('今日记录格式无法识别，原数据已保留。请先导出原数据。');
  const entries = values.map((value) => {
    const entry = parseDayEntry(value);
    if (!entry || !drafts || value.baseVersion === undefined) return entry;
    const base: unknown = value.baseVersion;
    if (base !== null && (typeof base !== 'string' || !/^[a-f0-9]{16}$/.test(base))) return null;
    return { ...entry, baseVersion: base };
  });
  if (entries.some((entry) => !entry) || new Set(entries.map((entry) => entry!.date)).size !== entries.length)
    throw new Error('部分今日记录无法读取，原数据已保留。请先导出原数据。');
  return entries as DailyDraft[];
}
export function upsertDay(entries: DayEntry[], entry: DayEntry): DayEntry[] {
  if (!parseDayEntry(entry)) throw new Error('今日记录包含无效内容。');
  const existing = entries.some((item) => item.date === entry.date);
  if (!existing && entries.length >= 60) throw new Error('已保存60天，请先导出并删除旧记录再继续。');
  const next = [entry, ...entries.filter((item) => item.date !== entry.date)].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  if (JSON.stringify(next).length > 500_000)
    throw new Error('今日记录已达容量上限，请先导出并删除旧记录再继续。');
  return next;
}
