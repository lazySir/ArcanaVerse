import { describe, expect, it } from 'vitest';
import {
  parseLocalDateTime,
  planetaryChart,
  angularDistance,
  circularMidpoint,
  findAspects,
  toSidereal,
  moonMansion,
  lifePath,
  drawTarot,
  drawRunes,
  rollAstrologyDice,
} from './western';

describe('explicit civil time conversion', () => {
  it('applies the entered offset and crosses UTC dates without using the machine timezone', () => {
    expect(parseLocalDateTime('2000-01-01', '01:30', 8).toISOString()).toBe('1999-12-31T17:30:00.000Z');
    expect(parseLocalDateTime('2024-03-20', '11:06', 8).toISOString()).toBe('2024-03-20T03:06:00.000Z');
    expect(parseLocalDateTime('2000-01-01', '00:15', 5.5).toISOString()).toBe('1999-12-31T18:45:00.000Z');
  });
  it('rejects impossible civil dates and clock values instead of silently rolling them', () => {
    expect(() => parseLocalDateTime('2023-02-29', '12:00', 8)).toThrow();
    expect(() => parseLocalDateTime('2024-04-31', '12:00', 8)).toThrow();
    expect(() => parseLocalDateTime('2024-02-29', '24:00', 8)).toThrow();
    expect(() => parseLocalDateTime('2024-02-29', '12:00', 15)).toThrow();
    expect(parseLocalDateTime('2024-02-29', '12:00', 0).toISOString()).toBe('2024-02-29T12:00:00.000Z');
  });
});

describe('geocentric true ecliptic coordinates', () => {
  it('places the Sun at the vernal point at the independently published HKO 2024 equinox', () => {
    // HKO Almanac 2024: March 20 11:06 HKT = 03:06 UTC.
    const chart = planetaryChart(new Date('2024-03-20T03:06:00Z'));
    const sun = chart.positions.find((p) => p.id === 'Sun')!;
    expect(angularDistance(sun.longitude, 0)).toBeLessThan(0.02);
    expect(
      chart.positions.every((p) => Number.isFinite(p.longitude) && p.longitude >= 0 && p.longitude < 360),
    ).toBe(true);
  });
  it('rejects invalid dates rather than displaying NaN positions', () => {
    expect(() => planetaryChart(new Date('bad'))).toThrow();
  });
  it('uses a shorter arc across Aries zero for composite positions', () => {
    expect(circularMidpoint(359, 1)).toBeCloseTo(0, 8);
    expect(circularMidpoint(1, 359)).toBeCloseTo(0, 8);
    expect(circularMidpoint(350, 30)).toBeCloseTo(10, 8);
  });
  it('reports antipodal midpoint ambiguity instead of choosing an arbitrary relationship point', () => {
    expect(() => circularMidpoint(0, 180)).toThrow();
  });
  it('finds cross-zero conjunctions and respects the requested orb', () => {
    const positions = [
      { id: 'A', name: '甲', longitude: 359 },
      { id: 'B', name: '乙', longitude: 1 },
    ];
    expect(findAspects(positions, undefined, 3)).toMatchObject([{ angle: 0, orb: 2 }]);
    expect(findAspects(positions, undefined, 1)).toHaveLength(0);
  });
  it('keeps both sides of cross-chart pairs instead of treating them as one natal chart', () => {
    expect(
      findAspects(
        [{ id: 'Sun', name: '太阳', longitude: 0 }],
        [{ id: 'Sun', name: '太阳', longitude: 120 }],
        1,
      ),
    ).toMatchObject([{ angle: 120, orb: 0 }]);
  });
  it('subtracts the explicit ayanamsa and normalizes through zero', () => {
    expect(toSidereal(5, 24)).toBe(341);
    expect(() => toSidereal(5, Number.NaN)).toThrow();
  });
  it('assigns lunar mansions and quarters at explicit boundaries', () => {
    expect(moonMansion(0)).toMatchObject({ index: 0, name: 'Ashwini', pada: 1 });
    expect(moonMansion(13.333334)).toMatchObject({ index: 1, name: 'Bharani', pada: 1 });
    expect(moonMansion(359.9)).toMatchObject({ index: 26, name: 'Revati', pada: 4 });
  });
});

describe('transparent symbolic exercises', () => {
  it('reduces all birth-date digits and keeps master numbers only when requested', () => {
    expect(lifePath('1990-01-01', true).value).toBe(3);
    expect(lifePath('2000-09-29', true).value).toBe(22);
    expect(lifePath('2000-09-29', false).value).toBe(4);
    expect(lifePath('1990-08-06', true).value).toBe(33);
    expect(lifePath('1990-08-06', false).value).toBe(6);
    expect(() => lifePath('2023-02-29', true)).toThrow();
  });
  it('can draw the whole 78-card deck exactly once and respects an upright-only reading', () => {
    const cards = drawTarot(78, false);
    expect(new Set(cards.map((c) => c.id)).size).toBe(78);
    expect(cards.every((c) => c.reversed === false)).toBe(true);
    expect(cards.filter((c) => c.arcana === 'major')).toHaveLength(22);
  });
  it('rejects an impossible draw size rather than returning duplicate cards', () => {
    expect(() => drawTarot(79)).toThrow();
    expect(() => drawTarot(0)).toThrow();
    expect(() => drawRunes(25)).toThrow();
  });
  it('draws from 24 Elder Futhark characters without adding a modern blank rune', () => {
    const runes = drawRunes(24);
    expect(new Set(runes.map((r) => r.glyph)).size).toBe(24);
    expect(runes.every((r) => r.glyph.trim().length > 0)).toBe(true);
  });
  it('returns one valid planet, sign and house for each astrology dice throw', () => {
    for (let i = 0; i < 20; i += 1) {
      const result = rollAstrologyDice();
      expect(result.house).toBeGreaterThanOrEqual(1);
      expect(result.house).toBeLessThanOrEqual(12);
      expect(result.planet.length).toBeGreaterThan(0);
      expect(result.sign.length).toBeGreaterThan(0);
    }
  });
});
