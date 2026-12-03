import { flyingPeriod, getCompass, LUO_SHU } from './divination';

export const FENGSHUI_SOURCES = [
  {
    title: '《沈氏玄空学》卷一：论下卦、论罗经、论起星',
    url: 'https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533',
  },
  {
    title: '《沈氏玄空学》卷五：替星表与子山午向九运实例',
    url: 'https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199537',
  },
  { title: '《玉匣记》大游年歌', url: 'https://zh.wikisource.org/wiki/玉匣記#民俗吉凶日篇_大遊年歌' },
];
// Each row is 地元、天元、人元. The star number is its original Luoshu palace.
const YUAN_MOUNTAINS: Record<number, string[]> = {
  1: ['壬', '子', '癸'],
  2: ['未', '坤', '申'],
  3: ['甲', '卯', '乙'],
  4: ['辰', '巽', '巳'],
  6: ['戌', '乾', '亥'],
  7: ['庚', '酉', '辛'],
  8: ['丑', '艮', '寅'],
  9: ['丙', '午', '丁'],
};
const YANG = '壬甲丙庚乾坤艮巽寅申巳亥';
const REPLACEMENTS: Record<string, number> = Object.fromEntries([
  ...[...'子癸甲申'].map((m) => [m, 1]),
  ...[...'壬卯乙未坤'].map((m) => [m, 2]),
  ...[...'乾亥辰巽巳戌'].map((m) => [m, 6]),
  ...[...'酉辛丑艮丙'].map((m) => [m, 7]),
  ...[...'寅午庚丁'].map((m) => [m, 9]),
]);
const wrap = (n: number) => ((((n - 1) % 9) + 9) % 9) + 1;
const DIRECTIONS = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
const GUA_NUMBERS = [1, 8, 3, 4, 9, 2, 7, 6];
function directionNumber(direction: string) {
  return GUA_NUMBERS[DIRECTIONS.indexOf(direction)];
}

export function flyStars(period: number, facingAngle: number, method: 'basic' | 'replacement' = 'basic') {
  const base = flyingPeriod(period);
  const compass = getCompass(facingAngle);
  const sitting = getCompass(compass.sittingAngle);
  const actualMountain = compass.mountain;
  const yuanIndex = Object.values(YUAN_MOUNTAINS)
    .find((row) => row.includes(actualMountain))!
    .indexOf(actualMountain);
  const yuan = ['地元', '天元', '人元'][yuanIndex];
  function starTrace(direction: string, measuredMountain: string) {
    const originalCenter = base.find((cell) => cell.direction === direction)!.star;
    const borrowed = originalCenter === 5;
    // 沈氏: 五黄阴阳以入中之运同元为的；五运自身则取实际山向同元阴阳。
    const sourceMountain = borrowed
      ? period === 5
        ? measuredMountain
        : YUAN_MOUNTAINS[period][yuanIndex]
      : YUAN_MOUNTAINS[originalCenter][yuanIndex];
    const forward = YANG.includes(sourceMountain);
    const center = method === 'replacement' && !borrowed ? REPLACEMENTS[sourceMountain] : originalCenter;
    return {
      originalCenter,
      center,
      sourceMountain,
      forward,
      borrowed,
      direction,
      measuredMountain,
      yinYang: forward ? '阳' : '阴',
    };
  }
  const mountain = starTrace(sitting.direction, sitting.mountain);
  const facing = starTrace(compass.direction, compass.mountain);
  const cells = base.map((cell) => {
    const step = (cell.value - 5 + 9) % 9;
    return {
      ...cell,
      period: cell.star,
      mountain: wrap(mountain.center + (mountain.forward ? step : -step)),
      facing: wrap(facing.center + (facing.forward ? step : -step)),
    };
  });
  const centerAngle = Math.round(compass.angle / 15) * 15;
  const offset = compass.angle - centerAngle;
  return {
    cells,
    mountain,
    facing,
    yuan,
    method,
    period,
    compass,
    sitting,
    offset,
    houseGua: directionNumber(sitting.direction),
  };
}

const RHYMES: Record<number, string[]> = {
  6: ['伏位', '六煞', '天医', '五鬼', '祸害', '绝命', '延年', '生气'],
  1: ['伏位', '五鬼', '天医', '生气', '延年', '绝命', '祸害', '六煞'],
  8: ['伏位', '六煞', '绝命', '祸害', '生气', '延年', '天医', '五鬼'],
  3: ['伏位', '延年', '生气', '祸害', '绝命', '五鬼', '天医', '六煞'],
  4: ['伏位', '天医', '五鬼', '六煞', '祸害', '生气', '绝命', '延年'],
  9: ['伏位', '六煞', '五鬼', '绝命', '延年', '祸害', '生气', '天医'],
  2: ['伏位', '天医', '延年', '绝命', '生气', '祸害', '五鬼', '六煞'],
  7: ['伏位', '生气', '祸害', '延年', '绝命', '六煞', '五鬼', '天医'],
};
const RELATION_STARS: Record<string, string> = {
  生气: '贪狼',
  天医: '巨门',
  延年: '武曲',
  伏位: '辅弼',
  六煞: '文曲',
  五鬼: '廉贞',
  祸害: '禄存',
  绝命: '破军',
};
export function eightMansions(gua: number) {
  if (!RHYMES[gua]) throw new Error('八宅卦数须为 1、2、3、4、6、7、8、9；五须先按规则寄宫。');
  const start = GUA_NUMBERS.indexOf(gua);
  return DIRECTIONS.map((direction, i) => {
    const relation = RHYMES[gua][(i - start + 8) % 8];
    const cell = LUO_SHU.find((c) => c.direction === direction)!;
    return { direction, number: cell.value, trigram: cell.trigram, relation, star: RELATION_STARS[relation] };
  });
}
