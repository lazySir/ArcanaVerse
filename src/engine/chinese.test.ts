import { describe, expect, it } from 'vitest';
import {
  analyzeBaziModel,
  calculateBazi,
  calculateCalendar,
  calculateZiwei,
  DEFAULT_ZIWEI_MUTAGENS,
  getChineseTimeIndex,
} from './chinese';

const birth = { date: '2000-01-07', time: '12:00', gender: 'male' as const };

describe('Chinese calendar — independently known calendar anchors', () => {
  it.each([
    [2023, 2, 1, true, '2023-03-22'],
    [2024, 1, 1, false, '2024-02-10'],
  ])('converts lunar %i/%i/%i leap=%s using published HKO anchors', (year, month, day, isLeapMonth, date) => {
    const lunarInput = { calendarType: 'lunar' as const, year, month, day, isLeapMonth, time: '12:34' };
    const result = calculateCalendar(lunarInput);
    expect(result.input).toEqual({ date, time: '12:34' });
    expect(result.solarDateTime).toBe(`${date} 12:34:00`);
    expect(result.lunarInput).toEqual(lunarInput);
    expect(JSON.parse(JSON.stringify(result)).lunarInput.isLeapMonth).toBe(isLeapMonth);
  });
  it('rejects nonexistent leap months and day 30 of the 2023 leap second month', () => {
    const input = {
      calendarType: 'lunar' as const,
      year: 2023,
      month: 2,
      day: 1,
      isLeapMonth: true,
      time: '12:00',
    };
    expect(() => calculateCalendar({ ...input, year: 2024 })).toThrow(/没有闰/);
    expect(() => calculateCalendar({ ...input, day: 30 })).toThrow(/只有 29 天/);
    expect(() => calculateCalendar({ ...input, month: 13 })).toThrow(/1–12/);
    expect(() => calculateCalendar({ ...input, day: 0 })).toThrow(/1–30/);
  });
  it('applies the supported Gregorian range after lunar conversion', () => {
    expect(() =>
      calculateCalendar({
        calendarType: 'lunar',
        year: 1900,
        month: 1,
        day: 1,
        isLeapMonth: false,
        time: '12:00',
      }),
    ).toThrow(/1901–2099/);
    expect(() =>
      calculateCalendar({
        calendarType: 'lunar',
        year: 2099,
        month: 12,
        day: 29,
        isLeapMonth: false,
        time: '12:00',
      }),
    ).toThrow(/1901–2099/);
  });
  it.each([
    ['2024-02-10', 2024, 1, 1],
    ['2020-01-25', 2020, 1, 1],
    ['2023-03-22', 2023, -2, 1],
  ])('converts %s including leap lunar months', (date, year, month, day) => {
    expect(calculateCalendar({ date, time: '12:00' }).lunar).toMatchObject({ year, month, day });
  });
  it('uses UTC for Julian day rather than treating the UTC+8 clock as UTC', () => {
    expect(calculateCalendar({ date: '2000-01-01', time: '20:00' }).julianDayUtc).toBeCloseTo(2451545, 7);
  });
  it.each(['2023-02-29', '2024-04-31', '2024-13-01', '1900-12-31', '2100-01-01', '2024-1-1'])(
    'rejects invalid or unsupported date %s',
    (date) => {
      expect(() => calculateCalendar({ date, time: '12:00' })).toThrow();
    },
  );
  it.each(['24:00', '12:60', '', '7:00'])('rejects invalid clock %s', (time) => {
    expect(() => calculateCalendar({ date: birth.date, time })).toThrow();
  });
  it('returns the active term and 24 actual term instants in date order', () => {
    const result = calculateCalendar({ date: '2024-02-10', time: '12:00' });
    expect(result.currentTerm.name).toBe('立春');
    expect(result.nextTerm.name).toBe('雨水');
    expect(result.terms).toHaveLength(24);
    expect(result.terms[0].name).toBe('小寒');
    expect(result.terms[23].name).toBe('冬至');
  });
});

describe('BaZi rules and usable timelines', () => {
  it('preserves the documented 1986-05-29 sexagenary anchor', () => {
    const result = calculateBazi({ ...birth, date: '1986-05-29' });
    expect(result.pillars.map((p) => p.ganzhi).slice(0, 3)).toEqual(['丙寅', '癸巳', '癸酉']);
    expect(result.pillars[2].stemGod).toBe('日主');
    expect(result.pillars[2].hiddenStems).toEqual([{ stem: '辛', element: '金', god: '偏印' }]);
    expect(Object.values(result.elementCounts).reduce((a, b) => a + b, 0)).toBe(8);
  });
  it('applies the selected 23:00/00:00 day boundary', () => {
    const current = calculateBazi({ ...birth, time: '23:30', daySect: 2 });
    const forward = calculateBazi({ ...birth, time: '23:30', daySect: 1 });
    expect(current.pillars[2].ganzhi).toBe('甲子');
    expect(forward.pillars[2].ganzhi).toBe('乙丑');
  });
  it('splits the BaZi year at the Li Chun instant, independently of lunar new year', () => {
    const before = calculateBazi({ ...birth, date: '2024-02-04', time: '16:00' });
    const after = calculateBazi({ ...birth, date: '2024-02-04', time: '17:00' });
    expect(before.pillars[0].ganzhi).toBe('癸卯');
    expect(after.pillars[0].ganzhi).toBe('甲辰');
  });
  it('uses gender and year polarity for direction, with 10 years and 12 months per decade', () => {
    const male = calculateBazi({ ...birth, luckSect: 2 });
    const female = calculateBazi({ ...birth, gender: 'female', luckSect: 2 });
    expect(male.luck.forward).toBe(false);
    expect(female.luck.forward).toBe(true);
    expect(male.luck.decades).toHaveLength(8);
    expect(male.luck.decades[0].years).toHaveLength(10);
    expect(male.luck.decades[0].years[0].months).toHaveLength(12);
    expect(() => JSON.stringify(male)).not.toThrow();
  });
  it('keeps year and month term boundaries tied to the physical instant when solar clock crosses Li Chun', () => {
    const result = calculateBazi({
      ...birth,
      date: '2024-02-04',
      time: '15:00',
      calendarInput: { date: '2024-02-04', time: '17:00' },
    });
    expect(result.pillars[0].ganzhi).toBe('甲辰');
    expect(result.pillars[1].ganzhi).toBe('丙寅');
    expect(result.calendar.input.time).toBe('17:00');
  });
  it('distinguishes supportive elements from counts and labels conditional useful-element candidates', () => {
    const model = analyzeBaziModel('甲', '寅', ['甲', '乙', '甲', '癸'], ['寅', '卯', '亥', '子']);
    expect(model.supportRatio).toBeCloseTo(0.95992714);
    expect(model.strength).toBe('偏强候选');
    expect(model.usefulCandidates).toEqual(['火', '土', '金']);
    expect(model.destabilizingCandidates).toEqual(['木', '水']);
    expect(model.baseWeights.木 + model.baseWeights.水).toBeCloseTo(7.6);
    expect(model.season).toBe('木令（春）');
  });
  it('changes the strength model with seasonal factors rather than calling eight counts strength', () => {
    const spring = analyzeBaziModel('甲', '寅', ['甲', '丙', '戊', '庚'], ['子', '午', '辰', '申']);
    const autumn = analyzeBaziModel('甲', '申', ['甲', '丙', '戊', '庚'], ['子', '午', '辰', '申']);
    expect(spring.baseWeights).toEqual(autumn.baseWeights);
    expect(spring.supportRatio).toBeGreaterThan(autumn.supportRatio);
  });
  it('returns conditional favorable and unfavorable candidates only outside the neutral band', () => {
    const weak = analyzeBaziModel('甲', '申', ['甲', '丙', '戊', '庚'], ['子', '午', '辰', '申']);
    const neutral = analyzeBaziModel('甲', '寅', ['甲', '丙', '戊', '庚'], ['子', '寅', '辰', '申']);
    expect(weak.strength).toBe('偏弱候选');
    expect(weak.usefulCandidates).toEqual(['水', '木']);
    expect(weak.destabilizingCandidates).toEqual(['火', '土', '金']);
    expect(neutral.strength).toBe('中间区间');
    expect(neutral.usefulCandidates).toEqual([]);
    expect(neutral.destabilizingCandidates).toEqual([]);
  });
});

describe('Ziwei input mapping and chart contract', () => {
  it.each([
    ['00:59', 0],
    ['01:00', 1],
    ['02:59', 1],
    ['03:00', 2],
    ['22:59', 11],
    ['23:00', 12],
  ])('maps %s to time index %i', (time, index) => {
    expect(getChineseTimeIndex(time)).toBe(index);
  });
  it('returns 12 unique palaces, 14 major stars, and the four natal transformations', () => {
    const result = calculateZiwei({ ...birth, date: '2000-08-16', time: '04:00', targetDate: '2026-12-03' });
    expect(result.palaces).toHaveLength(12);
    expect(new Set(result.palaces.map((p) => p.branch)).size).toBe(12);
    expect(result.palaces.flatMap((p) => p.majorStars)).toHaveLength(14);
    expect(result.mutagens.map((m) => m.transformation).sort()).toEqual(['忌', '权', '禄', '科'].sort());
    expect(result.decades).toHaveLength(12);
    expect(result.transits).toHaveLength(5);
    expect(JSON.parse(JSON.stringify(result)).palaces).toHaveLength(12);
  });
  it('keeps chart rules local so changing one chart does not mutate another', () => {
    const first = calculateZiwei({
      ...birth,
      time: '23:30',
      ziweiDayDivide: 'current',
      targetDate: '2026-12-03',
    });
    const forward = calculateZiwei({
      ...birth,
      time: '23:30',
      ziweiDayDivide: 'forward',
      targetDate: '2026-12-03',
    });
    const again = calculateZiwei({
      ...birth,
      time: '23:30',
      ziweiDayDivide: 'current',
      targetDate: '2026-12-03',
    });
    expect(again).toEqual(first);
    expect(forward.palaces).not.toEqual(first.palaces);
  });
  it('keeps the hand-derived 庚年四化 and 七月寅时命宫 anchor', () => {
    const result = calculateZiwei({ ...birth, date: '2000-08-16', time: '04:00', targetDate: '2026-12-03' });
    expect(result.soulBranch).toBe('午');
    expect(Object.fromEntries(result.mutagens.map((m) => [m.transformation, m.star]))).toEqual({
      禄: '太阳',
      权: '武曲',
      科: '太阴',
      忌: '天同',
    });
  });
  it('reports no active decade before the first 大限 instead of inventing a palace', () => {
    const result = calculateZiwei({ ...birth, date: '2000-08-16', time: '04:00', targetDate: '2000-09-01' });
    expect(result.transits[0].palaceName).toBe('童限');
    expect(result.transits[0].ganzhi).toBe('未起大限');
    expect(result.transits[0].mutagens).toEqual([]);
  });
  it('traces every palace stem to four actual star locations, including the literal 甲 table', () => {
    const result = calculateZiwei({ ...birth, date: '2000-08-16', time: '04:00', targetDate: '2026-12-03' });
    const jiaPalace = result.palaces.find((p) => p.stem === '甲')!;
    const paths = result.flyingTransforms.filter((path) => path.sourceIndex === jiaPalace.index);
    expect(paths.map((path) => [path.transformation, path.star])).toEqual([
      ['禄', '廉贞'],
      ['权', '破军'],
      ['科', '武曲'],
      ['忌', '太阳'],
    ]);
    expect(result.flyingTransforms).toHaveLength(48);
    expect(paths.find((path) => path.star === '武曲')?.targetIndex).toBe(0);
    expect(paths.find((path) => path.star === '太阳')?.targetIndex).toBe(1);
    for (const path of result.flyingTransforms) {
      const target = result.palaces[path.targetIndex];
      expect([...target.majorStars, ...target.minorStars].map((s) => s.name)).toContain(path.star);
      expect(path.isSelf).toBe(path.sourceIndex === path.targetIndex);
    }
  });
  it('applies a custom transformation table consistently to natal and palace flying transforms', () => {
    const result = calculateZiwei({
      ...birth,
      date: '2000-08-16',
      time: '04:00',
      targetDate: '2026-12-03',
      mutagenPreset: 'custom',
      mutagenTable: { ...DEFAULT_ZIWEI_MUTAGENS, 庚: ['太阳', '武曲', '天同', '太阴'] },
    });
    expect(result.mutagens.find((m) => m.transformation === '科')?.star).toBe('天同');
    expect(result.mutagens.find((m) => m.transformation === '忌')?.star).toBe('太阴');
    expect(
      result.flyingTransforms.find((f) => f.sourceStem === '庚' && f.transformation === '科')?.star,
    ).toBe('天同');
    expect(
      calculateZiwei({ ...birth, date: '2000-08-16', time: '04:00', targetDate: '2026-12-03' }).mutagens.find(
        (m) => m.transformation === '科',
      )?.star,
    ).toBe('太阴');
  });
  it('rejects duplicate stars in a custom transformation row before creating a chart', () => {
    expect(() =>
      calculateZiwei({
        ...birth,
        targetDate: '2026-12-03',
        mutagenPreset: 'custom',
        mutagenTable: { ...DEFAULT_ZIWEI_MUTAGENS, 甲: ['太阳', '太阳', '武曲', '太阴'] },
      }),
    ).toThrow(/四颗不同/);
  });
  it('saves reproducible engine versions and source metadata with all Chinese result families', () => {
    const calendar = calculateCalendar(birth);
    const bazi = calculateBazi(birth);
    const ziwei = calculateZiwei({ ...birth, targetDate: '2026-12-03' });
    expect(calendar.provenance.engines['lunar-typescript']).toBe('1.8.7');
    expect(bazi.provenance.engines['lunar-typescript']).toBe('1.8.7');
    expect(ziwei.provenance.engines.iztro).toBe('2.6.5');
    expect(ziwei.provenance.sourceUrls).toContain(
      'https://github.com/SylarLong/iztro/blob/main/src/data/heavenlyStems.ts',
    );
    expect(JSON.parse(JSON.stringify(ziwei)).input.mutagenTable.甲).toEqual(['廉贞', '破军', '武曲', '太阳']);
  });
  it('rejects a transit before birth', () => {
    expect(() => calculateZiwei({ ...birth, targetDate: '1999-12-31' })).toThrow();
  });
});
