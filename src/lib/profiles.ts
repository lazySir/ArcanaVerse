import { calculateBazi } from '../engine/chinese';
import { normalizeChartTime } from '../engine/time';
import type { TimeSettings } from '../engine/time';
import { validDailyDate } from './daily';
import { dateInDailyZone } from '../engine/daily';

export const PROFILE_KEY = 'arcanaverse.profiles.v1';
export type LifeEvent = { id: string; date: string; title: string };
export interface Profile extends Omit<TimeSettings, 'enabled'> {
  id: string;
  name: string;
  tag: string;
  date: string;
  time: string;
  gender?: 'male' | 'female';
  daySect: 1 | 2;
  luckSect: 1 | 2;
  city: string;
  latitude: number;
  events: LifeEvent[];
}
export type ProfileStore = { profiles: Profile[]; activeId: string };
export function emptyProfile(): Profile {
  return {
    id: crypto.randomUUID(),
    name: '',
    tag: '自己',
    date: '',
    time: '',
    daySect: 2,
    luckSect: 2,
    city: '',
    longitude: 120,
    latitude: 0,
    timeZone: 'Asia/Shanghai',
    clockBasis: 'utc8',
    disambiguation: 'reject',
    events: [],
  };
}
const clock = /^([01]\d|2[0-3]):[0-5]\d$/;
const validId = (id: unknown) => typeof id === 'string' && /^[\w-]{1,80}$/.test(id);
const label = (v: unknown, max: number) => typeof v === 'string' && !!v.trim() && v.length <= max;
export function profileTime(p: Profile) {
  if (!p.city.trim() && p.clockBasis !== 'utc8')
    throw new Error('太阳时需要出生地经度，请先选择或填写出生城市。');
  if (!p.time) throw new Error('出生时刻未确定，请先比较候选时刻。');
  const result = normalizeChartTime(
    { date: p.date, time: p.time },
    {
      enabled: true,
      timeZone: p.timeZone,
      longitude: p.longitude,
      clockBasis: p.clockBasis,
      disambiguation: p.disambiguation,
    },
  );
  if (![result.calendarInput.date, result.pillarInput.date].every(validDailyDate))
    throw new Error('换算后的日期超出 1901–2099 年。');
  return result;
}
function validateProfile(p: Profile) {
  if (!p || !validId(p.id) || !label(p.name, 36) || !label(p.tag, 16))
    throw new Error('请检查档案名称和关系标签。');
  if (
    !validDailyDate(p.date) ||
    p.date > dateInDailyZone() ||
    typeof p.time !== 'string' ||
    (p.time !== '' && !clock.test(p.time))
  )
    throw new Error('请检查出生日期和时间，日期应在 1901 年至今天之间。');
  if (
    ![1, 2].includes(p.daySect) ||
    ![1, 2].includes(p.luckSect) ||
    (p.gender !== undefined && !['male', 'female'].includes(p.gender)) ||
    !['utc8', 'meanSolar', 'apparentSolar'].includes(p.clockBasis) ||
    !['earlier', 'later', 'reject'].includes(p.disambiguation)
  )
    throw new Error('请检查排盘选项。');
  if (
    typeof p.city !== 'string' ||
    p.city.length > 80 ||
    !label(p.timeZone, 80) ||
    !Number.isFinite(p.longitude) ||
    !Number.isFinite(p.latitude) ||
    Math.abs(p.longitude) > 180 ||
    Math.abs(p.latitude) > 90
  )
    throw new Error('请检查出生地、时区和经纬度。');
  if (!p.city.trim() && (p.city !== '' || p.clockBasis !== 'utc8'))
    throw new Error('请填写出生城市与坐标，或选择东八区标准时。');
  try {
    new Intl.DateTimeFormat('zh-CN', { timeZone: p.timeZone });
  } catch {
    throw new Error('无法识别时区，请按 Asia/Shanghai 这样的格式填写。');
  }
  if (
    !Array.isArray(p.events) ||
    p.events.length > 120 ||
    new Set(p.events.map((e) => e?.id)).size !== p.events.length ||
    !p.events.every((e) => e && validId(e.id) && validDailyDate(e.date) && label(e.title, 120))
  )
    throw new Error('请检查人生事件的日期、内容和数量，最多 120 条。');
}
export function parseProfiles(raw: string | null): ProfileStore {
  if (raw === null) return { activeId: '', profiles: [] };
  if (raw.length > 1_000_000) throw new Error('档案容量超限，原始数据已保留。');
  let data: ProfileStore;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('档案格式异常，原始数据已保留。');
  }
  if (!data || !Array.isArray(data.profiles) || data.profiles.length > 30)
    throw new Error('档案格式异常或超出 30 份上限。');
  data.profiles.forEach((p) => {
    validateProfile(p);
    if (p.time) profileTime(p);
  });
  const ids = new Set(data.profiles.map((p) => p.id));
  if (ids.size !== data.profiles.length || (ids.size ? !ids.has(data.activeId) : data.activeId !== ''))
    throw new Error('档案编号重复或当前档案不存在。');
  return data;
}
export function writeProfiles(
  next: ProfileStore,
  expected: string | null,
  storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage,
) {
  const raw = JSON.stringify(next);
  parseProfiles(raw);
  const previous = storage.getItem(PROFILE_KEY);
  parseProfiles(previous);
  if (previous !== expected) throw new Error('档案在其他页面有变化，请刷新后再试。');
  storage.setItem(PROFILE_KEY, raw);
  return raw;
}
export function putProfile(store: ProfileStore, p: Profile): ProfileStore {
  validateProfile(p);
  if (p.time) profileTime(p);
  const profiles = [p, ...store.profiles.filter((existing) => existing.id !== p.id)];
  return parseProfiles(JSON.stringify({ activeId: p.id, profiles }));
}
export function removeProfile(store: ProfileStore, id: string): ProfileStore {
  const profiles = store.profiles.filter((p) => p.id !== id);
  return { profiles, activeId: id === store.activeId ? (profiles[0]?.id ?? '') : store.activeId };
}
/** Deliberately sampled clocks, not a proof for all minutes or a rectification. */
export function compareHours(profile: Profile, from: string, to: string) {
  if (!clock.test(from) || !clock.test(to) || to < from) throw new Error('请选择同一天内从早到晚的时段。');
  const times = new Set([from, to]);
  for (let h = 0; h < 24; h++) {
    const t = String(h).padStart(2, '0') + ':00';
    if (t > from && t < to) times.add(t);
  }
  const samples = [...times].sort().map((time) => {
    const ctx = profileTime({ ...profile, time });
    const result = calculateBazi({
      ...ctx.pillarInput,
      calendarInput: ctx.calendarInput,
      daySect: profile.daySect,
      gender: profile.gender ?? 'male',
    });
    return { time, pillars: result.pillars.map((p) => p.ganzhi) };
  });
  return {
    samples,
    distinct: [0, 1, 2, 3].map((i) => Array.from(new Set(samples.map((row) => row.pillars[i])))),
  };
}
