import { toolDefinitions } from '../data/tools';
import { dateInDailyZone } from '../engine/daily';
import { readHexagram, TRIGRAMS } from '../engine/divination';
import { READING_FOCUSES } from '../engine/interpretation';
import { getTarotSpread, resolveTarotCards } from '../engine/tarot-spreads';
import { TAROT_DECK } from '../engine/western';
import { DAILY_ENTRIES_KEY, parseDailyEntries, validDailyDate, type DayEntry } from './daily';
import { DECISION_KEY, decisionStoreNeedsRecovery, parseDecisions, type DecisionNote } from './decisions';
import { parseRecords, STORAGE_KEY, type SavedRecord } from './storage';

export const FEEDBACK_KEY = 'arcanaverse.feedback.v1';
export const FOLLOW_UP_LIMIT = 2000;
export const RATINGS = {
  helpful: '有帮助',
  partial: '部分有帮助',
  unhelpful: '没有帮助',
  uncertain: '还不确定',
} as const;
export type FeedbackDraft = {
  rating: keyof typeof RATINGS | null;
  followUp: string;
  actionDone: boolean;
};
export type Feedback = FeedbackDraft & {
  target: string;
  updatedAt: string;
  readingKey?: string;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const recordTarget = /^record:[a-zA-Z0-9][a-zA-Z0-9._:-]{0,199}$/;
const dayTarget = (target: string) => target.startsWith('day:') && validDailyDate(target.slice(4));

function validFeedback(item: unknown): item is Feedback {
  if (!isObject(item) || typeof item.target !== 'string') return false;
  const { target, rating, actionDone, followUp, updatedAt, readingKey } = item;
  const daily = dayTarget(target);
  return (
    (daily
      ? typeof readingKey === 'string' && /^[a-f0-9]{16}$/.test(readingKey)
      : recordTarget.test(target)) &&
    Object.keys(item).length === (daily ? 6 : 5) &&
    (rating === null || (typeof rating === 'string' && Object.hasOwn(RATINGS, rating))) &&
    typeof actionDone === 'boolean' &&
    typeof followUp === 'string' &&
    followUp.length <= FOLLOW_UP_LIMIT &&
    (rating !== null || actionDone || !!followUp.trim()) &&
    typeof updatedAt === 'string' &&
    updatedAt.length === 24 &&
    Number.isFinite(Date.parse(updatedAt)) &&
    new Date(updatedAt).toISOString() === updatedAt
  );
}

/** Used for both backup import and local writes. Never repair, filter or truncate a damaged store. */
export function parseFeedback(raw: string | null): Feedback[] {
  if (raw === null) return [];
  if (raw.length > 1_200_000) throw new Error('反馈数据超过容量上限。');
  let items: unknown;
  try {
    items = JSON.parse(raw);
  } catch {
    throw new Error('无法读取反馈数据。');
  }
  if (!Array.isArray(items) || items.length > 500) throw new Error('反馈须为数组，最多保存 500 条。');
  if (!items.every(validFeedback) || new Set(items.map((item) => item.target)).size !== items.length)
    throw new Error('反馈格式有误或指向同一条记录。');
  return items;
}

// A local change detector, not an authenticity check. Journal text and updatedAt may change
// without changing a reading. Do not duplicate birth data or questions in the feedback store.
function readingKeyFor(entry: DayEntry): string {
  const snapshot = JSON.stringify(entry.methodReading ?? [entry.reading ?? null, entry.cardId]);
  let left = 0x811c9dc5,
    right = 0x9e3779b9;
  for (let i = 0; i < snapshot.length; i++) {
    left = Math.imul(left ^ snapshot.charCodeAt(i), 0x01000193);
    right = Math.imul(right ^ snapshot.charCodeAt(i), 0x5bd1e995);
  }
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return hex(left) + hex(right);
}

export type StoreFailure =
  { status: 'invalid'; key: string; raw: string } | { status: 'unavailable'; key: string };
function readStore<T>(
  key: string,
  parse: (raw: string | null) => T,
): StoreFailure | { status: 'ok'; data: T } {
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return { status: 'unavailable', key };
  }
  try {
    if (raw === '') throw new Error();
    return { status: 'ok', data: parse(raw) };
  } catch {
    return { status: 'invalid', key, raw: raw ?? '' };
  }
}

function savedRecords(raw: string | null) {
  const result = parseRecords(raw);
  if (result.status !== 'ok') throw new Error();
  return result.records;
}

export type FeedbackState =
  | StoreFailure
  | { status: 'missing' }
  | {
      status: 'ok';
      saved?: Feedback;
      readingKey?: string;
    };

export function readFeedbackFor(target: string): FeedbackState {
  const result = readStore(FEEDBACK_KEY, parseFeedback);
  if (result.status !== 'ok') return result;
  const saved = result.data.find((item) => item.target === target);
  // Record cards are already rendered from validated records. Don't reparse the full collection per card.
  if (recordTarget.test(target)) return { status: 'ok', saved };
  if (!dayTarget(target)) return { status: 'missing' };
  const days = readStore(DAILY_ENTRIES_KEY, parseDailyEntries);
  if (days.status !== 'ok') return days;
  const day = days.data.find((entry) => entry.date === target.slice(4));
  return day ? { status: 'ok', saved, readingKey: readingKeyFor(day) } : { status: 'missing' };
}

/** Merge unrelated edits, while refusing to replace a newer edit or a different reading at the same date. */
export function saveFeedback(
  target: string,
  draft: FeedbackDraft | null,
  expected: Feedback | undefined,
  readingKey?: string,
): Feedback | undefined {
  if (draft) {
    if (dayTarget(target)) {
      const days = readStore(DAILY_ENTRIES_KEY, parseDailyEntries);
      const entry = days.status === 'ok' && days.data.find((day) => day.date === target.slice(4));
      if (!entry || readingKeyFor(entry) !== readingKey || (expected && expected.readingKey !== readingKey))
        throw new Error('这一天的测算已更换或无法读取，请重新查看已保存的记录。');
    } else {
      const records = readStore(STORAGE_KEY, savedRecords);
      if (
        !recordTarget.test(target) ||
        records.status !== 'ok' ||
        !records.data.some((r) => r.id === target.slice(7))
      )
        throw new Error('找不到这条已保存的探索，请重新查看记录。');
    }
  }
  const result = readStore(FEEDBACK_KEY, parseFeedback);
  if (result.status !== 'ok') throw new Error('无法完整读取现有反馈，已停止写入。');
  const current = result.data.find((item) => item.target === target);
  if ((!draft && !current) || JSON.stringify(current) !== JSON.stringify(expected))
    throw new Error('这条反馈已在其他页面更改，请先重新读取。');
  const next = result.data.filter((item) => item.target !== target);
  const saved = draft
    ? { ...draft, target, updatedAt: new Date().toISOString(), ...(readingKey ? { readingKey } : {}) }
    : undefined;
  if (saved) next.unshift(saved);
  const raw = JSON.stringify(next);
  parseFeedback(raw);
  try {
    localStorage.setItem(FEEDBACK_KEY, raw);
  } catch {
    throw new Error('写入失败，请检查浏览器的存储权限和可用空间。');
  }
  return saved;
}
export type ReviewData = {
  records: SavedRecord[];
  days: DayEntry[];
  decisions: DecisionNote[];
  feedback: Feedback[];
};

/** Only explicit saves participate. A partially readable collection cannot establish an honest total. */
export function readReviewData(): StoreFailure | { status: 'ok'; data: ReviewData } {
  const records = readStore(STORAGE_KEY, savedRecords);
  if (records.status !== 'ok') return records;
  const days = readStore(DAILY_ENTRIES_KEY, parseDailyEntries);
  if (days.status !== 'ok') return days;
  const decisions = readStore(DECISION_KEY, (raw) => {
    if (decisionStoreNeedsRecovery(raw)) throw new Error();
    const notes = parseDecisions(raw);
    if (new Set(notes.map((note) => note.id)).size !== notes.length) throw new Error();
    return notes;
  });
  if (decisions.status !== 'ok') return decisions;
  const feedback = readStore(FEEDBACK_KEY, parseFeedback);
  if (feedback.status !== 'ok') return feedback;
  return {
    status: 'ok',
    data: { records: records.data, days: days.data, decisions: decisions.data, feedback: feedback.data },
  };
}

export type Frequency = { id: string; label: string; count: number };
type CardCount = Frequency & { upright: number; reversed: number };
export type JournalItem = {
  target: string;
  date: string;
  title: string;
  source: string;
  href: string;
  action: string;
  reflection: string;
  feedback?: Feedback;
  needsFollowUp: boolean;
  pendingAction: boolean;
};

const toolTitles = new Map<string, string>(toolDefinitions.map((tool) => [tool.id, tool.title]));
const hexagrams = TRIGRAMS.flatMap((upper) =>
  TRIGRAMS.map((lower) => readHexagram([...lower.bits, ...upper.bits])),
);

function savedHexagram(raw: Record<string, unknown>) {
  const original = raw.original;
  if (!isObject(original)) return;
  const hex = hexagrams.find((item) => item.name === original.name || item.number === original.number);
  if (
    !hex ||
    (original.number !== undefined && original.number !== hex.number) ||
    (original.name !== undefined && original.name !== hex.name)
  )
    return;
  if (
    raw.cast !== undefined &&
    (!Array.isArray(raw.cast) ||
      raw.cast.length !== 6 ||
      !raw.cast.every((n, i) => [6, 7, 8, 9].includes(n) && n % 2 === hex.lines[i]))
  )
    return;
  return hex;
}

function savedCards(raw: Record<string, unknown>) {
  if (!Array.isArray(raw.cards)) return;
  const spread = getTarotSpread(raw.spreadId, raw.cards.length);
  if (!spread || (raw.allowReversed !== undefined && typeof raw.allowReversed !== 'boolean')) return;
  try {
    return resolveTarotCards(raw.cards, spread.id, raw.allowReversed ?? true);
  } catch {
    // A missing orientation, repeated card or unknown ID invalidates the entire spread.
    return;
  }
}

function increment(counts: Map<string, Frequency>, id: string, label: string) {
  const row = counts.get(id) ?? { id, label, count: 0 };
  row.count++;
  counts.set(id, row);
}
function ranked<T extends Frequency>(counts: Map<string, T>) {
  return [...counts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'zh-CN'));
}

function frequencies() {
  const tools = new Map<string, Frequency>();
  const focuses = new Map<string, Frequency>();
  const cards = new Map<string, CardCount>();
  const originals = new Map<string, Frequency>();
  let reversed = 0,
    upright = 0,
    skipped = 0;
  function add(tool: string, data: unknown) {
    const raw = isObject(data) ? data : {};
    increment(tools, tool, toolTitles.get(tool) ?? (tool === 'legacy' ? '旧版流日' : tool));
    const focus = READING_FOCUSES.find((item) => item.id === raw.focus);
    if (focus) increment(focuses, focus.id, focus.label);
    if (tool === 'tarot') {
      const draw = savedCards(raw);
      if (!draw) {
        skipped++;
        return;
      }
      for (const card of draw) {
        const row = cards.get(card.id) ?? {
          id: card.id,
          label: card.name,
          count: 0,
          upright: 0,
          reversed: 0,
        };
        row.count++;
        if (card.reversed) {
          row.reversed++;
          reversed++;
        } else {
          row.upright++;
          upright++;
        }
        cards.set(card.id, row);
      }
    } else if (['iching', 'liuyao', 'meihua'].includes(tool)) {
      const hex = savedHexagram(raw);
      if (hex) increment(originals, String(hex.number), hex.name);
      else skipped++;
    }
  }
  return {
    add,
    result: () => ({
      tools: ranked(tools),
      focuses: ranked(focuses),
      cards: ranked(cards),
      hexagrams: ranked(originals),
      reversed,
      upright,
      skipped,
    }),
  };
}

/** Feedback belongs to the month of its source, even when the follow-up was written much later. */
export function monthlyReview(data: ReviewData, month: string, today = dateInDailyZone()) {
  if (!validDailyDate(`${month}-01`) || !validDailyDate(today)) throw new Error('请选择有效的回顾月份。');
  const inMonth = (date: string) => date.slice(0, 7) === month && date <= today;
  const feedback = new Map(data.feedback.map((item) => [item.target, item]));
  const matched = new Set<string>();
  const stats = frequencies();
  const items: JournalItem[] = [];
  let recordCount = 0,
    dayCount = 0;
  function append(item: Omit<JournalItem, 'needsFollowUp' | 'pendingAction'>) {
    items.push({
      ...item,
      needsFollowUp: !item.reflection.trim() && !item.feedback?.followUp.trim(),
      pendingAction: !!item.action.trim() && !item.feedback?.actionDone && !item.feedback?.followUp.trim(),
    });
  }
  for (const record of data.records) {
    const target = `record:${record.id}`;
    matched.add(target);
    const date = dateInDailyZone(new Date(record.createdAt));
    if (!inMonth(date)) continue;
    recordCount++;
    stats.add(record.tool, record.data);
    append({
      target,
      date,
      title: record.title,
      source: toolTitles.get(record.tool) ?? record.tool,
      href: `#/records?record=${encodeURIComponent(record.id)}`,
      action: '',
      reflection: '',
      feedback: feedback.get(target),
    });
  }
  for (const day of data.days) {
    const target = `day:${day.date}`;
    const saved = feedback.get(target);
    if (saved && saved.readingKey === readingKeyFor(day)) matched.add(target);
    if (!inMonth(day.date)) continue;
    dayCount++;
    const reading = day.methodReading;
    if (reading) stats.add(reading.method, reading.raw);
    else {
      if (day.reading) stats.add('legacy', day.reading);
      // The retired daily single-card feature explicitly drew upright only (see TodayPage).
      if (day.cardId) stats.add('tarot', { cards: [{ id: day.cardId, reversed: false }] });
    }
    const card = TAROT_DECK.find((item) => item.id === day.cardId);
    append({
      target,
      date: day.date,
      source: '每日记录',
      href: `#/today?date=${day.date}`,
      title:
        reading?.title ?? day.reading?.title ?? (card ? `每日一牌 · ${card.name}` : '这一天的行动与回顾'),
      action: day.action,
      reflection: day.reflection,
      feedback: matched.has(target) ? saved : undefined,
    });
  }
  items.sort((a, b) => b.date.localeCompare(a.date));
  const ratings = { helpful: 0, partial: 0, unhelpful: 0, uncertain: 0 };
  for (const item of items) if (item.feedback?.rating) ratings[item.feedback.rating]++;
  const decisions = data.decisions.filter((note) =>
    note.reviewDate
      ? note.reviewDate.slice(0, 7) === month
      : inMonth(dateInDailyZone(new Date(note.createdAt))),
  );
  const pendingDecisions = decisions
    .filter((note) => note.status === 'open')
    .sort((a, b) => (a.reviewDate || '9999-12-31').localeCompare(b.reviewDate || '9999-12-31'));
  return {
    items,
    recordCount,
    dayCount,
    ratings,
    ...stats.result(),
    feedbackCount: items.filter((item) => item.feedback).length,
    plannedActions: items.filter((item) => item.action.trim()).length,
    completedActions: items.filter((item) => item.feedback?.actionDone).length,
    pendingDecisions,
    reviewedDecisions: decisions.length - pendingDecisions.length,
    detached: data.feedback.filter((item) => !matched.has(item.target)),
  };
}
