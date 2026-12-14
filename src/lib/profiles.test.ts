import { describe, expect, it } from 'vitest';
import {
  emptyProfile,
  parseProfiles,
  profileTime,
  putProfile,
  removeProfile,
  writeProfiles,
  compareHours,
  PROFILE_KEY,
} from './profiles';
import { calculateBazi } from '../engine/chinese';
import { baziDaily, baziReadingForDate } from '../engine/method-daily';
import { parseMethodSnapshot } from './method-snapshot';

const known = {
  ...emptyProfile(),
  id: 'p1',
  city: '喀什',
  name: '小安',
  date: '2000-08-16',
  time: '04:00',
  gender: 'female' as const,
};
const store = { profiles: [known], activeId: 'p1' };
describe('personal profiles', () => {
  it('keeps profiles independent and a valid active id when editing or deleting', () => {
    const two = putProfile(store, { ...known, id: 'p2', name: '小林' });
    expect(two.activeId).toBe('p2');
    expect(two.profiles).toHaveLength(2);
    const updated = putProfile(two, { ...known, name: '新名字' });
    expect(updated.profiles.find((p) => p.id === 'p1')?.name).toBe('新名字');
    expect(removeProfile(updated, 'p1').activeId).toBe('p2');
    expect(removeProfile(store, 'p1')).toEqual(parseProfiles(null));
    expect(known.name).toBe('小安');
  });
  it.each([
    { time: '29:00' },
    { date: '2025-02-29' },
    { longitude: 181 },
    { daySect: 3 },
    { timeZone: 'Unknown/Place' },
    { events: [{ id: 'evt', title: '', date: '2010-01-01' }] },
  ])('rejects a damaged entry %o', (patch) => {
    expect(() => parseProfiles(JSON.stringify({ ...store, profiles: [{ ...known, ...patch }] }))).toThrow();
  });
  it('blocks duplicate ids, orphan selection, broken data and stale writes', () => {
    for (const raw of [
      '',
      '{bad',
      JSON.stringify({ ...store, activeId: 'other' }),
      JSON.stringify({ ...store, profiles: [known, known] }),
    ])
      expect(() => parseProfiles(raw)).toThrow();
    let current: string | null = null;
    const storage = {
      getItem: (k: string) => (k === PROFILE_KEY ? current : null),
      setItem: (_k: string, raw: string) => {
        current = raw;
      },
    };
    writeProfiles(store, null, storage);
    expect(() => writeProfiles(parseProfiles(null), null, storage)).toThrow();
    expect(parseProfiles(current)).toEqual(store);
    current = '{bad';
    expect(() => writeProfiles(store, current, storage)).toThrow();
    expect(current).toBe('{bad');
  });
  it('keeps physical instant and solar clock separate near midnight and never invents unknown times', () => {
    const context = profileTime({ ...known, time: '00:05', longitude: 75, clockBasis: 'apparentSolar' });
    expect(context.calendarInput.date).toBe('2000-08-16');
    expect(context.pillarInput.date).toBe('2000-08-15');
    const unknown = { ...known, time: '' };
    expect(() => profileTime(unknown)).toThrow();
    const compared = compareHours(unknown, '12:00', '17:59');
    expect(compared.samples.map((s) => s.time)).toEqual([
      '12:00',
      '13:00',
      '14:00',
      '15:00',
      '16:00',
      '17:00',
      '17:59',
    ]);
    expect(compared.distinct[0]).toHaveLength(1);
    expect(compared.distinct[3]).toHaveLength(4);
    expect(() => compareHours(unknown, '15:00', '11:00')).toThrow();
  });
  it('reuses an identical natal chart for a day and strips unused sensitive fields', () => {
    const natal = calculateBazi({
      date: known.date,
      time: known.time,
      daySect: known.daySect,
      gender: 'female',
    });
    const input = { date: known.date, time: known.time, daySect: known.daySect };
    const daily = baziReadingForDate('2026-12-14', natal);
    expect(daily).toEqual(baziDaily('2026-12-14', input));
    expect(daily.raw.input).toEqual(input);
    expect(() => baziReadingForDate('1990-01-01', natal)).toThrow();
    const ctx = profileTime({ ...known, time: '00:05', longitude: 75, clockBasis: 'apparentSolar' });
    const solar = baziReadingForDate(
      '2026-12-14',
      calculateBazi({ ...ctx.pillarInput, calendarInput: ctx.calendarInput, gender: 'female' }),
    );
    expect(solar.raw.input).toMatchObject({ date: '2000-08-15', calendarInput: ctx.calendarInput });
    expect(solar.contextLabel).toContain('校正');
    expect(parseMethodSnapshot(solar)).toEqual(solar);
  });
});
