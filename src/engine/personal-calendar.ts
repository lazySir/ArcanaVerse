import { LunarUtil, Solar } from 'lunar-typescript';
import { FORTUNE_THEMES } from '../data/fortune-content';
import { validDailyDate } from '../lib/daily';
import { profileTime, type LifeEvent, type Profile } from '../lib/profiles';
import { calculateBazi, calculateCalendar, type BaziResult, type BaziYear } from './chinese';
import { baziReadingForDate } from './method-daily';

export const FIRST_DATE = '1901-01-01';
export const LAST_DATE = '2099-12-31';
export const EVENT_LIMIT = 120;
export const TITLE_LIMIT = 120;
export type CalendarView = 'week' | 'month';

export function personalChart(profile: Profile) {
  const { pillarInput, calendarInput } = profileTime(profile);
  return calculateBazi({
    ...pillarInput,
    calendarInput,
    daySect: profile.daySect,
    luckSect: profile.luckSect,
    // The daily view uses only pillars. Like baziDaily, satisfy the shared API
    // without treating this fallback as a supplied direction on the timeline.
    gender: profile.gender ?? 'male',
  });
}

function requireDate(date: string) {
  if (!validDailyDate(date)) throw new Error('请选择 1901–2099 年的有效公历日期。');
}

function noon(date: string) {
  requireDate(date);
  const [year, month, day] = date.split('-').map(Number);
  return Solar.fromYmdHms(year, month, day, 12, 0, 0);
}

export function stemGod(master: string, stem: string) {
  const god = LunarUtil.SHI_SHEN[master + stem];
  if (!god) throw new Error('无法读取天干与日主的关系。');
  return god === '偏官' ? '七杀' : god;
}

const isoDay = (day: Date) => day.toISOString().slice(0, 10);
const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

export function calendarStep(date: string, unit: CalendarView | 'day', direction: -1 | 1) {
  requireDate(date);
  const [year, month, day] = date.split('-').map(Number);
  if (unit === 'month') {
    const target = month + direction;
    const next = isoDay(new Date(Date.UTC(year, target - 1, Math.min(day, daysInMonth(year, target)))));
    return validDailyDate(next) ? next : date;
  }
  const next = isoDay(new Date(Date.UTC(year, month - 1, day + direction * (unit === 'week' ? 7 : 1))));
  return next < FIRST_DATE ? FIRST_DATE : next > LAST_DATE ? LAST_DATE : next;
}

/** Cheap calendar cells only. Build one full reading on selection, never 31 per page. */
export function calendarDays(anchor: string, view: CalendarView, natal: BaziResult) {
  requireDate(anchor);
  const [year, month, day] = anchor.split('-').map(Number);
  const start = view === 'month' ? 1 : anchor > '2099-12-25' ? 25 : day;
  const length = view === 'month' ? daysInMonth(year, month) : 7;
  return Array.from({ length }, (_, i) => {
    const date = isoDay(new Date(Date.UTC(year, month - 1, start + i)));
    const solar = noon(date);
    const lunar = solar.getLunar();
    const ganzhi = lunar.getDayInGanZhi();
    return {
      date,
      weekday: solar.getWeek(),
      ganzhi,
      term: lunar.getJieQi(),
      lunarDay: lunar.getDay() === 1 ? `${lunar.getMonthInChinese()}月` : lunar.getDayInChinese(),
      god: date < natal.calendar.input.date ? null : stemGod(natal.dayMaster, ganzhi[0]),
    };
  });
}

export function dayDetails(date: string, natal: BaziResult) {
  const calendar = calculateCalendar({ date, time: '12:00' });
  if (date < natal.calendar.input.date) return { calendar, reading: null, domains: null };
  const reading = baziReadingForDate(date, natal);
  const god = stemGod(natal.dayMaster, calendar.dayGanzhi[0]);
  return { calendar, reading, domains: { ...FORTUNE_THEMES[god].domains } };
}

/** A civil day has two separate Zi spans. Preserve the library's late-Zi stem. */
export function doubleHours(date: string, master?: string) {
  type Span = { start: string; end: string; ganzhi: string; god: string | null };
  const grouped = new Map<string, Span[]>();
  for (const hour of noon(date).getLunar().getTimes()) {
    const spans = grouped.get(hour.getZhi()) ?? [];
    spans.push({
      start: hour.getMinHm(),
      end: hour.getMaxHm(),
      ganzhi: hour.getGanZhi(),
      god: master ? stemGod(master, hour.getGan()) : null,
    });
    grouped.set(hour.getZhi(), spans);
  }
  return Array.from(grouped, ([branch, spans]) => ({ branch, spans }));
}

export function visibleDecades(natal: BaziResult) {
  return natal.luck.decades.flatMap((decade) => {
    const years = decade.years.filter(({ year }) => year >= 1901 && year <= 2099);
    const last = years.at(-1);
    if (!last) return [];
    return [{ ...decade, years, endYear: last.year, endAge: last.age }];
  });
}

// The engine returns LiuYue in Yin-to-Chou order. Read boundaries from its
// own UTC+8 term tables, including the following civil year's Xiao Han.
const JIE = ['立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪', '小寒'];
function yearTerms(year: number) {
  return calculateCalendar({ date: `${year}-07-01`, time: '12:00' }).terms;
}

export function solarMonths({ year, months }: BaziYear) {
  const current = yearTerms(year);
  const next = year < 2099 ? yearTerms(year + 1) : [];
  const boundaries = [...JIE, '立春'].slice(0, next.length ? 13 : 11).map((name, index) => {
    const term = (index < 11 ? current : next).find((t) => t.name === name);
    if (!term) throw new Error(`缺少${name}交节时刻。`);
    return term;
  });
  return months.slice(0, boundaries.length).map((month, index) => ({
    ...month,
    term: boundaries[index].name,
    start: boundaries[index].dateTime,
    end: boundaries[index + 1]?.dateTime ?? null,
  }));
}

/** Date-only markers use the same UTC+8 noon as the daily reading. */
export function lifePosition(date: string) {
  const jie = noon(date).getLunar().getPrevJie();
  const term = jie.getName();
  return { year: jie.getSolar().getYear() - (term === '小寒' ? 1 : 0), term };
}

export function upsertLifeEvent(events: LifeEvent[], event: LifeEvent) {
  requireDate(event.date);
  const title = event.title.trim();
  if (!title || title.length > TITLE_LIMIT) throw new Error(`请填写 1–${TITLE_LIMIT} 字的事件标题。`);
  const next = { ...event, title };
  if (events.some((e) => e.id === event.id)) return events.map((e) => (e.id === event.id ? next : e));
  if (events.length >= EVENT_LIMIT)
    throw new Error(`每份档案最多记录 ${EVENT_LIMIT} 条事件，请先删除旧事件。`);
  return [...events, next];
}
