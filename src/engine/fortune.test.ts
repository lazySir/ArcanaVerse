import { describe, expect, it } from 'vitest';
import { dailyFortune } from './fortune';

describe('conclusion-first daily fortune', () => {
  it('does not invent a personal reading without a birth date', () => {
    expect(dailyFortune('2026-12-12')).toBeNull();
    expect(dailyFortune('2026-12-12', '')).toBeNull();
  });

  it('uses the actual day-stem relationship and retains its calendar evidence', () => {
    const reading = dailyFortune('2000-01-07', '2000-01-07');
    expect(reading).not.toBeNull();
    expect(reading?.upcoming[0]).toMatchObject({ date: '2000-01-07', god: '比肩' });
    expect(reading?.evidence[0]).toContain('以 甲 为日干');
    expect(reading?.evidence[0]).toContain('2000-01-07 为 甲子日');
    expect(reading?.date).toBe('2000-01-07');
    expect(reading?.birthDate).toBe('2000-01-07');
  });

  it('changes the conclusion when the real birth or reading date changes', () => {
    const original = dailyFortune('2000-01-07', '2000-01-07');
    const later = dailyFortune('2000-01-09', '2000-01-07');
    const otherBirth = dailyFortune('2000-01-07', '2000-01-09');
    expect(later?.upcoming[0].god).toBe('食神');
    expect(otherBirth?.upcoming[0].god).toBe('偏印');
    expect(original?.headline).not.toBe(later?.headline);
    expect(original?.verdict).not.toBe(otherBirth?.verdict);
  });

  it('scans seven calendar days but displays at most three unique chronological themes', () => {
    const reading = dailyFortune('2000-01-07', '2000-01-07');
    expect(reading?.periodEnd).toBe('2000-01-13');
    expect(reading?.evidence).toHaveLength(7);
    expect(reading?.evidence[6]).toContain('2000-01-13 为');
    expect(reading?.upcoming.map(({ date, god }) => ({ date, god }))).toEqual([
      { date: '2000-01-07', god: '比肩' },
      { date: '2000-01-08', god: '劫财' },
      { date: '2000-01-09', god: '食神' },
    ]);
    expect(new Set(reading?.upcoming.map((item) => item.god)).size).toBe(3);
    expect(reading?.upcoming.every((item) => item.evidence.includes(item.date + ' 为'))).toBe(true);
  });

  it('keeps lunar and local-device clocks out of UTC calendar date stepping', () => {
    const leap = dailyFortune('2024-02-28', '2000-01-07');
    expect(leap?.periodEnd).toBe('2024-03-05');
    expect(leap?.upcoming.map((item) => item.date)).toEqual(['2024-02-28', '2024-02-29', '2024-03-01']);
    const yearEnd = dailyFortune('2026-12-30', '2000-01-07');
    expect(yearEnd?.periodEnd).toBe('2027-01-05');
    expect(yearEnd?.upcoming.map((item) => item.date)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
  });

  it('truncates the scan at the supported calendar maximum', () => {
    const last = dailyFortune('2099-12-31', '2000-01-07');
    expect(last?.periodEnd).toBe('2099-12-31');
    expect(last?.upcoming.map((item) => item.date)).toEqual(['2099-12-31']);
    expect(last?.evidence).toHaveLength(1);
    const penultimate = dailyFortune('2099-12-30', '2000-01-07');
    expect(penultimate?.periodEnd).toBe('2099-12-31');
    expect(penultimate?.evidence).toHaveLength(2);
  });

  it('delivers conclusions, daily dos and donts, and three concrete domains for all ten gods', () => {
    const gods = new Set<string>();
    for (let day = 7; day <= 16; day++) {
      const reading = dailyFortune('2000-01-' + String(day).padStart(2, '0'), '2000-01-07');
      expect(reading).not.toBeNull();
      if (!reading) continue;
      gods.add(reading.upcoming[0].god);
      expect(reading.headline.trim().length).toBeGreaterThan(5);
      expect(reading.verdict.trim().length).toBeGreaterThan(20);
      expect(reading.suitable.length).toBeGreaterThanOrEqual(2);
      expect(reading.avoid.length).toBeGreaterThanOrEqual(2);
      expect(reading.suitable.every((activity) => activity.trim() && !reading.avoid.includes(activity))).toBe(
        true,
      );
      expect(Object.values(reading.domains).every((detail) => detail.trim().length > 10)).toBe(true);
      expect(reading.upcoming.every((item) => item.title.trim() && item.detail.trim())).toBe(true);
    }
    expect(gods.size).toBe(10);
  });

  it('rejects invalid or unsupported dates through the existing calendar contract', () => {
    for (const date of ['invalid', '2023-02-29', '1900-12-31', '2100-01-01']) {
      expect(() => dailyFortune(date, '2000-01-07')).toThrow();
    }
    expect(() => dailyFortune('2026-12-12', '2023-02-29')).toThrow();
    expect(() => dailyFortune('invalid')).toThrow();
  });
});
