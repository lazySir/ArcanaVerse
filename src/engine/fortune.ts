import { FORTUNE_THEMES } from '../data/fortune-content';
import { dailyInsight } from './daily';

export const FORTUNE_VERSION = 'fortune-2026.12.12-v1';

export type FortuneReading = {
  version: string;
  date: string;
  birthDate: string;
  headline: string;
  verdict: string;
  suitable: string[];
  avoid: string[];
  domains: { work: string; relationships: string; money: string };
  upcoming: { date: string; title: string; detail: string; god: string; evidence: string }[];
  evidence: string[];
  periodEnd: string;
};

const DAY_MS = 86_400_000;
const LAST_DAY = Date.UTC(2099, 11, 31);

/**
 * Daily symbolic conclusions use the same birth/day-stem relation as dailyInsight.
 * The seven-day scan supplies dates and evidence; it does not predict actual events.
 */
export function dailyFortune(date: string, birthDate?: string): FortuneReading | null {
  const current = dailyInsight(date, birthDate);
  if (!current.personal || !birthDate) return null;
  const theme = FORTUNE_THEMES[current.personal.god];
  if (!theme) throw new Error('无法匹配今日解读主题。');
  const start = Date.parse(date + 'T00:00:00Z');
  const end = Math.min(start + 6 * DAY_MS, LAST_DAY);
  const upcoming: FortuneReading['upcoming'] = [];
  const evidence: string[] = [];
  const shown = new Set<string>();

  for (let day = start; day <= end; day += DAY_MS) {
    const nextDate = new Date(day).toISOString().slice(0, 10);
    const personal = day === start ? current.personal : dailyInsight(nextDate, birthDate).personal;
    if (!personal) throw new Error('无法读取流日依据。');
    const nextTheme = FORTUNE_THEMES[personal.god];
    if (!nextTheme) throw new Error('无法匹配近期解读主题。');
    evidence.push(personal.evidence);
    if (upcoming.length < 3 && !shown.has(personal.god)) {
      shown.add(personal.god);
      upcoming.push({
        date: nextDate,
        title: nextTheme.signal.title,
        detail: nextTheme.signal.detail,
        god: personal.god,
        evidence: personal.evidence,
      });
    }
  }

  return {
    version: FORTUNE_VERSION,
    date,
    birthDate,
    headline: theme.headline,
    verdict: theme.verdict,
    suitable: [...theme.suitable],
    avoid: [...theme.avoid],
    domains: { ...theme.domains },
    upcoming,
    evidence,
    periodEnd: new Date(end).toISOString().slice(0, 10),
  };
}
