import { LunarUtil } from 'lunar-typescript';
export const ELEMENTS = ['木', '火', '土', '金', '水'] as const;
export type Phase = (typeof ELEMENTS)[number];
export const STEMS = [...'甲乙丙丁戊己庚辛壬癸'];
export const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];
export const ANIMALS = [...'鼠牛虎兔龙蛇马羊猴鸡狗猪'];
const stemPhases: Phase[] = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
export const BRANCH_PHASES: Phase[] = [
  '水',
  '土',
  '木',
  '木',
  '土',
  '火',
  '火',
  '土',
  '金',
  '金',
  '土',
  '水',
];
export const TRIGRAMS = [
  {
    name: '乾',
    symbol: '☰',
    nature: '天',
    element: '金',
    bits: [1, 1, 1],
    earlier: '南',
    later: '西北',
    number: 1,
  },
  {
    name: '兑',
    symbol: '☱',
    nature: '泽',
    element: '金',
    bits: [1, 1, 0],
    earlier: '东南',
    later: '西',
    number: 2,
  },
  {
    name: '离',
    symbol: '☲',
    nature: '火',
    element: '火',
    bits: [1, 0, 1],
    earlier: '东',
    later: '南',
    number: 3,
  },
  {
    name: '震',
    symbol: '☳',
    nature: '雷',
    element: '木',
    bits: [1, 0, 0],
    earlier: '东北',
    later: '东',
    number: 4,
  },
  {
    name: '巽',
    symbol: '☴',
    nature: '风',
    element: '木',
    bits: [0, 1, 1],
    earlier: '西南',
    later: '东南',
    number: 5,
  },
  {
    name: '坎',
    symbol: '☵',
    nature: '水',
    element: '水',
    bits: [0, 1, 0],
    earlier: '西',
    later: '北',
    number: 6,
  },
  {
    name: '艮',
    symbol: '☶',
    nature: '山',
    element: '土',
    bits: [0, 0, 1],
    earlier: '西北',
    later: '东北',
    number: 7,
  },
  {
    name: '坤',
    symbol: '☷',
    nature: '地',
    element: '土',
    bits: [0, 0, 0],
    earlier: '北',
    later: '西南',
    number: 8,
  },
] as const;
export function cycleEntry(index: number) {
  if (!Number.isInteger(index)) throw new Error('序号须为整数。');
  const n = ((index % 60) + 60) % 60,
    stem = STEMS[n % 10],
    branch = BRANCHES[n % 12],
    ganzhi = stem + branch;
  return {
    index: n + 1,
    ganzhi,
    stem,
    branch,
    polarity: n % 2 ? '阴' : '阳',
    stemElement: stemPhases[n % 10],
    branchElement: BRANCH_PHASES[n % 12],
    zodiac: ANIMALS[n % 12],
    nayin: LunarUtil.NAYIN[ganzhi],
  };
}
export function elementRelation(from: Phase, to: Phase) {
  const a = ELEMENTS.indexOf(from),
    b = ELEMENTS.indexOf(to);
  if (a < 0 || b < 0) throw new Error('未知五行。');
  const d = (b - a + 5) % 5;
  return ['同类', '我生', '我克', '克我', '生我'][d];
}
export function branchRelations(a: string, b: string) {
  if (!BRANCHES.includes(a) || !BRANCHES.includes(b)) throw new Error('请选择地支。');
  const result: string[] = [];
  const pair = (groups: string[]) => a !== b && groups.some((g) => g.includes(a) && g.includes(b));
  if (pair(['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'])) result.push('六合');
  if (pair(['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'])) result.push('六冲');
  if (pair(['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'])) result.push('六害');
  if (pair(['子酉', '丑辰', '寅亥', '卯午', '巳申', '未戌'])) result.push('六破');
  if (pair(['子卯'])) result.push('相刑（子卯）');
  if (pair(['寅巳申'])) result.push('三刑组成员（寅巳申）');
  if (pair(['丑未戌'])) result.push('三刑组成员（丑未戌）');
  if (a === b && [...'辰午酉亥'].includes(a)) result.push('自刑');
  if (pair(['申子辰', '亥卯未', '寅午戌', '巳酉丑'])) result.push('同一三合组（两支不等于成局）');
  return result;
}
export function traditionalHour(hour: number) {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) throw new Error('小时须为 0–23。');
  return BRANCHES[Math.floor((hour + 1) / 2) % 12];
}
export function annualCorrespondence(stem: string, branch: string) {
  const s = STEMS.indexOf(stem),
    b = BRANCHES.indexOf(branch);
  if (s < 0 || b < 0) throw new Error('干支参数无效。');
  const movement = ['土', '金', '水', '木', '火'][s % 5];
  const heaven = ['少阴君火', '太阴湿土', '少阳相火', '阳明燥金', '太阳寒水', '厥阴风木'][b % 6];
  const earth = ['阳明燥金', '太阳寒水', '厥阴风木', '少阴君火', '太阴湿土', '少阳相火'][b % 6];
  return { movement, polarity: s % 2 ? '不及' : '太过', heaven, earth };
}
