import { describe, expect, it } from 'vitest';
import { dailyInsight, dateInDailyZone, DAILY_THEMES } from './daily';
import { emptyDay, parseDailyEntries, parseDailyProfile, upsertDay } from '../lib/daily';

describe('daily themes and durable day records', () => {
  it('uses explicit Shanghai dates across UTC midnight and rejects invalid clocks', () => {
    expect(dateInDailyZone(new Date('2026-12-11T15:59:59Z'))).toBe('2026-12-11');
    expect(dateInDailyZone(new Date('2026-12-11T16:00:00Z'))).toBe('2026-12-12');
    expect(() => dateInDailyZone(new Date('invalid'))).toThrow();
  });
  it('keeps public calendar distinct from a personal reading and reproduces known stem relationships', () => {
    expect(dailyInsight('2024-02-10').personal).toBeNull();
    // 2000-01-07 is the independently published 甲子 day anchor used in the existing calendar tests.
    const same = dailyInsight('2000-01-07', '2000-01-07');
    expect(same.personal).toMatchObject({ dayMaster: '甲', dailyStem: '甲', god: '比肩' });
    expect(dailyInsight('2000-01-08', '2000-01-07').personal?.god).toBe('劫财');
    expect(dailyInsight('2000-01-09', '2000-01-07').personal?.god).toBe('食神');
    expect(dailyInsight('2000-01-07', '2000-01-08').personal?.god).toBe('劫财');
  });
  it('changes editorial actions by real ten-god result and rejects invalid birth dates', () => {
    const first = dailyInsight('2000-01-07', '2000-01-07').personal!;
    const next = dailyInsight('2000-01-09', '2000-01-07').personal!;
    expect(first.theme.actions.work).not.toBe(next.theme.actions.work);
    expect(Object.keys(DAILY_THEMES)).toHaveLength(10);
    expect(() => dailyInsight('2026-12-12', '2023-02-29')).toThrow();
    expect(first.evidence).toContain('2000-01-07');
  });
  it('validates local date profiles rather than using a demonstration birth', () => {
    expect(parseDailyProfile(null)).toBeUndefined();
    expect(parseDailyProfile(JSON.stringify({ birthDate: '2000-01-07' }))).toBe('2000-01-07');
    expect(parseDailyProfile(JSON.stringify({ birthDate: '2024-02-31' }))).toBeUndefined();
  });
  it('refuses malformed data and duplicate dates without silently dropping old records', () => {
    const entry = { ...emptyDay('2026-12-12'), cardId: 'major-0', action: '核对一个事实' };
    expect(parseDailyEntries(JSON.stringify([entry]))).toEqual([entry]);
    expect(() => parseDailyEntries('{broken')).toThrow(/原数据已保留/);
    expect(() => parseDailyEntries(JSON.stringify([entry, entry]))).toThrow();
    expect(() => parseDailyEntries(JSON.stringify([{ ...entry, cardId: 'invented-card' }]))).toThrow();
    expect(upsertDay([entry], { ...entry, reflection: '已核实' })[0].cardId).toBe('major-0');
  });
});
