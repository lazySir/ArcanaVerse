import { describe, expect, it } from 'vitest';
import { AstroTime, e_tilt, Horizon, Observer, SiderealTime } from 'astronomy-engine';
import { angularDistance, planetaryChart, moonMansion } from './western';
import {
  anglesFromSidereal,
  chartHouses,
  houseNumber,
  houseCusps,
  lahiriAyanamsa,
  vimshottariTimeline,
} from './western-advanced';

describe('angles and explicitly selected house systems', () => {
  it('matches the equatorial horizon and meridian at cardinal sidereal angles', () => {
    expect(anglesFromSidereal(0, 0, 23.4393)).toMatchObject({ ascendant: 90, midheaven: 0 });
    expect(anglesFromSidereal(90, 0, 23.4393).ascendant).toBeCloseTo(180, 10);
    expect(anglesFromSidereal(90, 0, 23.4393).midheaven).toBeCloseTo(90, 10);
    expect(anglesFromSidereal(180, 0, 23.4393).ascendant).toBeCloseTo(270, 10);
  });
  it('places the calculated ascendant on the eastern horizon with independent horizontal conversion', () => {
    const date = new Date('2024-03-20T03:06:00Z');
    const chart = planetaryChart(date);
    for (const [latitude, longitude] of [
      [39.9, 116.4],
      [-33.9, 151.2],
      [0, -70],
    ]) {
      const houses = chartHouses(chart, latitude, longitude, 'equal');
      const lambda = (houses.ascendant * Math.PI) / 180;
      const eps = (e_tilt(new AstroTime(date)).tobl * Math.PI) / 180;
      const ra = (Math.atan2(Math.sin(lambda) * Math.cos(eps), Math.cos(lambda)) * 12) / Math.PI;
      const dec = (Math.asin(Math.sin(lambda) * Math.sin(eps)) * 180) / Math.PI;
      const horizon = Horizon(date, new Observer(latitude, longitude, 0), ra, dec);
      expect(Math.abs(horizon.altitude)).toBeLessThan(1e-7);
      expect(horizon.azimuth).toBeGreaterThan(0);
      expect(horizon.azimuth).toBeLessThan(180);
      expect(angularDistance(houses.siderealAngle, SiderealTime(date) * 15 + longitude)).toBeLessThan(1e-9);
    }
  });
  it('wraps whole signs and keeps an exact cusp in its following house', () => {
    const cusps = houseCusps(355, 'whole-sign');
    expect(cusps.slice(0, 3)).toEqual([330, 0, 30]);
    expect(houseNumber(359.9, cusps)).toBe(1);
    expect(houseNumber(0, cusps)).toBe(2);
    expect(houseNumber(329.999, cusps)).toBe(12);
    expect(houseCusps(355, 'equal').slice(0, 3)).toEqual([355, 25, 55]);
    expect(houseNumber(25, houseCusps(355, 'equal'))).toBe(2);
  });
  it('keeps every decimal equal-house cusp in its new house without shifting nearby points', () => {
    for (const ascendant of [0.1, 30.1, 149.9, 355.123456]) {
      const cusps = houseCusps(ascendant, 'equal');
      cusps.forEach((cusp, i) => {
        expect(houseNumber(cusp, cusps)).toBe(i + 1);
        expect(houseNumber(cusp - 1e-7, cusps)).toBe(i === 0 ? 12 : i);
      });
    }
  });
  it('rebuilds whole-sign cusps from sidereal ascendant rather than shifting tropical cusps', () => {
    const chart = planetaryChart(new Date('2000-01-01T12:00:00Z'));
    const houses = chartHouses(chart, 0, 0, 'whole-sign', 24);
    expect(houses.cusps.every((c) => c % 30 === 0)).toBe(true);
    expect(houses.cusps[0]).toBe(Math.floor(houses.ascendant / 30) * 30);
    expect(houses.planetHouses).toHaveProperty('Sun');
  });
  it('rejects polar and invalid coordinates rather than displaying arbitrary angles', () => {
    expect(() => anglesFromSidereal(270, 66.6, 23.4)).toThrow(/66/);
    expect(() => anglesFromSidereal(0, -90, 23.4)).toThrow();
    expect(() => chartHouses(planetaryChart(new Date('2000-01-01Z')), 39, 190, 'equal')).toThrow();
  });
});

describe('date-dependent approximate Lahiri precession', () => {
  it('recovers the documented true 1956 reference and independently published J2000 mean value', () => {
    const epoch = AstroTime.FromTerrestrialTime(2435553.5 - 2451545);
    expect(lahiriAyanamsa(epoch.date).value).toBeCloseTo(23 + 15 / 60 + 0.658 / 3600, 7);
    const j2000 = AstroTime.FromTerrestrialTime(0);
    // IAE 2019 reproduced in Swiss Ephemeris Appendix E: 23°51′25.53″ at J2000 TT, mean.
    expect(Math.abs(lahiriAyanamsa(j2000.date).mean - (23 + 51 / 60 + 25.53 / 3600))).toBeLessThan(0.001);
    expect(
      lahiriAyanamsa(new Date('2100-01-01Z')).value - lahiriAyanamsa(new Date('1900-01-01Z')).value,
    ).toBeGreaterThan(2.7);
  });
});

describe('Vimshottari angular-fraction major periods', () => {
  it('assigns every exact lunar-mansion and pada boundary consistently', () => {
    for (let quarter = 0; quarter < 108; quarter++) {
      const angle = (quarter * 10) / 3,
        mansion = moonMansion(angle);
      expect(mansion.index).toBe(Math.floor(quarter / 4));
      expect(mansion.pada).toBe((quarter % 4) + 1);
      expect(mansion.degree).toBeGreaterThanOrEqual(0);
      if (quarter % 4 === 0) {
        const dasha = vimshottariTimeline(new Date('2000-01-01Z'), angle);
        expect(dasha.elapsedFraction).toBe(0);
        expect(dasha.balanceYears).toBe(dasha.periods[0].years);
      }
      if (quarter > 0) expect(moonMansion(angle - 1e-7).pada).toBe(((quarter - 1) % 4) + 1);
    }
  });
  it('starts Ashwini with seven Ketu years and Bharani with twenty Venus years', () => {
    const birth = new Date('2000-01-01T00:00:00Z');
    const ketu = vimshottariTimeline(birth, 0, 360),
      venus = vimshottariTimeline(birth, 40 / 3, 365.25);
    expect(ketu.balanceYears).toBe(7);
    expect(ketu.periods[0]).toMatchObject({
      ruler: 'Ketu',
      years: 7,
      start: birth.toISOString(),
      end: '2006-11-25T00:00:00.000Z',
    });
    expect(venus.balanceYears).toBe(20);
    expect(venus.periods[0].ruler).toBe('Venus');
  });
  it('apportions half a mansion to half the initial period and preserves continuous boundaries', () => {
    const birth = new Date('2000-01-01T00:00:00Z');
    const timeline = vimshottariTimeline(birth, 20 / 3, 360);
    expect(timeline.balanceYears).toBeCloseTo(3.5, 10);
    expect(timeline.periods[0].end).toBe('2003-06-14T00:00:00.000Z');
    expect(timeline.periods.map((p) => p.ruler)).toEqual([
      'Ketu',
      'Venus',
      'Sun',
      'Moon',
      'Mars',
      'Rahu',
      'Jupiter',
      'Saturn',
      'Mercury',
    ]);
    for (let i = 1; i < timeline.periods.length; i++)
      expect(timeline.periods[i].start).toBe(timeline.periods[i - 1].end);
    expect(timeline.periods.reduce((sum, p) => sum + p.years, 0)).toBe(120);
  });
  it('keeps mansion boundaries stable and rejects unsupported year conventions', () => {
    const birth = new Date('2000-01-01Z');
    expect(vimshottariTimeline(birth, 360, 365.25).periods[0].ruler).toBe('Ketu');
    expect(() => vimshottariTimeline(birth, 1, 0)).toThrow();
    expect(() => vimshottariTimeline(new Date('bad'), 1, 360)).toThrow();
  });
});
