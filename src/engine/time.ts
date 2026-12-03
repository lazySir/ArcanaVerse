import {
  Body,
  EquatorFromVector,
  GeoVector,
  MakeTime,
  RotateVector,
  Rotation_EQJ_EQD,
  SiderealTime,
  SunPosition,
  Vector,
} from 'astronomy-engine';

export interface ZonedTimeInput {
  date: string;
  time: string;
  timeZone: string;
  disambiguation?: 'reject' | 'earlier' | 'later';
}
export interface ResolvedTime {
  utcIso: string;
  offsetMinutes: number;
  ambiguous: boolean;
  alternatives: string[];
  timeZone: string;
}
export interface TimeInput extends ZonedTimeInput {
  longitude: number;
}
export interface TimeResult extends ResolvedTime {
  kind: 'time';
  input: TimeInput;
  julianDayUtc: number;
  utc8DateTime: string;
  meanSolarDateTime: string;
  apparentSolarDateTime: string;
  equationOfTimeMinutes: number;
  longitudeCorrectionMinutes: number;
  totalSolarCorrectionMinutes: number;
  solarLongitude: number;
  greenwichSiderealHours: number;
  notes: string[];
}
export interface TimeSettings {
  enabled: boolean;
  timeZone: string;
  longitude: number;
  disambiguation: 'reject' | 'earlier' | 'later';
  clockBasis: 'utc8' | 'meanSolar' | 'apparentSolar';
}
export interface ChartTimeContext {
  original: { date: string; time: string };
  settings: TimeSettings;
  result: TimeResult;
  calendarInput: { date: string; time: string };
  pillarInput: { date: string; time: string };
}
export const TIME_SOURCES = [
  { label: 'IANA · 时区数据库', url: 'https://www.iana.org/time-zones' },
  {
    label: 'Astronomy Engine · 坐标与天文算法',
    url: 'https://github.com/cosinekitty/astronomy/tree/master/source/js',
  },
  { label: 'NOAA · 太阳时与均时差定义', url: 'https://gml.noaa.gov/grad/solcalc/calcdetails.html' },
];
const MINUTE = 60_000,
  DAY = 86_400_000;
function validateDateTime(date: string, time: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    throw new Error('请填写完整日期与 00:00–23:59 的钟点。');
  const [year, month, day] = date.split('-').map(Number),
    [hour, minute] = time.split(':').map(Number);
  if (
    year < 1901 ||
    year > 2099 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > new Date(Date.UTC(year, month, 0)).getUTCDate()
  )
    throw new Error('日期无效；当前范围为 1901–2099 年。');
  return Date.UTC(year, month - 1, day, hour, minute);
}
function zoneFormatter(timeZone: string) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
  } catch {
    throw new Error('无法识别此 IANA 时区，请使用如 Asia/Shanghai 的名称。');
  }
}
function zonedWallMillis(formatter: Intl.DateTimeFormat, instant: number): number {
  const parts = Object.fromEntries(
    formatter
      .formatToParts(new Date(instant))
      .filter((p) => p.type !== 'literal')
      .map((p) => [p.type, Number(p.value)]),
  );
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}
export function resolveZonedDateTime(input: ZonedTimeInput): ResolvedTime {
  const wall = validateDateTime(input.date, input.time),
    formatter = zoneFormatter(input.timeZone);
  const offsets = new Set<number>();
  // Sampling either side discovers both offsets at DST transitions, including half-hour changes.
  for (let hours = -48; hours <= 48; hours += 6) {
    const instant = wall + hours * 60 * MINUTE;
    offsets.add(zonedWallMillis(formatter, instant) - instant);
  }
  const candidates = [...offsets]
    .map((offset) => wall - offset)
    .filter((instant) => zonedWallMillis(formatter, instant) === wall)
    .sort((a, b) => a - b);
  if (!candidates.length) throw new Error('此当地钟点不存在（夏令时向前跳时或时区变更）；请核对原始记录。');
  if (candidates.length > 1 && (!input.disambiguation || input.disambiguation === 'reject'))
    throw new Error('此当地钟点出现两次。请选择较早一次或较晚一次，才能确定唯一时刻。');
  if (input.disambiguation && !['reject', 'earlier', 'later'].includes(input.disambiguation))
    throw new Error('重复时刻选择无效。');
  const utc = input.disambiguation === 'later' ? candidates[candidates.length - 1] : candidates[0];
  return {
    utcIso: new Date(utc).toISOString(),
    offsetMinutes: (wall - utc) / MINUTE,
    ambiguous: candidates.length > 1,
    alternatives: candidates.map((x) => new Date(x).toISOString()),
    timeZone: formatter.resolvedOptions().timeZone,
  };
}
const formatClock = (millis: number) =>
  new Date(Math.round(millis / 1000) * 1000).toISOString().slice(0, 19).replace('T', ' ');
export function calculateTime(input: TimeInput): TimeResult {
  if (!Number.isFinite(input.longitude) || input.longitude < -180 || input.longitude > 180)
    throw new Error('经度须在西经 180° 到东经 180° 之间，东经为正。');
  const resolved = resolveZonedDateTime(input),
    date = new Date(resolved.utcIso),
    millis = date.getTime();
  const greenwichSiderealHours = SiderealTime(date);
  const sunEquator = EquatorFromVector(RotateVector(Rotation_EQJ_EQD(date), GeoVector(Body.Sun, date, true)));
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  // Apparent solar time = 12h + apparent sidereal time - apparent Sun RA.
  // Signed difference is wrapped across midnight to the nearest +/-12 hours.
  const equationOfTimeMinutes =
    (((12 + greenwichSiderealHours - sunEquator.ra - utcHours + 36) % 24) - 12) * 60;
  const longitudeCorrectionMinutes = input.longitude * 4 - resolved.offsetMinutes;
  const meanMillis = millis + input.longitude * 4 * MINUTE;
  return {
    kind: 'time',
    input: { ...input },
    ...resolved,
    julianDayUtc: millis / DAY + 2440587.5,
    utc8DateTime: formatClock(millis + 480 * MINUTE),
    meanSolarDateTime: formatClock(meanMillis),
    apparentSolarDateTime: formatClock(meanMillis + equationOfTimeMinutes * MINUTE),
    equationOfTimeMinutes,
    longitudeCorrectionMinutes,
    totalSolarCorrectionMinutes: longitudeCorrectionMinutes + equationOfTimeMinutes,
    solarLongitude: SunPosition(date).elon,
    greenwichSiderealHours,
    notes: [
      '时区与历史夏令时由当前运行环境的 IANA/ICU 数据处理；历史数据库可能随版本更新，时区边界地点应核对原始记录。',
      '经度东正西负。地方平太阳时 = UTC + 经度 × 4 分钟；地方视太阳时 = 平太阳时 + 均时差。偏移中已包含所选日期的夏令时。',
      '均时差由 Astronomy Engine 2.1.19 的太阳视赤经与格林尼治视恒星时求差，使用日期真赤道坐标，含岁差、章动及光行差处理。UTC 近似 UT1；未接入实时地球自转参数，不承诺亚秒精度。',
      '太阳黄经为地心视黄经（日期真黄道/春分点）；不是恒星黄道星座。JD 为 UTC 时间标度，不是 TT。界面秒数是计算值的显示精度。',
    ],
  };
}
export function precessJ2000(raHours: number, decDegrees: number, utcIso: string) {
  if (
    !Number.isFinite(raHours) ||
    raHours < 0 ||
    raHours >= 24 ||
    !Number.isFinite(decDegrees) ||
    decDegrees < -90 ||
    decDegrees > 90
  )
    throw new Error('J2000 赤经应为 0–24 小时（不含 24），赤纬应为 −90° 至 90°。');
  const date = new Date(utcIso);
  if (!Number.isFinite(date.getTime())) throw new Error('目标时刻无效。');
  const ra = (raHours * Math.PI) / 12,
    dec = (decDegrees * Math.PI) / 180;
  const initial = new Vector(
    Math.cos(dec) * Math.cos(ra),
    Math.cos(dec) * Math.sin(ra),
    Math.sin(dec),
    MakeTime(date),
  );
  const rotated = RotateVector(Rotation_EQJ_EQD(date), initial),
    equator = EquatorFromVector(rotated);
  const dot = initial.x * rotated.x + initial.y * rotated.y + initial.z * rotated.z;
  return {
    raHours: equator.ra,
    decDegrees: equator.dec,
    angularShiftDegrees: (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI,
    convention: 'J2000 平赤道 → 日期真赤道（岁差 + 章动）；只旋转方向，不计算恒星自行、视差与径向速度。',
  };
}
export function normalizeChartTime(
  input: { date: string; time: string },
  settings: TimeSettings,
): ChartTimeContext {
  const result = calculateTime({
    ...input,
    timeZone: settings.timeZone,
    longitude: settings.longitude,
    disambiguation: settings.disambiguation,
  });
  const clock =
    settings.clockBasis === 'meanSolar'
      ? result.meanSolarDateTime
      : settings.clockBasis === 'apparentSolar'
        ? result.apparentSolarDateTime
        : result.utc8DateTime;
  return {
    original: { ...input },
    settings: { ...settings },
    result,
    calendarInput: { date: result.utc8DateTime.slice(0, 10), time: result.utc8DateTime.slice(11, 16) },
    pillarInput: { date: clock.slice(0, 10), time: clock.slice(11, 16) },
  };
}
