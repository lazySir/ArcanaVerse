import { describe, expect, it } from 'vitest';
import { calculateTime, resolveZonedDateTime, precessJ2000 } from './time';

describe('IANA civil clock conversion', () => {
  it('maps the J2000 noon UTC anchor from an east-eight clock', () => {
    const result = calculateTime({
      date: '2000-01-01',
      time: '20:00',
      timeZone: 'Asia/Shanghai',
      longitude: 120,
    });
    expect(result.utcIso).toBe('2000-01-01T12:00:00.000Z');
    expect(result.julianDayUtc).toBe(2451545);
    expect(result.offsetMinutes).toBe(480);
    expect(result.meanSolarDateTime).toBe('2000-01-01 20:00:00');
  });
  it('refuses nonexistent spring-forward local time', () => {
    expect(() =>
      resolveZonedDateTime({ date: '2024-03-10', time: '02:30', timeZone: 'America/New_York' }),
    ).toThrow(/不存在/);
  });
  it('requires explicit selection when a civil time occurs twice', () => {
    expect(() =>
      resolveZonedDateTime({ date: '2024-11-03', time: '01:30', timeZone: 'America/New_York' }),
    ).toThrow(/两次/);
    expect(
      resolveZonedDateTime({
        date: '2024-11-03',
        time: '01:30',
        timeZone: 'America/New_York',
        disambiguation: 'earlier',
      }).utcIso,
    ).toBe('2024-11-03T05:30:00.000Z');
    expect(
      resolveZonedDateTime({
        date: '2024-11-03',
        time: '01:30',
        timeZone: 'America/New_York',
        disambiguation: 'later',
      }).utcIso,
    ).toBe('2024-11-03T06:30:00.000Z');
  });
  it('accounts for historical China daylight saving time', () => {
    expect(
      resolveZonedDateTime({ date: '1991-07-01', time: '12:00', timeZone: 'Asia/Shanghai' }).offsetMinutes,
    ).toBe(540);
    expect(
      resolveZonedDateTime({ date: '1991-01-01', time: '12:00', timeZone: 'Asia/Shanghai' }).offsetMinutes,
    ).toBe(480);
  });
  it('handles fractional-hour zones', () => {
    expect(resolveZonedDateTime({ date: '2024-01-01', time: '12:00', timeZone: 'Asia/Kolkata' }).utcIso).toBe(
      '2024-01-01T06:30:00.000Z',
    );
  });
  it.each([
    { date: '2023-02-29', time: '12:00', timeZone: 'UTC' },
    { date: '2024-01-01', time: '24:00', timeZone: 'UTC' },
    { date: '2024-01-01', time: '12:00', timeZone: 'fake/zone' },
  ])('rejects malformed input instead of normalizing silently', (input) =>
    expect(() => resolveZonedDateTime(input)).toThrow(),
  );
});

describe('Solar clock and astronomy calculations', () => {
  it('uses east-positive longitude and separates its correction from equation of time', () => {
    const west = calculateTime({ date: '2024-11-03', time: '12:00', timeZone: 'UTC', longitude: -75 });
    const east = calculateTime({ date: '2024-11-03', time: '12:00', timeZone: 'UTC', longitude: 120 });
    expect(west.meanSolarDateTime).toBe('2024-11-03 07:00:00');
    expect(east.meanSolarDateTime).toBe('2024-11-03 20:00:00');
    expect(west.equationOfTimeMinutes).toBeGreaterThan(15);
    expect(west.equationOfTimeMinutes).toBeLessThan(17);
    expect(west.apparentSolarDateTime.slice(11, 16)).toBe('07:16');
  });
  it('finds the Sun close to zero longitude at the known 2024 equinox', () => {
    const result = calculateTime({ date: '2024-03-20', time: '03:06', timeZone: 'UTC', longitude: 0 });
    expect(Math.min(result.solarLongitude, 360 - result.solarLongitude)).toBeLessThan(0.02);
  });
  it('rejects longitude outside the Earth', () => {
    expect(() =>
      calculateTime({ date: '2024-01-01', time: '12:00', timeZone: 'UTC', longitude: 181 }),
    ).toThrow();
  });
  it('rotates a J2000 equator direction into the 2050 true equator of date', () => {
    const result = precessJ2000(0, 0, '2050-01-01T12:00:00.000Z');
    expect(result.raHours).toBeCloseTo(0.0427, 2);
    expect(result.decDegrees).toBeCloseTo(0.2783, 2);
    expect(result.angularShiftDegrees).toBeGreaterThan(0.65);
    expect(result.angularShiftDegrees).toBeLessThan(0.75);
  });
});
