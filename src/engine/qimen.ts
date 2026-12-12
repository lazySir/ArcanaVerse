import { LunarUtil, Solar } from 'lunar-typescript';

export type QimenDun = 'yang' | 'yin';
export interface QimenInput {
  date: string;
  time: string;
  dayBoundary: 'midnight' | 'zi-hour';
  juMode: 'chaibu' | 'manual';
  dun?: QimenDun;
  ju?: number;
}

export interface QimenPalace {
  number: number;
  name: string;
  direction: string;
  earthStem: string;
  heavenStems: string[];
  stars: string[];
  door: string | null;
  deity: string | null;
}

export interface QimenProvenance {
  schemaVersion: number;
  ruleVersion: string;
  engines: Record<string, string>;
  sourceUrls: string[];
  sourceCheckedDate: string;
  timeZone: 'UTC+08:00';
  convention: string;
}

export interface QimenBoard {
  dun: QimenDun;
  ju: number;
  hourGanzhi: string;
  xun: { head: string; hiddenStem: string; offset: number };
  chiefStar: { name: string; originalPalace: number; palace: number };
  chiefDoor: { name: string; originalPalace: number; rawPalace: number; palace: number };
  palaces: QimenPalace[];
  steps: string[];
  provenance: QimenProvenance;
}

export interface QimenResult extends QimenBoard {
  input: QimenInput;
  pillars: { year: string; month: string; day: string; hour: string };
  effectiveDayGanzhi: string;
  solarTerm: { name: string; at: string; nextName: string; nextAt: string };
  juDerivation: {
    mode: 'chaibu' | 'manual';
    fuTou: string;
    yuan: '上元' | '中元' | '下元';
    yuanIndex: number;
    table: number[];
    automaticDun: QimenDun;
    automaticJu: number;
  };
}

export const QIMEN_SOURCES: { title: string; url: string; note?: string }[] = [
  {
    title: '《遁甲演义》· 冬至阳遁时奇起例',
    url: 'https://www.shidianguji.com/zh/book/SK1616/chapter/1l9lopi0x6hpf',
    note: '原典阳二局丙午时：心符落离九、开使落艮八。其原日期采用超接，只核对排布内核。',
  },
  {
    title: '《遁甲演义》· 夏至阴遁时奇起例',
    url: 'https://www.shidianguji.com/zh/book/SK1616/chapter/1l9lopi0x6ucj',
    note: '原典阴三局丙申时：英符落中五寄坤二、景使落兑七。',
  },
  {
    title: '《遁甲演义》· 天乙直符吉凶神说',
    url: 'https://www.shidianguji.com/zh/book/SK1616/chapter/1l9lopi0x5sf7',
    note: '八神名称与阳顺阴逆布法；仅取排盘规则，不采用原文吉凶断语。',
  },
  {
    title: 'qimen-go · 拆补定局与转盘源码（固定版本）',
    url: 'https://github.com/deminzhang/qimen-go/blob/4d3f58fa0f401b5b3a337f119138e99e90685dda/xuan/qimen.go',
    note: 'MIT；对照当前节气定局、符头三元、值符值使与转盘算法，自行实现，不引入其运行代码。',
  },
  {
    title: 'qimen-go · 二十四节气局表与符头（固定版本）',
    url: 'https://github.com/deminzhang/qimen-go/blob/4d3f58fa0f401b5b3a337f119138e99e90685dda/xuan/qimen_defs.go',
    note: 'MIT；对照完整上中下元局表。',
  },
  {
    title: 'Taogram/taobi · 拆补与中宫方法源码（固定版本）',
    url: 'https://github.com/Taogram/taobi/blob/0be843be2190b5525d4591f843062a40dfc8b37b/src/pojo/taobi/TheArtOfBecomingInvisible.js',
    note: 'MPL-2.0；仅作独立规则交叉核对，未复制或翻译其实现。',
  },
  {
    title: 'lunar-typescript 1.8.7 · 节气与干支历法',
    url: 'https://github.com/6tail/lunar-typescript',
    note: '使用本地固定依赖计算UTC+08:00交节时刻，避免用固定公历日近似。',
  },
];

const STEMS = [...'甲乙丙丁戊己庚辛壬癸'];
const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];
const INSTRUMENTS = [...'戊己庚辛壬癸丁丙乙'];
// The nine-palace counting order and eight-palace rotation order are different.
const RING = [1, 8, 3, 4, 9, 2, 7, 6];
const HOME_NAMES = ['坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离'];
const HOME_DIRECTIONS = ['北', '西南', '东', '东南', '中', '西北', '西', '东北', '南'];
const HOME_STARS = ['天蓬', '天芮', '天冲', '天辅', '天禽', '天心', '天柱', '天任', '天英'];
const HOME_DOORS = ['休门', '死门', '伤门', '杜门', '', '开门', '惊门', '生门', '景门'];
const DEITIES = ['值符', '腾蛇', '太阴', '六合', '白虎', '玄武', '九地', '九天'];
const YUAN_NAMES = ['上元', '中元', '下元'] as const;
const TERM_NAMES = [
  '冬至',
  '小寒',
  '大寒',
  '立春',
  '雨水',
  '惊蛰',
  '春分',
  '清明',
  '谷雨',
  '立夏',
  '小满',
  '芒种',
  '夏至',
  '小暑',
  '大暑',
  '立秋',
  '处暑',
  '白露',
  '秋分',
  '寒露',
  '霜降',
  '立冬',
  '小雪',
  '大雪',
];
// Rows start at winter solstice; columns are 上、中、下元, without a signed dun.
const BUREAUS: readonly (readonly number[])[] = [
  [1, 7, 4],
  [2, 8, 5],
  [3, 9, 6],
  [8, 5, 2],
  [9, 6, 3],
  [1, 7, 4],
  [3, 9, 6],
  [4, 1, 7],
  [5, 2, 8],
  [4, 1, 7],
  [5, 2, 8],
  [6, 3, 9],
  [9, 3, 6],
  [8, 2, 5],
  [7, 1, 4],
  [2, 5, 8],
  [1, 4, 7],
  [9, 3, 6],
  [7, 1, 4],
  [6, 9, 3],
  [5, 8, 2],
  [6, 9, 3],
  [5, 8, 2],
  [4, 7, 1],
];
const TERM_ALIASES: Record<string, string> = {
  DA_XUE: '大雪',
  DONG_ZHI: '冬至',
  XIAO_HAN: '小寒',
  DA_HAN: '大寒',
  LI_CHUN: '立春',
  YU_SHUI: '雨水',
  JING_ZHE: '惊蛰',
};
const mod = (value: number, length: number) => ((value % length) + length) % length;
const host = (palace: number) => (palace === 5 ? 2 : palace);

function getProvenance(withCalendar = false): QimenProvenance {
  return {
    schemaVersion: 1,
    ruleVersion: 'arcanaverse-qimen-chaibu-rotating-kun-2026-12-03',
    engines: withCalendar
      ? { 'arcanaverse-qimen': '1.0.0', 'lunar-typescript': '1.8.7' }
      : { 'arcanaverse-qimen': '1.0.0' },
    sourceUrls: QIMEN_SOURCES.map((source) => source.url),
    sourceCheckedDate: '2026-12-03',
    timeZone: 'UTC+08:00',
    convention:
      '时家转盘；拆补按当前交节时刻与所选日界定符头三元；中五固定寄坤二，天禽随天芮并携中宫干。值使先由原宫飞九宫、再寄中；九星八门沿固定外环整体转动，八神阳顺阴逆。仅展示规则运算。',
  };
}

/** Independent pure board arrangement; no date-to-bureau assumption is involved. */
export function arrangeQimen(dun: QimenDun, ju: number, hourGanzhi: string): QimenBoard {
  if (dun !== 'yang' && dun !== 'yin') throw new Error('遁型须为阳遁或阴遁。');
  if (!Number.isInteger(ju) || ju < 1 || ju > 9) throw new Error('局数须为1至9的整数。');
  const hourIndex = LunarUtil.JIA_ZI.indexOf(hourGanzhi);
  if (hourIndex < 0) throw new Error('时柱须为六十甲子中的有效干支。');
  const direction = dun === 'yang' ? 1 : -1;
  const palaces: QimenPalace[] = HOME_NAMES.map((name, i) => ({
    number: i + 1,
    name,
    direction: HOME_DIRECTIONS[i],
    earthStem: '',
    heavenStems: [],
    stars: [],
    door: null,
    deity: null,
  }));
  INSTRUMENTS.forEach((stem, i) => {
    palaces[mod(ju - 1 + direction * i, 9)].earthStem = stem;
  });
  const xunIndex = Math.floor(hourIndex / 10);
  const xun = {
    head: LunarUtil.JIA_ZI[xunIndex * 10],
    hiddenStem: INSTRUMENTS[xunIndex],
    offset: hourIndex % 10,
  };
  const originalPalace = palaces.find((p) => p.earthStem === xun.hiddenStem)!.number;
  const hourStem = hourGanzhi[0] === '甲' ? xun.hiddenStem : hourGanzhi[0];
  const hourStemPalace = palaces.find((p) => p.earthStem === hourStem)!.number;
  const starPalace = host(hourStemPalace);
  const originRingIndex = RING.indexOf(host(originalPalace));
  const starRingIndex = RING.indexOf(starPalace);
  const starRotation = starRingIndex - originRingIndex;
  RING.forEach((sourcePalace, i) => {
    const target = palaces[RING[mod(i + starRotation, 8)] - 1];
    target.stars.push(HOME_STARS[sourcePalace - 1]);
    target.heavenStems.push(palaces[sourcePalace - 1].earthStem);
    if (sourcePalace === 2) {
      target.stars.push('天禽');
      target.heavenStems.push(palaces[4].earthStem);
    }
  });
  // Preserve originalPalace=5 until the nine-palace flying count is complete.
  const doorRawPalace = mod(originalPalace - 1 + direction * xun.offset, 9) + 1;
  const doorPalace = host(doorRawPalace);
  const doorRotation = RING.indexOf(doorPalace) - originRingIndex;
  RING.forEach((sourcePalace, i) => {
    palaces[RING[mod(i + doorRotation, 8)] - 1].door = HOME_DOORS[sourcePalace - 1];
  });
  DEITIES.forEach((deity, i) => {
    palaces[RING[mod(starRingIndex + direction * i, 8)] - 1].deity = deity;
  });
  const chiefStar = { name: HOME_STARS[originalPalace - 1], originalPalace, palace: starPalace };
  const chiefDoor = {
    name: HOME_DOORS[host(originalPalace) - 1],
    originalPalace,
    rawPalace: doorRawPalace,
    palace: doorPalace,
  };
  return {
    dun,
    ju,
    hourGanzhi,
    xun,
    chiefStar,
    chiefDoor,
    palaces,
    steps: [
      `${dun === 'yang' ? '阳' : '阴'}遁${ju}局：戊起${ju}宫，戊己庚辛壬癸丁丙乙按九宫${direction === 1 ? '顺' : '逆'}布。`,
      `${hourGanzhi}属${xun.head}旬，${xun.head}遁${xun.hiddenStem}；地盘${xun.hiddenStem}在${originalPalace}宫，取${chiefStar.name}为值符、${chiefDoor.name}为值使。`,
      `时干${hourGanzhi[0]}${hourGanzhi[0] === '甲' ? `以旬首仪${hourStem}代甲` : ''}在地盘${hourStemPalace}宫；值符随时干${hourStemPalace === 5 ? '寄坤二' : `落${starPalace}宫`}。九星携原地盘干整体转动，禽与中宫干随芮。`,
      `值使由旬首原宫${originalPalace}起，按${direction === 1 ? '阳顺' : '阴逆'}九宫计${xun.offset}步，落${doorRawPalace}宫${doorRawPalace === 5 ? '后寄坤二' : ''}；八门以此整体转动。`,
      `八神从值符实际落宫${starPalace}起，沿外环${direction === 1 ? '顺' : '逆'}排：值符、腾蛇、太阴、六合、白虎、玄武、九地、九天。`,
      '中五保留地盘干；天盘干、天禽随天芮寄于外环，不重复放置一颗天禽。',
    ],
    provenance: getProvenance(),
  };
}

function inputSolar(input: QimenInput): Solar {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error('请输入完整公历日期。');
  const [year, month, day] = input.date.split('-').map(Number);
  if (year < 1901 || year > 2099) throw new Error('当前支持1901–2099年，北京时间UTC+08:00。');
  if (month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate())
    throw new Error('此公历日期不存在。');
  if (!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(input.time))
    throw new Error('时间须为00:00–23:59，可附秒数。');
  const [hour, minute, second = 0] = input.time.split(':').map(Number);
  if (input.dayBoundary !== 'midnight' && input.dayBoundary !== 'zi-hour')
    throw new Error('请选择零时或23时换日。');
  if (input.juMode !== 'chaibu' && input.juMode !== 'manual') throw new Error('请选择拆补定局或手动定局。');
  return Solar.fromYmdHms(year, month, day, hour, minute, second);
}

/** Civil-clock UTC+08:00 chart. No true-solar-time correction or fortune judgments. */
export function calculateQimen(input: QimenInput): QimenResult {
  const solar = inputSolar(input);
  const lunar = solar.getLunar();
  const effectiveDayGanzhi =
    input.dayBoundary === 'zi-hour' ? lunar.getDayInGanZhiExact() : lunar.getDayInGanZhiExact2();
  const dayIndex = LunarUtil.JIA_ZI.indexOf(effectiveDayGanzhi);
  const fuTou = LunarUtil.JIA_ZI[Math.floor(dayIndex / 5) * 5];
  const yuanIndex = Math.floor(dayIndex / 5) % 3;
  // Explicitly derive hour stem from the selected effective day, including late 子时.
  const hourBranchIndex = Math.floor((solar.getHour() + 1) / 2) % 12;
  const dayStemIndex = STEMS.indexOf(effectiveDayGanzhi[0]);
  const hourGanzhi = STEMS[(2 * (dayStemIndex % 5) + hourBranchIndex) % 10] + BRANCHES[hourBranchIndex];
  const current = lunar.getPrevJieQi();
  const next = lunar.getNextJieQi();
  const solarTerm = {
    name: TERM_ALIASES[current.getName()] || current.getName(),
    at: current.getSolar().toYmdHms(),
    nextName: TERM_ALIASES[next.getName()] || next.getName(),
    nextAt: next.getSolar().toYmdHms(),
  };
  const termIndex = TERM_NAMES.indexOf(solarTerm.name);
  if (termIndex < 0) throw new Error('当前节气无法对应奇门局表。');
  const automaticDun: QimenDun = termIndex < 12 ? 'yang' : 'yin';
  const automaticJu = BUREAUS[termIndex][yuanIndex];
  if (input.juMode === 'manual' && (input.dun === undefined || input.ju === undefined))
    throw new Error('手动定局需同时选择遁型和1至9局。');
  const board = arrangeQimen(
    input.juMode === 'manual' ? input.dun! : automaticDun,
    input.juMode === 'manual' ? input.ju! : automaticJu,
    hourGanzhi,
  );
  return {
    ...board,
    input: { ...input },
    pillars: {
      year: lunar.getYearInGanZhiExact(),
      month: lunar.getMonthInGanZhiExact(),
      day: effectiveDayGanzhi,
      hour: hourGanzhi,
    },
    effectiveDayGanzhi,
    solarTerm,
    juDerivation: {
      mode: input.juMode,
      fuTou,
      yuan: YUAN_NAMES[yuanIndex],
      yuanIndex,
      table: [...BUREAUS[termIndex]],
      automaticDun,
      automaticJu,
    },
    steps: [
      `${solar.toYmdHms()}按UTC+08:00钟表时间计算；${input.dayBoundary === 'zi-hour' ? '23时' : '零时'}换日，日柱${effectiveDayGanzhi}，时柱${hourGanzhi}。时干随所选日干起。`,
      `当前节气${solarTerm.name}，交节时刻${solarTerm.at}；下一节气${solarTerm.nextName}为${solarTerm.nextAt}（均为UTC+08:00）。`,
      `日柱向前取最近甲日或己日为符头${fuTou}，属${YUAN_NAMES[yuanIndex]}；本节气上中下元局数为${BUREAUS[termIndex].join('、')}。`,
      `拆补候选为${automaticDun === 'yang' ? '阳' : '阴'}遁${automaticJu}局${input.juMode === 'manual' ? `；本次手动覆盖为${board.dun === 'yang' ? '阳' : '阴'}遁${board.ju}局` : '，采用当前节气，不把符头日期所属节气替代当前节气'}。`,
      ...board.steps,
    ],
    provenance: getProvenance(true),
  };
}
