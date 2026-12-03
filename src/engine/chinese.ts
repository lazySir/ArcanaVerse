import { Lunar, LunarMonth, LunarUtil, Solar } from 'lunar-typescript';
import { astro } from 'iztro';
import type { ConfigMutagens } from 'iztro/lib/data/types';

export type Element = '木' | '火' | '土' | '金' | '水';
export type Gender = 'male' | 'female';
export type ZiweiStem = '甲' | '乙' | '丙' | '丁' | '戊' | '己' | '庚' | '辛' | '壬' | '癸';
export type ZiweiMutagenTable = Record<ZiweiStem, [string, string, string, string]>;
export const DEFAULT_ZIWEI_MUTAGENS: ZiweiMutagenTable = {
  甲: ['廉贞', '破军', '武曲', '太阳'],
  乙: ['天机', '天梁', '紫微', '太阴'],
  丙: ['天同', '天机', '文昌', '廉贞'],
  丁: ['太阴', '天同', '天机', '巨门'],
  戊: ['贪狼', '太阴', '右弼', '天机'],
  己: ['武曲', '贪狼', '天梁', '文曲'],
  庚: ['太阳', '武曲', '太阴', '天同'],
  辛: ['巨门', '太阳', '文曲', '文昌'],
  壬: ['天梁', '紫微', '左辅', '武曲'],
  癸: ['破军', '巨门', '太阴', '贪狼'],
};
export const ZIWEI_MUTAGEN_STARS = [
  '紫微',
  '天机',
  '太阳',
  '武曲',
  '天同',
  '廉贞',
  '天府',
  '太阴',
  '贪狼',
  '巨门',
  '天相',
  '天梁',
  '七杀',
  '破军',
  '文昌',
  '文曲',
  '左辅',
  '右弼',
];
export interface ChineseProvenance {
  schemaVersion: number;
  ruleVersion: string;
  engines: Record<string, string>;
  sourceUrls: string[];
  sourceCheckedDate: string;
}
const provenance = (ziwei = false): ChineseProvenance => ({
  schemaVersion: 1,
  ruleVersion: 'arcanaverse-chinese-2026-12-03',
  engines: ziwei ? { 'lunar-typescript': '1.8.7', iztro: '2.6.5' } : { 'lunar-typescript': '1.8.7' },
  sourceCheckedDate: '2026-12-03',
  sourceUrls: ziwei
    ? [
        'https://github.com/SylarLong/iztro',
        'https://github.com/SylarLong/iztro/blob/main/src/data/heavenlyStems.ts',
        'https://github.com/SylarLong/iztro/blob/main/src/data/types/astro.ts',
      ]
    : [
        'https://6tail.cn/calendar/lunar.bazi.html',
        'https://6tail.cn/calendar/lunar.jieqi.html',
        'https://www.hko.gov.hk/en/gts/time/conversion.htm',
      ],
});
export interface ChineseInput {
  date: string;
  time: string;
}
export interface LunarCalendarInput {
  calendarType: 'lunar';
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
  time: string;
}
export interface BaziInput extends ChineseInput {
  gender: Gender;
  daySect?: 1 | 2;
  luckSect?: 1 | 2;
  calendarInput?: ChineseInput;
  analysisMode?: 'seasonal' | 'none';
}
export type BaziOptions = Required<Omit<BaziInput, 'calendarInput'>> & Pick<BaziInput, 'calendarInput'>;
export interface ZiweiInput extends ChineseInput {
  gender: Gender;
  targetDate: string;
  algorithm?: 'default' | 'zhongzhou';
  ziweiDayDivide?: 'current' | 'forward';
  yearDivide?: 'normal' | 'exact';
  fixLeap?: boolean;
  mutagenPreset?: 'default' | 'custom';
  mutagenTable?: ZiweiMutagenTable;
}
export interface SolarTerm {
  name: string;
  dateTime: string;
  julianDayUtc: number;
}
export interface CalendarResult {
  kind: 'calendar';
  input: ChineseInput;
  lunarInput?: LunarCalendarInput;
  solarDateTime: string;
  weekday: string;
  lunar: { year: number; month: number; day: number; text: string; isLeapMonth: boolean };
  lunarYearGanzhi: string;
  solarYearGanzhi: string;
  monthGanzhi: string;
  dayGanzhi: string;
  timeGanzhi: string;
  zodiac: string;
  julianDayUtc: number;
  currentTerm: SolarTerm;
  nextTerm: SolarTerm;
  terms: SolarTerm[];
  festivals: string[];
  convention: string;
  provenance: ChineseProvenance;
}
export interface HiddenStem {
  stem: string;
  element: Element;
  god: string;
}
export interface Pillar {
  name: string;
  ganzhi: string;
  stem: string;
  branch: string;
  stemGod: string;
  hiddenStems: HiddenStem[];
  elements: string;
  nayin: string;
  stage: string;
  voidBranches: string;
}
export interface BaziMonth {
  name: string;
  ganzhi: string;
  voidBranches: string;
}
export interface BaziYear {
  year: number;
  age: number;
  ganzhi: string;
  months: BaziMonth[];
}
export interface BaziDecade {
  ganzhi: string;
  startYear: number;
  endYear: number;
  startAge: number;
  endAge: number;
  years: BaziYear[];
}
export interface BaziAnalysis {
  model: string;
  season: string;
  baseWeights: Record<Element, number>;
  weightedElements: Record<Element, number>;
  supportRatio: number;
  strength: string;
  usefulCandidates: Element[];
  destabilizingCandidates: Element[];
  patternCandidate: string;
  evidence: string[];
  limits: string[];
  principleSource: { title: string; url: string; scope: string };
}
export interface BaziResult {
  kind: 'bazi';
  input: BaziOptions;
  calendar: CalendarResult;
  pillars: Pillar[];
  analysis: BaziAnalysis | null;
  elementCounts: Record<Element, number>;
  relations: string[];
  dayMaster: string;
  luck: {
    forward: boolean;
    startDate: string;
    after: { years: number; months: number; days: number; hours: number };
    decades: BaziDecade[];
  };
  methodNotes: string[];
  provenance: ChineseProvenance;
}
export interface ZiweiStar {
  name: string;
  brightness: string;
  mutagen: string;
  type: string;
}
export interface ZiweiPalace {
  index: number;
  name: string;
  stem: string;
  branch: string;
  bodyPalace: boolean;
  originalPalace: boolean;
  majorStars: ZiweiStar[];
  minorStars: ZiweiStar[];
  otherStars: ZiweiStar[];
  ageRange: [number, number];
  decadalGanzhi: string;
  smallLimitAges: number[];
  growthStage: string;
  scholarlyStar: string;
  yearlyStar: string;
  generalStar: string;
}
export interface ZiweiTransit {
  name: string;
  ganzhi: string;
  palaceName: string;
  mutagens: string[];
}
export interface ZiweiFlyingTransform {
  sourceIndex: number;
  sourcePalace: string;
  sourceStem: string;
  transformation: string;
  star: string;
  targetIndex: number;
  targetPalace: string;
  targetBranch: string;
  isSelf: boolean;
}
export interface ZiweiResult {
  kind: 'ziwei';
  input: Required<ZiweiInput>;
  lunarDate: string;
  chineseDate: string;
  timeLabel: string;
  timeRange: string;
  soul: string;
  body: string;
  soulBranch: string;
  bodyBranch: string;
  fiveElementsClass: string;
  palaces: ZiweiPalace[];
  mutagens: { star: string; transformation: string; palace: string }[];
  decades: { name: string; ganzhi: string; ageRange: [number, number]; yearRange: [number, number] }[];
  transits: ZiweiTransit[];
  nominalAge: number;
  methodNotes: string[];
  flyingTransforms: ZiweiFlyingTransform[];
  provenance: ChineseProvenance;
}

export const CHINESE_SOURCES = [
  { label: '香港天文台 · 公农历对照', url: 'https://www.hko.gov.hk/tc/gts/time/conversion.htm' },
  { label: 'lunar · 历法与八字接口', url: 'https://6tail.cn/calendar/api.html' },
  { label: 'iztro · 紫微排盘源码', url: 'https://github.com/SylarLong/iztro' },
  {
    label: 'iztro · 安星与流派配置源码',
    url: 'https://github.com/SylarLong/iztro/blob/main/src/data/types/astro.ts',
  },
];
export const CHINESE_CONVENTION =
  '支持对应公历 1901–2099 的日期；默认钟点为 UTC+08:00 标准时。启用时区或太阳时选项时，换算过程随结果列出。节气时刻同为 UTC+08:00；JD 单独换算为 UTC。';

function parseInput(input: ChineseInput): Solar {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error('请输入完整公历日期。');
  const [year, month, day] = input.date.split('-').map(Number);
  if (year < 1901 || year > 2099) throw new Error('当前支持 1901–2099 年。');
  if (month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate())
    throw new Error('此公历日期不存在，请检查月份与日期。');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) throw new Error('请输入 00:00–23:59 的有效时间。');
  const [hour, minute] = input.time.split(':').map(Number);
  return Solar.fromYmdHms(year, month, day, hour, minute, 0);
}
function validateGender(gender: Gender) {
  if (gender !== 'male' && gender !== 'female') throw new Error('请选择传统排运使用的男或女。');
}
function validateSect(value: number) {
  if (value !== 1 && value !== 2) throw new Error('换日与起运规则只能为 1 或 2。');
}
const termAliases: Record<string, string> = {
  DA_XUE: '大雪',
  DONG_ZHI: '冬至',
  XIAO_HAN: '小寒',
  DA_HAN: '大寒',
  LI_CHUN: '立春',
  YU_SHUI: '雨水',
  JING_ZHE: '惊蛰',
};
const termData = (name: string, solar: Solar): SolarTerm => ({
  name: termAliases[name] || name,
  dateTime: solar.toYmdHms(),
  julianDayUtc: solar.getJulianDay() - 8 / 24,
});

export function calculateCalendar(input: ChineseInput | LunarCalendarInput): CalendarResult {
  let lunarInput: LunarCalendarInput | undefined;
  let standardInput: ChineseInput;
  if ('calendarType' in input) {
    if (input.calendarType !== 'lunar') throw new Error('日历输入类型无效。');
    if (!Number.isInteger(input.year) || input.year < 1900 || input.year > 2099)
      throw new Error('请输入 1900–2099 的农历年份；转换结果须位于公历 1901–2099。');
    if (!Number.isInteger(input.month) || input.month < 1 || input.month > 12)
      throw new Error('农历月份须为 1–12；闰月请单独勾选。');
    if (!Number.isInteger(input.day) || input.day < 1 || input.day > 30)
      throw new Error('农历日期须为 1–30。');
    if (typeof input.isLeapMonth !== 'boolean') throw new Error('请明确是否为闰月。');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) throw new Error('请输入 00:00–23:59 的有效时间。');
    const signedMonth = input.isLeapMonth ? -input.month : input.month;
    const month = LunarMonth.fromYm(input.year, signedMonth);
    if (!month)
      throw new Error(
        `${input.year} 农历年没有${input.isLeapMonth ? '闰' : ''}${input.month}月，请检查闰月选项。`,
      );
    if (input.day > month.getDayCount())
      throw new Error(
        `${input.year} 年${input.isLeapMonth ? '闰' : ''}${input.month}月只有 ${month.getDayCount()} 天。`,
      );
    const [hour, minute] = input.time.split(':').map(Number);
    const converted = Lunar.fromYmdHms(input.year, signedMonth, input.day, hour, minute, 0).getSolar();
    standardInput = { date: converted.toYmd(), time: input.time };
    lunarInput = { ...input };
  } else standardInput = { date: input.date, time: input.time };
  const solar = parseInput(standardInput),
    lunar = solar.getLunar();
  const previous = lunar.getPrevJieQi(),
    next = lunar.getNextJieQi();
  const terms = Object.entries(lunar.getJieQiTable())
    .filter(([, date]) => date.getYear() === solar.getYear())
    .map(([name, date]) => termData(name, date))
    .sort((a, b) => a.julianDayUtc - b.julianDayUtc);
  return {
    kind: 'calendar',
    input: standardInput,
    ...(lunarInput ? { lunarInput } : {}),
    solarDateTime: solar.toYmdHms(),
    weekday: `星期${solar.getWeekInChinese()}`,
    lunar: {
      year: lunar.getYear(),
      month: lunar.getMonth(),
      day: lunar.getDay(),
      text: lunar.toString(),
      isLeapMonth: lunar.getMonth() < 0,
    },
    lunarYearGanzhi: lunar.getYearInGanZhi(),
    solarYearGanzhi: lunar.getYearInGanZhiExact(),
    monthGanzhi: lunar.getMonthInGanZhiExact(),
    dayGanzhi: lunar.getDayInGanZhi(),
    timeGanzhi: lunar.getTimeInGanZhi(),
    zodiac: lunar.getYearShengXiao(),
    julianDayUtc: solar.getJulianDay() - 8 / 24,
    currentTerm: termData(previous.getName(), previous.getSolar()),
    nextTerm: termData(next.getName(), next.getSolar()),
    terms,
    festivals: [...solar.getFestivals(), ...lunar.getFestivals()],
    convention: CHINESE_CONVENTION,
    provenance: provenance(),
  };
}

function chartRelations(pillars: Pillar[]): string[] {
  const out: string[] = [];
  const stemHe = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸'];
  const stemChong = ['甲庚', '乙辛', '丙壬', '丁癸'];
  const branchHe = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'];
  const branchChong = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
  const branchHarm = ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'];
  const pair = (groups: string[], a: string, b: string) =>
    groups.some((g) => a !== b && g.includes(a) && g.includes(b));
  for (let i = 0; i < pillars.length; i++)
    for (let j = i + 1; j < pillars.length; j++) {
      const a = pillars[i],
        b = pillars[j],
        label = `${a.name}·${b.name}`;
      if (pair(stemHe, a.stem, b.stem)) out.push(`${label}：${a.stem}${b.stem}天干五合`);
      if (pair(stemChong, a.stem, b.stem)) out.push(`${label}：${a.stem}${b.stem}天干相冲`);
      if (pair(branchHe, a.branch, b.branch)) out.push(`${label}：${a.branch}${b.branch}地支六合`);
      if (pair(branchChong, a.branch, b.branch)) out.push(`${label}：${a.branch}${b.branch}地支六冲`);
      if (pair(branchHarm, a.branch, b.branch)) out.push(`${label}：${a.branch}${b.branch}地支六害`);
      if (pair(['子卯'], a.branch, b.branch)) out.push(`${label}：子卯相刑`);
      if (a.branch === b.branch && '辰午酉亥'.includes(a.branch))
        out.push(`${label}：${a.branch}${b.branch}自刑`);
    }
  const branches = pillars.map((p) => p.branch);
  for (const [group, label] of [
    ['申子辰', '三合水局'],
    ['亥卯未', '三合木局'],
    ['寅午戌', '三合火局'],
    ['巳酉丑', '三合金局'],
    ['寅卯辰', '三会木方'],
    ['巳午未', '三会火方'],
    ['申酉戌', '三会金方'],
    ['亥子丑', '三会水方'],
    ['寅巳申', '三刑齐见'],
    ['丑戌未', '三刑齐见'],
  ]) {
    if ([...group].every((branch) => branches.includes(branch))) out.push(`${group}：${label}（结构齐见）`);
  }
  return out;
}

export function calculateBazi(input: BaziInput): BaziResult {
  const options: BaziOptions = {
    ...input,
    daySect: input.daySect ?? 2,
    luckSect: input.luckSect ?? 2,
    analysisMode: input.analysisMode ?? 'none',
  };
  validateGender(options.gender);
  validateSect(options.daySect);
  validateSect(options.luckSect);
  const lunar = parseInput(options).getLunar(),
    chart = lunar.getEightChar();
  chart.setSect(options.daySect);
  const physicalLunar = options.calendarInput ? parseInput(options.calendarInput).getLunar() : lunar;
  const physicalChart = physicalLunar.getEightChar();
  physicalChart.setSect(options.daySect);
  const dayMaster = chart.getDayGan();
  const pillarData = [
    [
      '年柱',
      physicalChart.getYear(),
      LunarUtil.SHI_SHEN[dayMaster + physicalChart.getYearGan()],
      physicalChart.getYearNaYin(),
      chart.getDiShi(physicalLunar.getYearZhiIndexExact()),
      physicalChart.getYearXunKong(),
    ],
    [
      '月柱',
      physicalChart.getMonth(),
      LunarUtil.SHI_SHEN[dayMaster + physicalChart.getMonthGan()],
      physicalChart.getMonthNaYin(),
      chart.getDiShi(physicalLunar.getMonthZhiIndexExact()),
      physicalChart.getMonthXunKong(),
    ],
    ['日柱', chart.getDay(), '日主', chart.getDayNaYin(), chart.getDayDiShi(), chart.getDayXunKong()],
    [
      '时柱',
      chart.getTime(),
      chart.getTimeShiShenGan(),
      chart.getTimeNaYin(),
      chart.getTimeDiShi(),
      chart.getTimeXunKong(),
    ],
  ];
  const pillars: Pillar[] = pillarData.map(([name, ganzhi, stemGod, nayin, stage, voidBranches]) => {
    const [stem, branch] = [...ganzhi];
    return {
      name,
      ganzhi,
      stem,
      branch,
      stemGod,
      nayin,
      stage,
      voidBranches,
      elements: LunarUtil.WU_XING_GAN[stem] + LunarUtil.WU_XING_ZHI[branch],
      hiddenStems: LunarUtil.ZHI_HIDE_GAN[branch].map((hidden) => ({
        stem: hidden,
        element: LunarUtil.WU_XING_GAN[hidden] as Element,
        god: LunarUtil.SHI_SHEN[dayMaster + hidden],
      })),
    };
  });
  const elementCounts: Record<Element, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  pillars.forEach((p) => [...p.elements].forEach((e) => elementCounts[e as Element]++));
  const yun = physicalChart.getYun(options.gender === 'male' ? 1 : 0, options.luckSect);
  const decades: BaziDecade[] = yun
    .getDaYun(9)
    .filter((d) => d.getIndex() > 0)
    .map((d) => ({
      ganzhi: d.getGanZhi(),
      startYear: d.getStartYear(),
      endYear: d.getEndYear(),
      startAge: d.getStartAge(),
      endAge: d.getEndAge(),
      years: d.getLiuNian().map((y) => ({
        year: y.getYear(),
        age: y.getAge(),
        ganzhi: y.getGanZhi(),
        months: y.getLiuYue().map((m) => ({
          name: m.getMonthInChinese(),
          ganzhi: m.getGanZhi(),
          voidBranches: m.getXunKong(),
        })),
      })),
    }));
  return {
    kind: 'bazi',
    input: options,
    calendar: calculateCalendar(options.calendarInput ?? input),
    pillars,
    elementCounts,
    relations: chartRelations(pillars),
    dayMaster,
    analysis:
      options.analysisMode === 'seasonal'
        ? analyzeBaziModel(
            dayMaster,
            pillars[1].branch,
            pillars.map((p) => p.stem),
            pillars.map((p) => p.branch),
          )
        : null,
    provenance: provenance(),
    luck: {
      forward: yun.isForward(),
      startDate: yun.getStartSolar().toYmdHms(),
      after: {
        years: yun.getStartYear(),
        months: yun.getStartMonth(),
        days: yun.getStartDay(),
        hours: yun.getStartHour(),
      },
      decades,
    },
    methodNotes: [
      CHINESE_CONVENTION,
      '年柱以立春精确时刻分界，月柱以十二节分界；日柱采用所选子时规则。时柱沿用 lunar 的晚子时天干约定。',
      options.daySect === 1
        ? '换日规则一：23:00 起日柱计入次日。'
        : '换日规则二：日柱在 00:00 换日，晚子时日柱仍为当日。',
      options.luckSect === 1
        ? '起运规则一：按日数与时辰折算，三日一岁；一时辰折十日。'
        : '起运规则二：按出生至顺逆方向相邻节的分钟差折算；4320 分钟折一年，12 分钟折一日。',
      '顺逆使用传统年干阴阳与男女参数；年龄为库的虚岁标记。流年以立春分界；流月序号对应寅月起的节令月，不是公历月或农历朔望月。',
      '五行计数为四天干加四地支本气，共 8 项；不含藏干权重，不代表旺衰。合冲刑害只标记组合，不自动判定合化成局或吉凶。',
      '旺衰、格局、调候与用神需要明确流派和季节权重；此工具不据简单计数生成确定性结论。',
    ],
  };
}

/** Explicitly an educational scoring convention, not an empirically calibrated destiny model. */
export function analyzeBaziModel(
  dayMaster: string,
  monthBranch: string,
  stems: string[],
  branches: string[],
): BaziAnalysis {
  const order: Element[] = ['木', '火', '土', '金', '水'];
  const dayElement = LunarUtil.WU_XING_GAN[dayMaster] as Element;
  if (
    !dayElement ||
    !LunarUtil.ZHI_HIDE_GAN[monthBranch] ||
    stems.length !== 4 ||
    branches.length !== 4 ||
    stems.some((s) => !LunarUtil.WU_XING_GAN[s]) ||
    branches.some((b) => !LunarUtil.ZHI_HIDE_GAN[b])
  )
    throw new Error('旺衰教学模型需要有效的日干与完整四柱。');
  const seasonElement: Element = '寅卯'.includes(monthBranch)
    ? '木'
    : '巳午'.includes(monthBranch)
      ? '火'
      : '申酉'.includes(monthBranch)
        ? '金'
        : '亥子'.includes(monthBranch)
          ? '水'
          : '土';
  const seasonIndex = order.indexOf(seasonElement),
    dayIndex = order.indexOf(dayElement);
  const baseWeights: Record<Element, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  stems.forEach((stem) => {
    baseWeights[LunarUtil.WU_XING_GAN[stem] as Element] += 1;
  });
  branches.forEach((branch) => {
    const hidden = LunarUtil.ZHI_HIDE_GAN[branch];
    const weights = hidden.length === 1 ? [1] : hidden.length === 2 ? [0.7, 0.3] : [0.6, 0.3, 0.1];
    hidden.forEach((stem, i) => {
      baseWeights[LunarUtil.WU_XING_GAN[stem] as Element] += weights[i];
    });
  });
  const factors: Record<Element, number> = { 木: 1, 火: 1, 土: 1, 金: 1, 水: 1 };
  factors[seasonElement] = 1.6;
  factors[order[(seasonIndex + 1) % 5]] = 1.3;
  factors[order[(seasonIndex + 4) % 5]] = 1;
  factors[order[(seasonIndex + 3) % 5]] = 0.7;
  factors[order[(seasonIndex + 2) % 5]] = 0.5;
  const weightedElements = Object.fromEntries(order.map((e) => [e, baseWeights[e] * factors[e]])) as Record<
    Element,
    number
  >;
  const resource = order[(dayIndex + 4) % 5],
    support = weightedElements[dayElement] + weightedElements[resource];
  const total = Object.values(weightedElements).reduce((a, b) => a + b, 0),
    supportRatio = support / total;
  const strength = supportRatio >= 0.6 ? '偏强候选' : supportRatio <= 0.4 ? '偏弱候选' : '中间区间';
  const usefulCandidates =
    supportRatio >= 0.6
      ? [order[(dayIndex + 1) % 5], order[(dayIndex + 2) % 5], order[(dayIndex + 3) % 5]]
      : supportRatio <= 0.4
        ? [resource, dayElement]
        : [];
  const destabilizingCandidates =
    supportRatio >= 0.6
      ? [dayElement, resource]
      : supportRatio <= 0.4
        ? [order[(dayIndex + 1) % 5], order[(dayIndex + 2) % 5], order[(dayIndex + 3) % 5]]
        : [];
  const mainHidden = LunarUtil.ZHI_HIDE_GAN[monthBranch][0],
    monthGod = LunarUtil.SHI_SHEN[dayMaster + mainHidden];
  const isExposed = stems.filter((_, index) => index !== 2).includes(mainHidden);
  const patternCandidate = ['比肩', '劫财'].includes(monthGod)
    ? '月令本气为比劫，建禄／月刃须另行核验'
    : isExposed
      ? `${monthGod}格候选（月令本气透出）`
      : `月令本气为${monthGod}，未透干；不定格`;
  return {
    model: '月令权重教学模型 v1 · 扶抑视角',
    season: `${seasonElement}令（${seasonElement === '木' ? '春' : seasonElement === '火' ? '夏' : seasonElement === '金' ? '秋' : seasonElement === '水' ? '冬' : '四季土月'}）`,
    baseWeights,
    weightedElements,
    supportRatio,
    strength,
    usefulCandidates,
    destabilizingCandidates,
    patternCandidate,
    principleSource: {
      title: '《滴天髓·体用》',
      url: 'https://zh.wikisource.org/wiki/滴天髓',
      scope:
        '传统原理仅援引“扶之抑之得其宜”；本工具的藏干权重、季节乘数与 60%/40% 阈值均为教学约定，不出自该原文。',
    },
    evidence: [
      `日主${dayMaster}${dayElement}；同类${dayElement}与生我之${resource}计入支持项。`,
      '天干各 1；地支藏干按库内顺序，一干权重 1，两干 0.7/0.3，三干 0.6/0.3/0.1；未乘月令前总权重 8。',
      `月令五行${seasonElement}：旺 1.6、相 1.3、休 1.0、囚 0.7、死 0.5。支持加权 ${support.toFixed(3)} / 总加权 ${total.toFixed(3)} = ${(supportRatio * 100).toFixed(1)}%。`,
      '支持比 ≥60% 标记偏强候选，≤40% 标记偏弱候选，其余为中间区间；这些阈值是可见的教学约定。',
      `月令${monthBranch}本气${mainHidden}对应${monthGod}，${isExposed ? '在年、月或时干中透出' : '未在年、月、时干中透出'}。`,
      usefulCandidates.length
        ? `仅按扶抑原则列出${usefulCandidates.join('、')}作为待审的喜向五行候选；排列是生克类别顺序，不是优先级。`
        : '支持比处于中间区间，模型不列出喜忌向候选。',
      destabilizingCandidates.length
        ? `按同一教学分数，${destabilizingCandidates.join('、')}会扩大当前${strength === '偏强候选' ? '偏强' : '偏弱'}一侧，因此标为条件性忌向待审项；这不是断言某五行一定为忌。`
        : '支持比处于中间区间，不列出条件性忌向候选。',
    ],
    limits: [
      '这不是统一古法或经验证模型；季节乘数与藏干权重是本工具明示的教学选择，换流派或权重可能改变分类。',
      '“喜”与“忌”在这里是传统扶抑生克关系的教学标签；偏强/偏弱分类及 60%/40% 阈值来自本工具的数值模型，二者都不等于统一古法定论。',
      '未计算司令分日、通根距离、合化成立、从格、专旺、寒暖燥湿与调候；四季土月尤其简化。格局标签不等于成格或格局高低。',
      '候选五行不是已经确定的用神，不用于健康、财富、婚姻或职业预测，也不能据此断言必须补某五行。',
    ],
  };
}

export function getChineseTimeIndex(time: string): number {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('请输入有效时间。');
  const hour = Number(time.slice(0, 2));
  return hour === 23 ? 12 : Math.floor((hour + 1) / 2);
}

export function calculateZiwei(input: ZiweiInput): ZiweiResult {
  const selectedTable = input.mutagenPreset === 'custom' ? input.mutagenTable : DEFAULT_ZIWEI_MUTAGENS;
  if (
    !selectedTable ||
    Object.keys(DEFAULT_ZIWEI_MUTAGENS).some((stem) => {
      const row = selectedTable[stem as ZiweiStem];
      return (
        !Array.isArray(row) ||
        row.length !== 4 ||
        new Set(row).size !== 4 ||
        row.some((star) => !ZIWEI_MUTAGEN_STARS.includes(star))
      );
    })
  )
    throw new Error('四化表须包含十天干，每行四颗不同的有效星曜，顺序为禄、权、科、忌。');
  if (input.mutagenPreset && !['default', 'custom'].includes(input.mutagenPreset))
    throw new Error('四化表选项无效。');
  const mutagenTable = Object.fromEntries(
    Object.entries(selectedTable).map(([stem, stars]) => [stem, [...stars]]),
  ) as ZiweiMutagenTable;
  const options: Required<ZiweiInput> = {
    ...input,
    algorithm: input.algorithm ?? 'default',
    ziweiDayDivide: input.ziweiDayDivide ?? 'forward',
    yearDivide: input.yearDivide ?? 'normal',
    fixLeap: input.fixLeap ?? true,
    mutagenPreset: input.mutagenPreset ?? 'default',
    mutagenTable,
  };
  parseInput(options);
  parseInput({ date: options.targetDate, time: '12:00' });
  validateGender(options.gender);
  if (options.targetDate < options.date) throw new Error('运限观察日期不能早于出生日期。');
  if (Number(options.targetDate.slice(0, 4)) - Number(options.date.slice(0, 4)) > 119)
    throw new Error('当前运限观察范围为出生后 119 年内。');
  if (
    !['default', 'zhongzhou'].includes(options.algorithm) ||
    !['current', 'forward'].includes(options.ziweiDayDivide) ||
    !['normal', 'exact'].includes(options.yearDivide)
  )
    throw new Error('紫微排盘规则无效。');
  const chart = astro.withOptions({
    type: 'solar',
    dateStr: options.date,
    timeIndex: getChineseTimeIndex(options.time),
    gender: options.gender === 'male' ? '男' : '女',
    fixLeap: options.fixLeap,
    language: 'zh-CN',
    config: {
      algorithm: options.algorithm,
      dayDivide: options.ziweiDayDivide,
      yearDivide: options.yearDivide,
      horoscopeDivide: options.yearDivide,
      ageDivide: 'normal',
      mutagens: options.mutagenTable as ConfigMutagens,
    },
  });
  const stars = (list: (typeof chart.palaces)[number]['majorStars']): ZiweiStar[] =>
    list.map((s) => ({
      name: s.name,
      brightness: s.brightness || '',
      mutagen: s.mutagen || '',
      type: s.type,
    }));
  const palaces: ZiweiPalace[] = chart.palaces.map((p) => ({
    index: p.index,
    name: p.name,
    stem: p.heavenlyStem,
    branch: p.earthlyBranch,
    bodyPalace: p.isBodyPalace,
    originalPalace: p.isOriginalPalace,
    majorStars: stars(p.majorStars),
    minorStars: stars(p.minorStars),
    otherStars: stars(p.adjectiveStars),
    ageRange: [...p.decadal.range],
    decadalGanzhi: p.decadal.heavenlyStem + p.decadal.earthlyBranch,
    smallLimitAges: [...p.ages],
    growthStage: p.changsheng12,
    scholarlyStar: p.boshi12,
    yearlyStar: p.suiqian12,
    generalStar: p.jiangqian12,
  }));
  const transit = chart.horoscope(options.targetDate, 6);
  const transitEntries = [
    ['大限', transit.decadal],
    ['流年', transit.yearly],
    ['流月', transit.monthly],
    ['流日', transit.daily],
    ['流时（午时）', transit.hourly],
  ] as const;
  const flyingTransforms: ZiweiFlyingTransform[] = palaces.flatMap((source) =>
    options.mutagenTable[source.stem as ZiweiStem].map((star, index) => {
      const target = palaces.find((p) => [...p.majorStars, ...p.minorStars].some((s) => s.name === star));
      if (!target) throw new Error(`四化星${star}没有出现在此命盘，无法建立飞化路径。`);
      return {
        sourceIndex: source.index,
        sourcePalace: source.name,
        sourceStem: source.stem,
        transformation: ['禄', '权', '科', '忌'][index],
        star,
        targetIndex: target.index,
        targetPalace: target.name,
        targetBranch: target.branch,
        isSelf: source.index === target.index,
      };
    }),
  );
  return {
    kind: 'ziwei',
    input: options,
    lunarDate: chart.lunarDate,
    chineseDate: chart.chineseDate,
    timeLabel: chart.time,
    timeRange: chart.timeRange,
    soul: chart.soul,
    body: chart.body,
    soulBranch: chart.earthlyBranchOfSoulPalace,
    bodyBranch: chart.earthlyBranchOfBodyPalace,
    fiveElementsClass: chart.fiveElementsClass,
    palaces,
    mutagens: palaces.flatMap((p) =>
      [...p.majorStars, ...p.minorStars]
        .filter((s) => s.mutagen)
        .map((s) => ({ star: s.name, transformation: s.mutagen, palace: p.name })),
    ),
    decades: chart.decadalList().map((d) => ({
      name: d.palaceName,
      ganzhi: d.heavenlyStem + d.earthlyBranch,
      ageRange: [...d.ageRange],
      yearRange: [...d.yearRange],
    })),
    flyingTransforms,
    provenance: provenance(true),
    transits: transitEntries.map(([name, t]) =>
      name === '大限' && transit.age.nominalAge < Math.min(...palaces.map((p) => p.ageRange[0]))
        ? { name, ganzhi: '未起大限', palaceName: '童限', mutagens: [] }
        : {
            name,
            ganzhi: t.heavenlyStem + t.earthlyBranch,
            palaceName: palaces[t.index]?.name || '童限',
            mutagens: [...t.mutagen],
          },
    ),
    nominalAge: transit.age.nominalAge,
    methodNotes: [
      CHINESE_CONVENTION,
      `安星采用 iztro 2.6.5 的${options.algorithm === 'default' ? '通行版本' : '中州派版本'}天盘；亮度采用内置表。四化采用${options.mutagenPreset === 'custom' ? '用户自定义表（不宣称特定流派）' : 'iztro 通行内置十干表'}，完整表随结果保存。`,
      `年界与运限年界：${options.yearDivide === 'normal' ? '农历正月初一' : '立春（依 iztro 的历法约定）'}；晚子时：${options.ziweiDayDivide === 'forward' ? '计入次日' : '计入当日'}。`,
      options.fixLeap
        ? '闰月处理：十五日（含）前按当月，之后按下月。'
        : '闰月处理：整月沿用同名月份，不作前后半月调整。',
      '0 时为早子时，23 时为晚子时；分钟仅用于归入时辰，不用于分钟级安星。运限观察使用所选日期的午时，小限采用自然年虚岁约定。',
      '宫干飞化按每宫天干查询所选四化表，再查对应星曜实际落宫。回到源宫标记自化；只表示路径关系，不推断事件。安星版本与四化表是两个独立设置，选择中州安星不会擅自切换另一张四化表。',
      '紫微星曜是传统符号系统，不是天文学的行星位置；庙旺陷与四化是所选流派表中的术语，不是科学测量或事件预测。',
    ],
  };
}
