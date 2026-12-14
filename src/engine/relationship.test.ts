import { describe, expect, it } from 'vitest';
import horizons from '../data/fixtures/jpl-horizons.json';
import { sources } from '../data/knowledge';
import { profileTime, type Profile } from '../lib/profiles';
import { calculateBazi, calculateZiwei } from './chinese';
import { chartHouses, houseNumber } from './western-advanced';
import { compositeChart, findAspects, lifePath, planetaryChart } from './western';
import { calculateRelationship, compareCharts, RELATIONSHIPS, type RelationshipKind } from './relationship';

const one: Profile = {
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
const two: Profile = {
  ...one,
  id: 'two',
  name: '二',
  tag: '朋友',
  date: '2000-08-16',
  time: '04:00',
  gender: 'female',
  city: '北京',
  longitude: 116.4,
  latitude: 39.9,
};

describe('双人关系 · 日柱和紫微', () => {
  it('keeps ten gods directional and matches known 甲子 and 庚午 days in both orders', () => {
    const a = { ...one, date: '2000-01-07' };
    const b = { ...two, date: '2000-01-13' };
    const report = calculateRelationship(a, b, 'partners');
    expect(report.a.bazi).toMatchObject({
      day: '甲子',
      stem: '甲',
      branch: '子',
      stemElement: '木',
      branchElement: '水',
    });
    expect(report.b.bazi?.day).toBe('庚午');
    expect(report.bazi).toMatchObject({
      fromA: { god: '七杀', relation: '克我' },
      fromB: { god: '偏财', relation: '我克' },
      stems: '天干相冲',
      branches: ['六冲'],
    });
    const swapped = calculateRelationship(b, a, 'partners');
    expect(swapped.bazi?.fromB).toEqual(report.bazi?.fromA);
    expect(swapped.bazi?.fromA).toEqual(report.bazi?.fromB);
    expect(swapped.bazi?.stems).toBe('天干相冲');
    expect(swapped.bazi?.branches).toEqual(report.bazi?.branches);
  });

  it('honors each day boundary and the actual birth calendar, including a solar clock on the preceding day', () => {
    const late = { ...one, date: '2000-01-07', time: '23:30' };
    const r = calculateRelationship(late, { ...late, id: 'two', daySect: 1 }, 'friends');
    expect(r.a.bazi?.day).toBe('甲子');
    expect(r.b.bazi?.day).toBe('乙丑');
    expect(r.bazi?.branches).toContain('六合');
    expect(r.bazi?.fromA.god).toBe('劫财');
    const solar = {
      ...one,
      date: '2024-02-04',
      time: '17:00',
      longitude: 75,
      clockBasis: 'meanSolar' as const,
    };
    const next = calculateRelationship(
      solar,
      { ...two, time: '00:05', longitude: 75, clockBasis: 'apparentSolar' },
      'family',
    );
    const expected = calculateBazi({
      date: solar.date,
      time: '14:00',
      gender: 'male',
      calendarInput: { date: solar.date, time: solar.time },
    });
    expect(next.a.bazi?.pillars[0]).toBe('甲辰');
    expect(next.a.bazi?.pillars).toEqual(expected.pillars.map((p) => p.ganzhi));
    expect(next.a.bazi?.counts).toEqual(expected.elementCounts);
    expect(next.b.clock?.pillarInput.date).toBe('2000-08-15');
    expect(next.b.clock?.utcIso).toBe('2000-08-15T16:05:00.000Z');
    expect(next.b.path).toEqual(lifePath(two.date));
  });

  it.each([
    ['partners', '夫妻'],
    ['interest', '仆役'],
    ['spouses', '夫妻'],
    ['family', '田宅'],
    ['friends', '仆役'],
    ['coworkers', '官禄'],
  ] as const)('uses actual natal palaces for %s', (kind, palaceName) => {
    const r = calculateRelationship({ ...one, time: '' }, two, kind);
    const natal = calculateZiwei({
      date: two.date,
      time: two.time,
      gender: 'female',
      targetDate: two.date,
      ziweiDayDivide: 'current',
    });
    const palace = natal.palaces.find((p) => p.name === palaceName)!;
    expect(r.guide).toEqual(RELATIONSHIPS[kind]);
    expect(r.b.ziwei?.soul).toMatchObject({ branch: '午', stars: ['紫微'] });
    expect(r.b.ziwei?.focus).toMatchObject({
      name: palace.name,
      branch: palace.branch,
      stars: palace.majorStars.map((s) => s.name),
    });
    if (kind === 'family') expect(r.b.ziwei?.focus.stars).toEqual([]);
  });

  it('keeps all six relationship guides distinct', () => {
    expect(Object.keys(RELATIONSHIPS)).toEqual([
      'partners',
      'interest',
      'spouses',
      'family',
      'friends',
      'coworkers',
    ]);
    expect(new Set(Object.values(RELATIONSHIPS).map((guide) => guide.question)).size).toBe(6);
  });
  it('never infers a gender or returns unused luck data or profile events', () => {
    const r = calculateRelationship(
      { ...one, gender: undefined, events: [{ id: 'x', title: '私人事件', date: '2024-01-01' }] },
      two,
      'friends',
    );
    expect(r.a.ziwei).toBeNull();
    expect(r.a.ziweiNote).toContain('性别');
    expect(r.b.ziwei?.focus).toMatchObject({ name: '仆役', stars: ['太阴'] });
    expect(r.a.bazi?.day).toBe('戊午');
    expect(r.bazi?.fromA.god).toBeTruthy();
    expect(r.western?.synastry.length).toBeGreaterThan(0);
    expect(JSON.stringify(r)).not.toMatch(/私人事件|"luck"|"gender"|"score"|成功率/);
  });
});

describe('双人关系 · 天体、宫位和数字', () => {
  it('computes real cross-chart aspects, both overlay directions and short-arc composite aspects at the physical UTC instants', () => {
    // The two independently recorded UTC instants from astronomy-reference.test.ts.
    const a = { ...one, time: '20:00', clockBasis: 'apparentSolar' as const };
    const b = { ...two, date: '2024-03-20', time: '11:06' };
    const report = calculateRelationship(a, b, 'spouses');
    const [x, y] = horizons.instants.map((i) => planetaryChart(new Date(i.utc)));
    const western = report.western!;
    expect(western.synastry).toEqual(findAspects(x.positions, y.positions, 6));
    const mars = western.synastry.find((p) => p.fromId === 'Mars' && p.toId === 'Mars')!;
    expect(mars.name).toBe('合相');
    const [first, second] = horizons.records.find((p) => p.body === 'Mars')!.rows;
    expect(Math.abs(mars.orb - Math.abs(first.longitudeDegrees - second.longitudeDegrees))).toBeLessThan(
      2 / 60,
    );
    const housesA = chartHouses(x, a.latitude, a.longitude, 'whole-sign');
    const housesB = chartHouses(y, b.latitude, b.longitude, 'whole-sign');
    expect(western.overlays?.aInB).toEqual(
      x.positions.map((p) => ({ planet: p.name, house: houseNumber(p.longitude, housesB.cusps) })),
    );
    expect(western.overlays?.bInA).toEqual(
      y.positions.map((p) => ({ planet: p.name, house: houseNumber(p.longitude, housesA.cusps) })),
    );
    const mid = compositeChart(x, y);
    expect(western.composite?.aspects).toEqual(findAspects(mid.positions));
    expect(western.composite?.positions.map((p) => p.longitude)).toEqual(
      mid.positions.map((p) => p.longitude),
    );
    expect(western.composite?.positions[0]).not.toHaveProperty('retrograde');
    expect(western.composite).not.toHaveProperty('houses');
  });

  it('retains synastry if a composite has no unique solution', () => {
    const a = planetaryChart(new Date(profileTime(one).result.utcIso));
    const sun = a.positions[0];
    const b = {
      ...a,
      positions: [{ ...sun, longitude: (sun.longitude + 180) % 360 }, ...a.positions.slice(1)],
    };
    const r = compareCharts(a, b);
    expect(r.synastry).toContainEqual(expect.objectContaining({ fromId: 'Sun', toId: 'Sun', name: '对冲' }));
    expect(r.composite).toBeNull();
    expect(r.compositeNote).toContain('180°');
  });

  it.each([
    { city: '', longitude: 120, latitude: 0 },
    { city: '  ', latitude: 30 },
    { latitude: 66 },
    { latitude: -79 },
  ])('does not fabricate houses with missing location or unsupported latitude %o', (patch) => {
    const r = calculateRelationship(one, { ...two, ...patch }, 'coworkers');
    expect(r.western?.overlays).toBeNull();
    expect(r.western?.houseNote).toMatch('city' in patch ? /出生地/ : /66/);
    expect(r.western?.synastry.length).toBeGreaterThan(0);
    expect(r.western?.composite?.positions).toHaveLength(10);
    expect(r.a.bazi).toBeTruthy();
    expect(r.b.ziwei).toBeTruthy();
  });

  it('uses only date-based information for an unknown clock, even when both clocks are unknown', () => {
    const unknown = { ...one, time: '', date: '2000-09-29', city: '', latitude: 0 };
    const partial = calculateRelationship(unknown, two, 'interest');
    expect(partial.a).toMatchObject({ clock: null, bazi: null, ziwei: null, path: { value: 22 } });
    expect(partial.b.bazi).toBeTruthy();
    expect(partial.b.ziwei).toBeTruthy();
    expect(partial.bazi).toBeNull();
    expect(partial.western).toBeNull();
    const datesOnly = calculateRelationship(unknown, { ...two, time: '', date: '1990-08-06' }, 'interest');
    expect(datesOnly.b.path).toEqual(lifePath('1990-08-06'));
    expect(datesOnly.b.path.value).toBe(33);
    expect(datesOnly.b.clock).toBeNull();
    expect(datesOnly.b.ziwei).toBeNull();
    expect(datesOnly.western).toBeNull();
  });
});

describe('双人关系 · 输入边界', () => {
  it('requires two distinct IDs and one of the six supported contexts', () => {
    expect(() => calculateRelationship(one, { ...two, id: one.id }, 'partners')).toThrow(/不同/);
    expect(() => calculateRelationship(one, two, 'other' as RelationshipKind)).toThrow(/关系类型/);
    const same = calculateRelationship(one, { ...one, id: 'different' }, 'friends');
    expect(same.bazi?.fromA.god).toBe('比肩');
    expect(same.bazi?.stems).toBe('同干');
  });

  it.each([
    [{ date: '2023-02-29', time: '' }, /日期/],
    [{ time: '24:00' }, /钟点|时间/],
    [{ timeZone: 'Invalid/Place' }, /时区/],
    [{ date: '2024-03-10', time: '02:30', timeZone: 'America/New_York' }, /不存在/],
    [{ date: '2024-11-03', time: '01:30', timeZone: 'America/New_York' }, /两次/],
    [{ city: '', clockBasis: 'meanSolar' as const }, /出生地/],
  ] as const)('identifies an invalid second profile %o without guessing', (patch, error) => {
    const run = () => calculateRelationship(one, { ...two, ...patch }, 'friends');
    expect(run).toThrow(/乙方/);
    expect(run).toThrow(error);
  });

  it('keeps the two sides of a DST fold distinct', () => {
    const folded = {
      ...one,
      date: '2024-11-03',
      time: '01:30',
      timeZone: 'America/New_York',
      city: '纽约',
      longitude: -74,
      latitude: 40.7,
    };
    const r = calculateRelationship(
      { ...folded, disambiguation: 'earlier' },
      { ...folded, id: 'other', disambiguation: 'later' },
      'family',
    );
    expect(r.a.clock?.utcIso).toBe('2024-11-03T05:30:00.000Z');
    expect(r.b.clock?.utcIso).toBe('2024-11-03T06:30:00.000Z');
  });

  it('can resolve every method in the existing source catalogue', () => {
    const ids = new Set(sources.map((s) => s.id));
    for (const id of [
      'iana',
      'lunar-engine',
      'sanming',
      'iztro-engine',
      'astronomy-engine',
      'chart-types',
      'numbers',
    ])
      expect(ids.has(id)).toBe(true);
  });
});
