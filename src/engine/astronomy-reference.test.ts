import { describe, expect, it } from 'vitest';
import horizons from '../data/fixtures/jpl-horizons.json';
import { calculateTime } from './time';
import { planetaryChart } from './western';

// These expected values are a frozen NASA/JPL Horizons API response, not values
// generated with astronomy-engine. The fixture retains each URL and raw response.
// Query 31 is geocentric apparent IAU76/80 ecliptic-of-date longitude/latitude.
// Both instants are after 1962, so Horizons TIME_TYPE=UT means UTC here.
const RAD = Math.PI / 180;
const ONE_ARCMINUTE = 1 / 60;
const expectedBodies = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
];
const referenceCases = horizons.records.flatMap((record) =>
  record.rows.map((row, index) => ({
    body: record.body,
    utc: horizons.instants[index].utc,
    ...row,
  })),
);

function circularErrorDegrees(actual: number, expected: number) {
  const difference = (actual - expected) * RAD;
  return Math.abs(Math.atan2(Math.sin(difference), Math.cos(difference)) / RAD);
}

function longitudeToleranceDegrees(latitude: number) {
  // Astronomy Engine v2.1.19 documents one-arcminute directional accuracy.
  // A longitude coordinate has a cos(latitude) projection. This spherical
  // bound is chosen from that published accuracy, not from observed residuals.
  // It tests longitude only; it does not claim to validate the full 3-D direction.
  return Math.asin(Math.sin(ONE_ARCMINUTE * RAD) / Math.cos(latitude * RAD)) / RAD;
}

describe('independent NASA/JPL Horizons reference', () => {
  it('retains two UTC instants and all ten independently fetched target centers', () => {
    expect(horizons.instants.map((instant) => instant.utc)).toEqual([
      '2000-01-01T12:00:00.000Z',
      '2024-03-20T03:06:00.000Z',
    ]);
    expect(horizons.records.map((record) => record.body)).toEqual(expectedBodies);
    for (const record of horizons.records) {
      expect(record.apiSignature.source).toBe('NASA/JPL Horizons API');
      expect(record.rows).toHaveLength(2);
      expect(record.rawResponse).toContain('Center-site name: GEOCENTRIC');
      expect(record.rawResponse).toContain('$$SOE');
      expect(record.rawResponse).toContain('$$EOE');
      record.rows.forEach((row, index) => {
        expect(row.julianDayUtc).toBe(horizons.instants[index].julianDayUtc);
      });
    }
  });

  it.each(referenceCases)('$body longitude at $utc agrees within the published accuracy', (reference) => {
    const chart = planetaryChart(new Date(reference.utc));
    const position = chart.positions.find((candidate) => candidate.id === reference.body);
    expect(position).toBeDefined();
    const error = circularErrorDegrees(position!.longitude, reference.longitudeDegrees);
    const tolerance = longitudeToleranceDegrees(reference.latitudeDegrees);
    expect(error, `${reference.body} longitude error: ${error * 3600} arcseconds`).toBeLessThanOrEqual(
      tolerance,
    );
  });

  it.each(referenceCases.filter((reference) => reference.body === 'Sun'))(
    'time tool solar longitude and JD agree with Horizons at $utc',
    (reference) => {
      const result = calculateTime({
        date: reference.utc.slice(0, 10),
        time: reference.utc.slice(11, 16),
        timeZone: 'UTC',
        longitude: 0,
      });
      expect(result.utcIso).toBe(reference.utc);
      // The API prints JD to nine decimal places (about 86 microseconds).
      expect(Math.abs(result.julianDayUtc - reference.julianDayUtc)).toBeLessThanOrEqual(1e-9);
      expect(circularErrorDegrees(result.solarLongitude, reference.longitudeDegrees)).toBeLessThanOrEqual(
        longitudeToleranceDegrees(reference.latitudeDegrees),
      );
    },
  );
});
