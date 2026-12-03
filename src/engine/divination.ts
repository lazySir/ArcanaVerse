import { Solar } from 'lunar-typescript';

export const DIVINATION_VERSION = 'ArcanaVerse 1.0 · 2026-12-03';
export const DIVINATION_SOURCES = {
  iching: { title: '《周易》经文与卦序', url: 'https://zh.wikisource.org/wiki/周易' },
  liuyao: {
    title: '《增删卜易》八卦各宫全图',
    url: 'https://zh.wikisource.org/wiki/增刪卜易/3/八卦各宮全圖',
  },
  najia: {
    title: '《增删卜易》纳甲歌、起六神诀、安世应要领',
    url: 'https://zh.wikisource.org/wiki/增刪卜易#納甲歌',
  },
  meihua: {
    title: '《梅花易数》卷一：卦以八除、爻以六除、互卦起例',
    url: 'https://zh.wikisource.org/wiki/梅花易數/卷一',
  },
  calendar: {
    title: 'lunar-typescript 1.8.7 · 建除十二值星与历法实现',
    url: 'https://github.com/6tail/lunar-typescript',
  },
  compass: { title: '《灵城精义》：二十四山与九宫传统', url: 'https://zh.wikisource.org/wiki/靈城精義' },
  gua: {
    title: '《八宅明镜》卷上：三元命诀、三元命卦掌诀',
    url: 'https://www.shidianguji.com/book/SDZJ0176/chapter/1kjnh07ut4ppe',
  },
};

export type Element = '木' | '火' | '土' | '金' | '水';
export interface Trigram {
  number: number;
  name: string;
  image: string;
  bits: number[];
  element: Element;
}
export const TRIGRAMS: Trigram[] = [
  { number: 1, name: '乾', image: '天', bits: [1, 1, 1], element: '金' },
  { number: 2, name: '兑', image: '泽', bits: [1, 1, 0], element: '金' },
  { number: 3, name: '离', image: '火', bits: [1, 0, 1], element: '火' },
  { number: 4, name: '震', image: '雷', bits: [1, 0, 0], element: '木' },
  { number: 5, name: '巽', image: '风', bits: [0, 1, 1], element: '木' },
  { number: 6, name: '坎', image: '水', bits: [0, 1, 0], element: '水' },
  { number: 7, name: '艮', image: '山', bits: [0, 0, 1], element: '土' },
  { number: 8, name: '坤', image: '地', bits: [0, 0, 0], element: '土' },
];
const HEX_NAMES = [
  '乾',
  '坤',
  '屯',
  '蒙',
  '需',
  '讼',
  '师',
  '比',
  '小畜',
  '履',
  '泰',
  '否',
  '同人',
  '大有',
  '谦',
  '豫',
  '随',
  '蛊',
  '临',
  '观',
  '噬嗑',
  '贲',
  '剥',
  '复',
  '无妄',
  '大畜',
  '颐',
  '大过',
  '坎',
  '离',
  '咸',
  '恒',
  '遁',
  '大壮',
  '晋',
  '明夷',
  '家人',
  '睽',
  '蹇',
  '解',
  '损',
  '益',
  '夬',
  '姤',
  '萃',
  '升',
  '困',
  '井',
  '革',
  '鼎',
  '震',
  '艮',
  '渐',
  '归妹',
  '丰',
  '旅',
  '巽',
  '兑',
  '涣',
  '节',
  '中孚',
  '小过',
  '既济',
  '未济',
];
// Rows = upper, columns = lower; both use 乾兑离震巽坎艮坤.
const KING_WEN = [
  [1, 10, 13, 25, 44, 6, 33, 12],
  [43, 58, 49, 17, 28, 47, 31, 45],
  [14, 38, 30, 21, 50, 64, 56, 35],
  [34, 54, 55, 51, 32, 40, 62, 16],
  [9, 61, 37, 42, 57, 59, 53, 20],
  [5, 60, 63, 3, 48, 29, 39, 8],
  [26, 41, 22, 27, 18, 4, 52, 23],
  [11, 19, 36, 24, 46, 7, 15, 2],
];
const BRANCHES = '子丑寅卯辰巳午未申酉戌亥'.split('');
const BRANCH_ELEMENTS: Element[] = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];
const GENERATING: Element[] = ['木', '火', '土', '金', '水'];
const SPIRITS = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武'];
const mod = (n: number, d: number) => ((n % d) + d) % d;
const remainder = (n: number, d: number) => mod(n - 1, d) + 1;
const key = (lines: number[]) => lines.join('');
function integer(n: number, min: number, max: number, label: string) {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new Error(`${label}须为 ${min}–${max} 的整数。`);
}
function linesCheck(lines: number[], allowed: number[]) {
  if (lines.length !== 6 || lines.some((n) => !allowed.includes(n)))
    throw new Error(`请按初爻到上爻输入六个值，允许值为 ${allowed.join('、')}。`);
}
export function readHexagram(lines: number[]) {
  linesCheck(lines, [0, 1]);
  const lowerIndex = TRIGRAMS.findIndex((t) => key(t.bits) === key(lines.slice(0, 3)));
  const upperIndex = TRIGRAMS.findIndex((t) => key(t.bits) === key(lines.slice(3)));
  const number = KING_WEN[upperIndex][lowerIndex];
  const upper = TRIGRAMS[upperIndex],
    lower = TRIGRAMS[lowerIndex];
  const name = HEX_NAMES[number - 1];
  return {
    number,
    name,
    fullName: upperIndex === lowerIndex ? `${name}为${upper.image}` : `${upper.image}${lower.image}${name}`,
    upper,
    lower,
    lines: [...lines],
    symbol: String.fromCodePoint(0x4dc0 + number - 1),
  };
}
export type Hexagram = ReturnType<typeof readHexagram>;

function getPalace(lines: number[]) {
  const stages = ['本宫', '一世', '二世', '三世', '四世', '五世', '游魂', '归魂'];
  const worldLines = [6, 1, 2, 3, 4, 5, 4, 3];
  for (const trigram of TRIGRAMS) {
    const current = [...trigram.bits, ...trigram.bits];
    for (let stage = 0; stage < 8; stage++) {
      if (stage >= 1 && stage <= 5) current[stage - 1] ^= 1;
      else if (stage === 6) current[3] ^= 1;
      else if (stage === 7) {
        current[0] ^= 1;
        current[1] ^= 1;
        current[2] ^= 1;
      }
      if (key(lines) === key(current)) {
        const worldLine = worldLines[stage];
        return {
          name: trigram.name,
          element: trigram.element,
          stage: stages[stage],
          worldLine,
          responseLine: ((worldLine + 2) % 6) + 1,
        };
      }
    }
  }
  throw new Error('卦宫映射失败。');
}
function relative(palace: Element, line: Element) {
  const a = GENERATING.indexOf(palace),
    b = GENERATING.indexOf(line);
  return ['兄弟', '子孙', '妻财', '官鬼', '父母'][mod(b - a, 5)];
}
const NAJIA: Record<string, { lower: number[]; upper: number[]; stems: [string, string] }> = {
  乾: { lower: [0, 2, 4], upper: [6, 8, 10], stems: ['甲', '壬'] },
  坤: { lower: [7, 5, 3], upper: [1, 11, 9], stems: ['乙', '癸'] },
  震: { lower: [0, 2, 4], upper: [6, 8, 10], stems: ['庚', '庚'] },
  巽: { lower: [1, 11, 9], upper: [7, 5, 3], stems: ['辛', '辛'] },
  坎: { lower: [2, 4, 6], upper: [8, 10, 0], stems: ['戊', '戊'] },
  离: { lower: [3, 1, 11], upper: [9, 7, 5], stems: ['己', '己'] },
  艮: { lower: [4, 6, 8], upper: [10, 0, 2], stems: ['丙', '丙'] },
  兑: { lower: [5, 3, 1], upper: [11, 9, 7], stems: ['丁', '丁'] },
};
function solarDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('请输入完整公历日期。');
  const [y, m, d] = date.split('-').map(Number);
  integer(y, 1900, 2100, '公历年份');
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d)
    throw new Error('公历日期不存在。');
  return Solar.fromYmd(y, m, d);
}
function currentLocalDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function analyzeHexagram(cast: number[], date = currentLocalDate()) {
  linesCheck(cast, [6, 7, 8, 9]);
  const lunar = solarDate(date).getLunar();
  const lines = cast.map((n) => n % 2);
  const original = readHexagram(lines);
  const moving = cast.flatMap((n, i) => (n === 6 || n === 9 ? [i + 1] : []));
  const changed = readHexagram(cast.map((n) => (n === 6 ? 1 : n === 9 ? 0 : n % 2)));
  const mutual = readHexagram([...lines.slice(1, 4), ...lines.slice(2, 5)]);
  const palace = getPalace(lines);
  const lower = NAJIA[original.lower.name],
    upper = NAJIA[original.upper.name];
  const branchNumbers = [...lower.lower, ...upper.upper];
  const spiritStart = [0, 0, 1, 1, 2, 3, 4, 4, 5, 5][lunar.getDayGanIndex()];
  const rows = cast.map((n, i) => ({
    line: i + 1,
    value: n,
    yang: Boolean(n % 2),
    moving: moving.includes(i + 1),
    stem: i < 3 ? lower.stems[0] : upper.stems[1],
    branch: BRANCHES[branchNumbers[i]],
    element: BRANCH_ELEMENTS[branchNumbers[i]],
    relative: relative(palace.element, BRANCH_ELEMENTS[branchNumbers[i]]),
    spirit: SPIRITS[(spiritStart + i) % 6],
    isWorld: palace.worldLine === i + 1,
    isResponse: palace.responseLine === i + 1,
  }));
  return {
    original,
    changed,
    mutual,
    moving,
    palace,
    rows,
    cast: [...cast],
    date,
    day: lunar.getDayInGanZhi(),
    month: lunar.getMonthInGanZhi(),
    emptyBranches: lunar.getDayXunKong(),
    version: DIVINATION_VERSION,
  };
}
export type HexResult = ReturnType<typeof analyzeHexagram>;

/** Every unbiased low bit is one 2/3-valued coin; 18 bytes give six three-coin sums. */
export function coinCast(bytes?: Uint8Array): number[] {
  const random = bytes ?? globalThis.crypto.getRandomValues(new Uint8Array(18));
  if (random.length !== 18) throw new Error('三钱六掷须提供 18 枚随机硬币。');
  return Array.from(
    { length: 6 },
    (_, i) => 6 + (random[i * 3] & 1) + (random[i * 3 + 1] & 1) + (random[i * 3 + 2] & 1),
  );
}
export function meihua(upperSeed: number, lowerSeed: number, movingSeed?: number) {
  integer(upperSeed, 1, 1_000_000_000, '上卦报数');
  integer(lowerSeed, 1, 1_000_000_000, '下卦报数');
  const total = movingSeed ?? upperSeed + lowerSeed;
  integer(total, 1, 2_000_000_000, '动爻数');
  const upper = TRIGRAMS[remainder(upperSeed, 8) - 1],
    lower = TRIGRAMS[remainder(lowerSeed, 8) - 1];
  const movingLine = remainder(total, 6);
  const cast = [...lower.bits, ...upper.bits].map((bit, i) =>
    i === movingLine - 1 ? (bit ? 9 : 6) : bit ? 7 : 8,
  );
  const result = analyzeHexagram(cast);
  const body = movingLine <= 3 ? upper : lower,
    use = movingLine <= 3 ? lower : upper;
  const delta = mod(GENERATING.indexOf(use.element) - GENERATING.indexOf(body.element), 5);
  const relationship = ['体用比和', '体生用', '体克用', '用克体', '用生体'][delta];
  return {
    ...result,
    body,
    use,
    relationship,
    seeds: { upper: upperSeed, lower: lowerSeed, moving: total },
    method: movingSeed === undefined ? '两数和取动爻（报数法约定）' : '独立动爻数取余',
  };
}
export function meihuaTime(yearBranch: number, lunarMonth: number, lunarDay: number, hourBranch: number) {
  integer(yearBranch, 1, 12, '年支序数');
  integer(lunarMonth, 1, 12, '农历月');
  integer(lunarDay, 1, 30, '农历日');
  integer(hourBranch, 1, 12, '时支序数');
  const upper = yearBranch + lunarMonth + lunarDay;
  const lower = upper + hourBranch;
  return {
    ...meihua(upper, lower, lower),
    method: '年月日时法：年支 + 农历月 + 农历日取上卦，再加时支取下卦与动爻',
    timeInputs: { yearBranch, lunarMonth, lunarDay, hourBranch },
  };
}

const MOUNTAINS = [
  '子',
  '癸',
  '丑',
  '艮',
  '寅',
  '甲',
  '卯',
  '乙',
  '辰',
  '巽',
  '巳',
  '丙',
  '午',
  '丁',
  '未',
  '坤',
  '申',
  '庚',
  '酉',
  '辛',
  '戌',
  '乾',
  '亥',
  '壬',
];
const DIRECTIONS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
export function getCompass(angle: number) {
  if (!Number.isFinite(angle)) throw new Error('方位角须为有限数字。');
  const normalized = mod(angle, 360);
  const mountainIndex = Math.floor((normalized + 7.5) / 15) % 24;
  return {
    angle: normalized,
    direction: DIRECTIONS[Math.floor((normalized + 22.5) / 45) % 8],
    mountain: MOUNTAINS[mountainIndex],
    mountainStart: mod(mountainIndex * 15 - 7.5, 360),
    mountainEnd: mod(mountainIndex * 15 + 7.5, 360),
    sittingAngle: mod(normalized + 180, 360),
    sittingMountain: MOUNTAINS[(mountainIndex + 12) % 24],
  };
}
export const LUO_SHU = [
  { direction: '东南', value: 4, trigram: '巽' },
  { direction: '南', value: 9, trigram: '离' },
  { direction: '西南', value: 2, trigram: '坤' },
  { direction: '东', value: 3, trigram: '震' },
  { direction: '中', value: 5, trigram: '中' },
  { direction: '西', value: 7, trigram: '兑' },
  { direction: '东北', value: 8, trigram: '艮' },
  { direction: '北', value: 1, trigram: '坎' },
  { direction: '西北', value: 6, trigram: '乾' },
];
export function flyingPeriod(period: number) {
  integer(period, 1, 9, '运数');
  return LUO_SHU.map((p) => ({ ...p, star: remainder(period + p.value - 5, 9) }));
}
export function mingGua(year: number, gender: 'male' | 'female', beforeLiChun: boolean) {
  integer(year, 1900, 2100, '出生公历年');
  if (gender !== 'male' && gender !== 'female') throw new Error('请选择传统算法使用的男命或女命。');
  const effectiveYear = year - (beforeLiChun ? 1 : 0);
  const yearSum = String(effectiveYear)
    .split('')
    .reduce((sum, n) => sum + Number(n), 0);
  const reduced = remainder(yearSum, 9);
  const raw = remainder(gender === 'male' ? 11 - reduced : reduced + 4, 9);
  const number = raw === 5 ? (gender === 'male' ? 2 : 8) : raw;
  const cell = LUO_SHU.find((p) => p.value === number)!;
  return {
    number,
    name: cell.trigram,
    group: [1, 3, 4, 9].includes(number) ? '东四命' : '西四命',
    effectiveYear,
    raw,
    reduced,
    gender,
    beforeLiChun,
    formula:
      gender === 'male' ? '11 − 年份数根，再归一至 1–9；五寄坤二' : '年份数根 + 4，再归一至 1–9；五寄艮八',
  };
}

export function nameGrids(surname: number[], given: number[]) {
  if (![1, 2].includes(surname.length) || ![1, 2].includes(given.length))
    throw new Error('本工具支持一至二字姓、一至二字名，请逐字提供笔画。');
  for (const n of [...surname, ...given]) integer(n, 1, 80, '笔画数');
  const total = [...surname, ...given].reduce((a, b) => a + b, 0);
  const heaven = surname.reduce((a, b) => a + b, 0) + (surname.length === 1 ? 1 : 0);
  const person = surname.at(-1)! + given[0];
  const earth = given.reduce((a, b) => a + b, 0) + (given.length === 1 ? 1 : 0);
  const outer = total - person + (surname.length === 1 ? 1 : 0) + (given.length === 1 ? 1 : 0);
  const values = { heaven, person, earth, outer, total };
  const talents = [heaven, person, earth].map((n) => ({
    value: n,
    digit: n % 10,
    element: GENERATING[Math.floor((remainder(n, 10) - 1) / 2)],
  }));
  return {
    values,
    talents,
    surname: [...surname],
    given: [...given],
    formulas: {
      heaven: `${surname.join(' + ')}${surname.length === 1 ? ' + 1（虚数）' : ''}`,
      person: `${surname.at(-1)} + ${given[0]}`,
      earth: `${given.join(' + ')}${given.length === 1 ? ' + 1（虚数）' : ''}`,
      outer: `${total} − ${person}${surname.length === 1 ? ' + 1（单姓）' : ''}${given.length === 1 ? ' + 1（单名）' : ''}`,
      total: [...surname, ...given].join(' + '),
    },
    version: DIVINATION_VERSION,
  };
}
export function dateOfficers(start: string, count: number) {
  integer(count, 1, 31, '查询天数');
  const solar = solarDate(start);
  return Array.from({ length: count }, (_, i) => {
    const day = solar.next(i),
      lunar = day.getLunar();
    if (day.getYear() > 2100) throw new Error('查询范围请保持在 1900–2100 年。');
    return {
      date: day.toYmd(),
      lunar: `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
      day: lunar.getDayInGanZhi(),
      dayBranch: lunar.getDayZhi(),
      monthBranch: lunar.getMonthZhi(),
      officer: lunar.getZhiXing(),
      yi: lunar.getDayYi(),
      ji: lunar.getDayJi(),
      jieqi: lunar.getJieQi(),
      clash: lunar.getDayChongDesc(),
      sha: lunar.getDaySha(),
      version: DIVINATION_VERSION,
    };
  });
}
