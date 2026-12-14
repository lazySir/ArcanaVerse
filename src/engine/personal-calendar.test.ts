import { describe, expect, it } from 'vitest';
import { calculateBazi, calculateCalendar } from './chinese';
import type { Profile } from '../lib/profiles';
import {
  calendarDays,
  calendarStep,
  dayDetails,
  doubleHours,
  lifePosition,
  personalChart,
  solarMonths,
  upsertLifeEvent,
  visibleDecades,
} from './personal-calendar';

const profile: Profile = {
  id: 'one',
  name: '一',
  tag: '自己',
  date: '2000-01-01',
  time: '10:00',
  gender: 'male',
  daySect: 2,
  luckSect: 2,
  timeZone: 'Asia/Shanghai',
  longitude: 120,
  latitude: 30,
  clockBasis: 'utc8',
  disambiguation: 'reject',
  city: '杭州',
  events: [],
};
const natal = calculateBazi({ date: profile.date, time: profile.time, gender: 'male' });

describe('personal calendar', () => {
  it('keeps a corrected birth clock separate from the UTC+8 calendar and uses the latter for the birth cutoff', () => {
    const chart = personalChart({
      ...profile,
      time: '00:05',
      longitude: 75,
      clockBasis: 'meanSolar',
      daySect: 1,
      luckSect: 1,
    });
    expect(chart.input).toMatchObject({
      date: '1999-12-31',
      time: '21:05',
      daySect: 1,
      luckSect: 1,
      calendarInput: { date: '2000-01-01', time: '00:05' },
    });
    expect(dayDetails('1999-12-31', chart).reading).toBeNull();
    expect(dayDetails('2000-01-01', chart).reading?.raw.input).toMatchObject({
      date: '1999-12-31',
      calendarInput: chart.input.calendarInput,
    });
    expect(calendarDays('1999-12-31', 'week', chart)[0].god).toBeNull();
  });

  it('uses real birth pillars for domain advice, suitable/avoid and evidence without requiring a luck direction for daily use', () => {
    const chart = personalChart({ ...profile, gender: undefined });
    const days = calendarDays('2024-02-10', 'month', chart);
    expect(days).toHaveLength(29);
    expect(days[0]).toMatchObject({ date: '2024-02-01', weekday: 4 });
    expect(days[3].term).toBe('立春');
    expect(days[9]).toMatchObject({ date: '2024-02-10', ganzhi: '甲辰', god: '七杀' });
    expect(days.at(-1)).toMatchObject({ date: '2024-02-29', ganzhi: '癸亥', god: '正财' });
    const { reading, calendar, domains } = dayDetails(days[9].date, chart);
    expect(calendar.lunar.text).toContain('正月初一');
    expect(reading?.raw.pillars).toEqual(natal.pillars);
    expect(reading?.raw).not.toHaveProperty('luck');
    expect(reading?.evidence.join('')).toMatch(/甲辰日.*七杀/);
    expect(reading?.suitable.length).toBeGreaterThan(1);
    expect(reading?.avoid.length).toBeGreaterThan(1);
    expect(domains).toMatchObject({
      work: expect.any(String),
      relationships: expect.any(String),
      money: expect.any(String),
    });
  });

  it('pages across years and leap days, keeping all seven cells within supported dates', () => {
    expect(calendarDays('2023-12-28', 'week', natal).map((day) => day.date)).toEqual([
      '2023-12-28',
      '2023-12-29',
      '2023-12-30',
      '2023-12-31',
      '2024-01-01',
      '2024-01-02',
      '2024-01-03',
    ]);
    const last = calendarDays('2099-12-31', 'week', natal);
    expect(last).toHaveLength(7);
    expect(last[0].date).toBe('2099-12-25');
    expect(last[6].date).toBe('2099-12-31');
    expect(calendarStep('1901-01-01', 'day', -1)).toBe('1901-01-01');
    expect(calendarStep('1901-01-04', 'week', -1)).toBe('1901-01-01');
    expect(calendarStep('2024-03-31', 'month', -1)).toBe('2024-02-29');
    expect(calendarStep('2024-02-29', 'week', 1)).toBe('2024-03-07');
    expect(calendarStep('2099-12-15', 'month', 1)).toBe('2099-12-15');
  });

  it('covers the full civil day in twelve groups with both distinct Zi pillars', () => {
    const hours = doubleHours('2024-02-04', natal.dayMaster);
    expect(hours.map((h) => h.branch).join('')).toBe('子丑寅卯辰巳午未申酉戌亥');
    expect(hours[0].spans).toMatchObject([
      { start: '00:00', end: '00:59', ganzhi: '壬子', god: '偏财' },
      { start: '23:00', end: '23:59', ganzhi: '甲子', god: '七杀' },
    ]);
    for (const span of hours.flatMap((h) => h.spans)) {
      expect(span.ganzhi).toBe(calculateCalendar({ date: '2024-02-04', time: span.start }).timeGanzhi);
    }
  });

  it.each(['1900-12-31', '2100-01-01', '2023-02-29', '2024-2-1'])(
    'rejects unsupported or malformed date %s',
    (date) => {
      expect(() => calendarDays(date, 'week', natal)).toThrow();
      expect(() => doubleHours(date, natal.dayMaster)).toThrow();
      expect(() => lifePosition(date)).toThrow();
    },
  );
});

describe('life timeline', () => {
  const year = natal.luck.decades.flatMap((d) => d.years).find((y) => y.year === 2024)!;
  it('maps the real twelve Jie boundaries from Li Chun through next January to the engine month pillars', () => {
    const months = solarMonths(year);
    expect(months.map((m) => m.term)).toEqual([
      '立春',
      '惊蛰',
      '清明',
      '立夏',
      '芒种',
      '小暑',
      '立秋',
      '白露',
      '寒露',
      '立冬',
      '大雪',
      '小寒',
    ]);
    // HKO dates and minutes in docs/CALENDAR-REFERENCES.md. The lunar engine gives seconds.
    expect(months[0]).toMatchObject({ ganzhi: '丙寅', start: expect.stringMatching(/^2024-02-04 16:27/) });
    expect(months[1]).toMatchObject({ ganzhi: '丁卯', start: expect.stringMatching(/^2024-03-05 10:2[23]/) });
    expect(months.at(-1)).toMatchObject({
      ganzhi: '丁丑',
      start: expect.stringMatching(/^2025-01-05 /),
      end: expect.stringMatching(/^2025-02-03 /),
    });
    for (const [index, month] of months.entries()) {
      if (index) expect(months[index - 1].end).toBe(month.start);
      const nextDay = calendarStep(month.start.slice(0, 10), 'day', 1);
      expect(calculateCalendar({ date: nextDay, time: '12:00' }).monthGanzhi).toBe(month.ganzhi);
    }
  });

  it('places date-only markers at UTC+8 noon, including afternoons on a Jie day and January of the next civil year', () => {
    expect(lifePosition('2024-02-04')).toMatchObject({ year: 2023, term: '小寒' });
    expect(lifePosition('2024-02-05')).toMatchObject({ year: 2024, term: '立春' });
    expect(lifePosition('2024-03-05')).toMatchObject({ year: 2024, term: '惊蛰' });
    expect(lifePosition('2025-01-01')).toMatchObject({ year: 2024, term: '大雪' });
    expect(lifePosition('2025-01-06')).toMatchObject({ year: 2024, term: '小寒' });
  });

  it('clips years and dates at the upper bound without inventing a next term or changing the chart', () => {
    const recent = calculateBazi({ date: '2024-01-01', time: '10:00', gender: 'female' });
    const decades = visibleDecades(recent);
    const last = decades.at(-1)!;
    expect(last.endYear).toBe(2099);
    expect(last.years.at(-1)?.year).toBe(2099);
    expect(last.endAge).toBe(last.years.at(-1)?.age);
    expect(recent.luck.decades.at(-1)!.endYear).toBeGreaterThan(2099);
    const months = solarMonths(last.years.at(-1)!);
    expect(months).toHaveLength(11);
    expect(months.at(-1)).toMatchObject({ term: '大雪', end: null });
    expect(() => solarMonths({ ...year, year: 2100 })).toThrow();
  });

  it('validates event content, preserves source events and allows editing at capacity', () => {
    const entry = { id: 'e', date: '2025-01-06', title: '  新工作  ' };
    expect(upsertLifeEvent([], entry)).toEqual([{ ...entry, title: '新工作' }]);
    for (const patch of [{ title: ' ' }, { date: '2025-02-29' }, { title: '文'.repeat(121) }]) {
      expect(() => upsertLifeEvent([], { ...entry, ...patch })).toThrow();
    }
    const full = Array.from({ length: 120 }, (_, i) => ({ ...entry, id: String(i) }));
    expect(() => upsertLifeEvent(full, entry)).toThrow(/120/);
    const edited = upsertLifeEvent(full, { ...entry, id: '10', title: '文'.repeat(120) });
    expect(edited).toHaveLength(120);
    expect(edited.find((e) => e.id === '10')?.title).toBe('文'.repeat(120));
    expect(full[10].title).toBe(entry.title);
  });
});
