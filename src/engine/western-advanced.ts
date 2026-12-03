import {
  AstroTime,
  e_tilt,
  SiderealTime,
  Rotation_ECT_EQJ,
  Rotation_EQJ_ECT,
  RotateVector,
  Vector,
} from 'astronomy-engine';
import { normalizeAngle, toSidereal, moonMansion } from './western';
import type { Chart } from './western';

const RAD = Math.PI / 180;
export type HouseSystem = 'whole-sign' | 'equal';
export type Houses = {
  system: HouseSystem;
  latitude: number;
  longitude: number;
  siderealAngle: number;
  ascendant: number;
  midheaven: number;
  cusps: number[];
  planetHouses: Record<string, number>;
  ayanamsa: number;
};

/** East-positive longitude; geometric horizon, without atmospheric refraction. */
export function anglesFromSidereal(siderealAngle: number, latitude: number, obliquity: number) {
  if (!Number.isFinite(latitude) || Math.abs(latitude) >= 66)
    throw new Error('宫位目前支持绝对纬度小于66°；极圈附近的上升交点需要另行约定。');
  if (!Number.isFinite(obliquity) || obliquity <= 0 || obliquity >= 30) throw new Error('黄赤交角无效。');
  const theta = normalizeAngle(siderealAngle) * RAD,
    phi = latitude * RAD,
    epsilon = obliquity * RAD;
  const a = Math.cos(phi) * Math.cos(theta);
  const b = Math.cos(phi) * Math.sin(theta) * Math.cos(epsilon) + Math.sin(phi) * Math.sin(epsilon);
  if (Math.hypot(a, b) < 1e-10) throw new Error('此刻地平圈与黄道交点退化，无法唯一确定上升点。');
  let asc = Math.atan2(-a, b);
  const eastProjection =
    -Math.sin(theta) * Math.cos(asc) + Math.cos(theta) * Math.cos(epsilon) * Math.sin(asc);
  if (Math.abs(eastProjection) < 1e-10) throw new Error('此刻上升点的东方分支无法稳定区分。');
  if (eastProjection < 0) asc += Math.PI;
  return {
    ascendant: normalizeAngle(asc / RAD),
    midheaven: normalizeAngle(Math.atan2(Math.sin(theta), Math.cos(theta) * Math.cos(epsilon)) / RAD),
  };
}

export function houseCusps(ascendant: number, system: HouseSystem): number[] {
  if (system !== 'whole-sign' && system !== 'equal') throw new Error('请选择整宫制或等宫制。');
  const asc = normalizeAngle(ascendant);
  const first = system === 'whole-sign' ? Math.floor(asc / 30) * 30 : asc;
  return Array.from({ length: 12 }, (_, i) => normalizeAngle(first + i * 30));
}

/** The 30-degree house intervals include the starting cusp and exclude the ending cusp. */
export function houseNumber(longitude: number, cusps: number[]): number {
  if (cusps.length !== 12 || !cusps.every(Number.isFinite)) throw new Error('需要十二个有效宫头。');
  const units = normalizeAngle(longitude - cusps[0]) / 30,
    nearest = Math.round(units);
  const stable =
    Math.abs(units - nearest) <= Number.EPSILON * Math.max(1, Math.abs(units)) * 8 ? nearest : units;
  return Math.floor(stable % 12) + 1;
}

/** Input chart remains tropical; each point is shifted into the chosen zodiac once. */
export function chartHouses(
  chart: Chart,
  latitude: number,
  longitude: number,
  system: HouseSystem,
  ayanamsa = 0,
): Houses {
  if (!Number.isFinite(longitude) || Math.abs(longitude) > 180)
    throw new Error('经度须在−180°至180°之间，东经为正。');
  const date = new Date(chart.utc);
  if (!Number.isFinite(date.getTime())) throw new Error('宫位需要一个真实的UTC时刻，不能用于数学组合盘。');
  const astroTime = new AstroTime(date),
    siderealAngle = normalizeAngle(SiderealTime(date) * 15 + longitude);
  const tropical = anglesFromSidereal(siderealAngle, latitude, e_tilt(astroTime).tobl);
  const ascendant = toSidereal(tropical.ascendant, ayanamsa),
    midheaven = toSidereal(tropical.midheaven, ayanamsa);
  const cusps = houseCusps(ascendant, system);
  return {
    system,
    latitude,
    longitude,
    siderealAngle,
    ascendant,
    midheaven,
    cusps,
    ayanamsa,
    planetHouses: Object.fromEntries(
      chart.positions.map((p) => [p.id, houseNumber(toSidereal(p.longitude, ayanamsa), cusps)]),
    ),
  };
}

/**
 * Approximation anchored to IAE's apparent Lahiri value at 1956-03-21 00:00 TT.
 * A fixed direction is transformed with Astronomy Engine's precession/nutation.
 * This is an ecliptic-plane projection, not Swiss Ephemeris's exact Lahiri algorithm.
 */
export function lahiriAyanamsa(date: Date) {
  if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() < 1899 || date.getUTCFullYear() > 2101)
    throw new Error('岁差模型支持1900至2100年前后的输入时刻。');
  const epoch = AstroTime.FromTerrestrialTime(2435553.5 - 2451545);
  const anchor = (23 + 15 / 60 + 0.658 / 3600) * RAD;
  const reference = RotateVector(
    Rotation_ECT_EQJ(epoch),
    new Vector(Math.cos(anchor), Math.sin(anchor), 0, epoch),
  );
  const time = new AstroTime(date),
    projected = RotateVector(Rotation_EQJ_ECT(time), reference);
  const value = normalizeAngle(Math.atan2(projected.y, projected.x) / RAD);
  return {
    value,
    mean: value - e_tilt(time).dpsi / 3600,
    method: 'Lahiri近似 · 1956历元 + Astronomy Engine岁差/章动',
    reference: '1956-03-21 00:00 TT · JD 2435553.5 · 真值23°15′00.658″',
  };
}

const DASHA_RULERS = [
  { ruler: 'Ketu', name: '计都', years: 7 },
  { ruler: 'Venus', name: '金星', years: 20 },
  { ruler: 'Sun', name: '太阳', years: 6 },
  { ruler: 'Moon', name: '月亮', years: 10 },
  { ruler: 'Mars', name: '火星', years: 7 },
  { ruler: 'Rahu', name: '罗睺', years: 18 },
  { ruler: 'Jupiter', name: '木星', years: 16 },
  { ruler: 'Saturn', name: '土星', years: 19 },
  { ruler: 'Mercury', name: '水星', years: 17 },
] as const;
export type DashaPeriod = {
  ruler: string;
  name: string;
  years: number;
  start: string;
  end: string;
  remainingAtBirth: number | null;
};

/** Angular-fraction convention. Durations use fixed days, never browser calendar years. */
export function vimshottariTimeline(birth: Date, siderealMoonLongitude: number, yearDays: number = 365.25) {
  if (!Number.isFinite(birth.getTime())) throw new Error('大运需要有效出生时刻。');
  if (yearDays !== 365.25 && yearDays !== 360) throw new Error('年长请选择365.25日或360日。');
  const mansion = moonMansion(siderealMoonLongitude),
    rulerIndex = mansion.index % 9;
  const elapsedFraction = mansion.degree / (360 / 27),
    first = DASHA_RULERS[rulerIndex];
  const balanceYears = first.years * (1 - elapsedFraction),
    yearMs = yearDays * 86_400_000;
  const firstStart = birth.getTime() - first.years * elapsedFraction * yearMs;
  const periods: DashaPeriod[] = [];
  let start = firstStart;
  for (let i = 0; i < 9; i++) {
    const ruler = DASHA_RULERS[(rulerIndex + i) % 9],
      end = start + ruler.years * yearMs;
    periods.push({
      ...ruler,
      start: new Date(Math.round(start)).toISOString(),
      end: new Date(Math.round(end)).toISOString(),
      remainingAtBirth: i === 0 ? balanceYears : null,
    });
    start = end;
  }
  return {
    birth: birth.toISOString(),
    mansion,
    yearDays,
    elapsedFraction,
    balanceYears,
    periods,
    rule: '27等宽月宿 · 月宿角度比例法 · 大运9段/完整周期120约定年 · 起点含、终点不含',
  };
}
