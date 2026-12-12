import { READING_FOCUSES } from '../engine/interpretation';
import type { ReadingFocus } from '../engine/interpretation';
import { validDailyDate } from './daily';
import type { DayEntry } from './daily';

const DAY_MS = 86_400_000;

function utcDay(date: string): number {
  return Date.parse(date + 'T00:00:00.000Z');
}

function isoDate(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

export type WeeklyReview = {
  startDate: string;
  endDate: string;
  daysInPeriod: number;
  recordedDays: number;
  plannedActions: number;
  writtenReflections: number;
  focusCounts: { focus: ReadingFocus; count: number }[];
  entries: DayEntry[];
  prompt: string;
};

/** Counts explicit saved notes only; it never infers moods, outcomes or patterns from free text. */
export function weeklyReview(entries: DayEntry[], anchorDate: string, currentDate: string): WeeklyReview {
  if (!validDailyDate(anchorDate) || !validDailyDate(currentDate))
    throw new Error('周回顾需要有效的公历日期。');

  const anchor = Math.min(utcDay(anchorDate), utcDay(currentDate));
  const weekday = new Date(anchor).getUTCDay();
  const monday = anchor - ((weekday + 6) % 7) * DAY_MS;
  const sunday = monday + 6 * DAY_MS;
  const end = sunday < utcDay(currentDate) ? sunday : anchor;
  const startDate = isoDate(monday);
  const endDate = isoDate(end);
  const periodEntries = entries
    .filter((entry) => entry.date >= startDate && entry.date <= endDate)
    .sort((a, b) => b.date.localeCompare(a.date));
  const counts = new Map<ReadingFocus, number>();
  for (const entry of periodEntries) {
    const selectedFocus = entry.methodReading
      ? entry.methodReading.method === 'tarot'
        ? entry.methodReading.raw.focus
        : undefined
      : entry.reading?.focus;
    const focus = READING_FOCUSES.find((candidate) => candidate.id === selectedFocus)?.id;
    if (focus) counts.set(focus, (counts.get(focus) || 0) + 1);
  }
  const focusCounts = READING_FOCUSES.flatMap((item) =>
    counts.has(item.id) ? [{ focus: item.id, count: counts.get(item.id)! }] : [],
  ).sort((a, b) => b.count - a.count);
  const writtenReflections = periodEntries.filter((entry) => entry.reflection.trim()).length;

  return {
    startDate,
    endDate,
    daysInPeriod: Math.floor((end - monday) / DAY_MS) + 1,
    recordedDays: periodEntries.length,
    plannedActions: periodEntries.filter((entry) => entry.action.trim()).length,
    writtenReflections,
    focusCounts,
    entries: periodEntries,
    prompt:
      periodEntries.length === 0
        ? '从本周一件真实小事开始：你做了什么，实际结果怎样？'
        : writtenReflections === 0
          ? '挑一条已记录的行动，写下实际结果，以及还需要核实的事实。'
          : '回看你写下的实际结果：哪一步确实有帮助？下周想保留或调整什么？',
  };
}
