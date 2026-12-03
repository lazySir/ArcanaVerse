import { Body, Ecliptic, GeoVector } from 'astronomy-engine';

export const SIGNS = [
  '白羊座',
  '金牛座',
  '双子座',
  '巨蟹座',
  '狮子座',
  '处女座',
  '天秤座',
  '天蝎座',
  '射手座',
  '摩羯座',
  '水瓶座',
  '双鱼座',
];
export const SIGN_GLYPHS = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map(
  (glyph) => `${glyph}\uFE0E`,
);
export type Position = {
  id: string;
  name: string;
  longitude: number;
  sign: string;
  signIndex: number;
  degree: number;
  retrograde: boolean;
  speed?: number;
};
export type Chart = { utc: string; positions: Position[]; frame: string; houses: 'none' };
type AspectPoint = Pick<Position, 'id' | 'name' | 'longitude'>;
export type Aspect = {
  from: string;
  to: string;
  fromId: string;
  toId: string;
  name: string;
  angle: number;
  separation: number;
  orb: number;
};

export function normalizeAngle(value: number): number {
  if (!Number.isFinite(value)) throw new Error('角度必须是有效数字。');
  const remainder = value % 360;
  return remainder < 0 ? remainder + 360 : remainder === 0 ? 0 : remainder;
}
export function angularDistance(a: number, b: number): number {
  const d = normalizeAngle(b - a);
  return Math.min(d, 360 - d);
}
function signedArc(a: number, b: number): number {
  return normalizeAngle(b - a + 180) - 180;
}

/** A fixed entered UTC offset, never the browser's implicit timezone. */
export function parseLocalDateTime(date: string, time: string, offsetHours: number): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}(?::\d{2})?$/.test(time))
    throw new Error('请填写完整日期和时间。');
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute, second = 0] = time.split(':').map(Number);
  if (year < 1900 || year > 2100) throw new Error('本工具支持1900至2100年。');
  if (
    !Number.isFinite(offsetHours) ||
    offsetHours < -12 ||
    offsetHours > 14 ||
    Math.abs(offsetHours * 60 - Math.round(offsetHours * 60)) > 1e-7
  )
    throw new Error('UTC偏移须在−12至+14小时内，并精确到整分钟。');
  const local = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    local.getUTCFullYear() !== year ||
    local.getUTCMonth() !== month - 1 ||
    local.getUTCDate() !== day
  )
    throw new Error('日期或时间不存在，请检查输入。');
  return new Date(local.getTime() - offsetHours * 3_600_000);
}
const BODIES: [Body, string][] = [
  [Body.Sun, '太阳'],
  [Body.Moon, '月亮'],
  [Body.Mercury, '水星'],
  [Body.Venus, '金星'],
  [Body.Mars, '火星'],
  [Body.Jupiter, '木星'],
  [Body.Saturn, '土星'],
  [Body.Uranus, '天王星'],
  [Body.Neptune, '海王星'],
  [Body.Pluto, '冥王星'],
];
function position(id: string, name: string, longitude: number, speed?: number): Position {
  const l = normalizeAngle(longitude),
    signIndex = Math.floor(l / 30);
  return {
    id,
    name,
    longitude: l,
    signIndex,
    sign: SIGNS[signIndex],
    degree: l % 30,
    retrograde: speed !== undefined && speed < 0,
    ...(speed === undefined ? {} : { speed }),
  };
}
/** EQJ geocentric vectors -> true ecliptic/equinox of observation date. */
export function planetaryChart(date: Date): Chart {
  if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() < 1899 || date.getUTCFullYear() > 2101)
    throw new Error('请输入支持范围内的有效时刻。');
  const longitude = (body: Body, at: Date) => Ecliptic(GeoVector(body, at, true)).elon;
  return {
    utc: date.toISOString(),
    frame: '地心 · 日期真黄道 · 热带黄道',
    houses: 'none',
    positions: BODIES.map(([body, name]) => {
      const before = longitude(body, new Date(date.getTime() - 43_200_000));
      const after = longitude(body, new Date(date.getTime() + 43_200_000));
      return position(body, name, longitude(body, date), signedArc(before, after));
    }),
  };
}
export function circularMidpoint(a: number, b: number): number {
  const arc = signedArc(a, b);
  if (Math.abs(Math.abs(arc) - 180) < 1e-9)
    throw new Error('两点精确相隔180°，存在两个等距中点，无法唯一确定。');
  return normalizeAngle(a + arc / 2);
}
export function compositeChart(a: Chart, b: Chart): Chart {
  return {
    utc: `${a.utc} / ${b.utc}`,
    frame: '对应天体黄经短弧中点 · 数学构造',
    houses: 'none',
    positions: a.positions.map((p) => {
      const other = b.positions.find((q) => q.id === p.id);
      if (!other) throw new Error('两张星盘的天体不一致。');
      return position(p.id, p.name, circularMidpoint(p.longitude, other.longitude));
    }),
  };
}
export function findAspects(a: AspectPoint[], b?: AspectPoint[], maxOrb = 6): Aspect[] {
  if (!Number.isFinite(maxOrb) || maxOrb < 0 || maxOrb > 10) throw new Error('容许度请设置在0至10°之间。');
  const types = [
    { angle: 0, name: '合相' },
    { angle: 60, name: '六合' },
    { angle: 90, name: '刑相' },
    { angle: 120, name: '拱相' },
    { angle: 180, name: '对冲' },
  ];
  const result: Aspect[] = [];
  for (let i = 0; i < a.length; i += 1)
    for (const q of b ?? a.slice(i + 1)) {
      const p = a[i],
        separation = angularDistance(p.longitude, q.longitude);
      const found = types.find((t) => Math.abs(separation - t.angle) <= maxOrb);
      if (found)
        result.push({
          from: p.name,
          to: q.name,
          fromId: p.id,
          toId: q.id,
          ...found,
          separation,
          orb: Math.abs(separation - found.angle),
        });
    }
  return result.sort((x, y) => x.orb - y.orb);
}
export function toSidereal(longitude: number, ayanamsa: number): number {
  if (!Number.isFinite(ayanamsa) || ayanamsa < 0 || ayanamsa > 40)
    throw new Error('岁差偏移值须在0至40°之间；请使用对应日期的数值。');
  return normalizeAngle(longitude - ayanamsa);
}
export function siderealChart(chart: Chart, ayanamsa: number): Chart {
  return {
    ...chart,
    frame: `恒星黄道 · 手动偏移 ${ayanamsa.toFixed(6)}°`,
    positions: chart.positions.map((p) => position(p.id, p.name, toSidereal(p.longitude, ayanamsa), p.speed)),
  };
}
const NAKSHATRAS = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
];
export function moonMansion(siderealLongitude: number) {
  const longitude = normalizeAngle(siderealLongitude),
    quarterUnits = (longitude * 3) / 10;
  const nearest = Math.round(quarterUnits);
  // Correct only machine-roundoff at exact 3°20′ boundaries, not ordinary nearby positions.
  const stable =
    Math.abs(quarterUnits - nearest) <= Number.EPSILON * Math.max(1, Math.abs(quarterUnits)) * 8
      ? nearest
      : quarterUnits;
  const units = stable % 108,
    index = Math.floor(units / 4),
    inMansionUnits = units - index * 4;
  return {
    index,
    name: NAKSHATRAS[index],
    pada: Math.floor(inMansionUnits) + 1,
    degree: (inMansionUnits * 10) / 3,
    longitude,
  };
}
export const NUMBER_PROMPTS: Record<number, { title: string; prompt: string }> = {
  1: { title: '发起', prompt: '哪一个小决定可以由你主动开始？' },
  2: { title: '合作', prompt: '你希望在一段合作中被如何理解？' },
  3: { title: '表达', prompt: '把最近的感受写成一句清晰的话。' },
  4: { title: '结构', prompt: '哪一个日常习惯能为你留出更多余地？' },
  5: { title: '探索', prompt: '可以用什么低风险的方式尝试变化？' },
  6: { title: '照顾', prompt: '照顾他人时，你的边界在哪里？' },
  7: { title: '研究', prompt: '你愿意为哪个问题再寻找一个可靠来源？' },
  8: { title: '责任', prompt: '你如何定义资源被公平使用？' },
  9: { title: '整合', prompt: '哪些经验值得留下，哪些可以告一段落？' },
  11: { title: '觉察', prompt: '怎样把一个模糊直觉转成可验证的问题？' },
  22: { title: '建造', prompt: '把一个大愿望拆成今天可完成的一步。' },
  33: { title: '分享', prompt: '你想传递什么经验，又该为自己保留什么？' },
};
export function lifePath(date: string, keepMasters = true) {
  parseLocalDateTime(date, '12:00', 0);
  const digits = date.replaceAll('-', '').split('').map(Number);
  let value = digits.reduce((sum, d) => sum + d, 0);
  const steps: string[] = [`${digits.join(' + ')} = ${value}`];
  while (value > 9 && !(keepMasters && [11, 22, 33].includes(value))) {
    const next = String(value).split('').map(Number),
      reduced = next.reduce((sum, d) => sum + d, 0);
    steps.push(`${next.join(' + ')} = ${reduced}`);
    value = reduced;
  }
  return {
    date,
    value,
    keepMasters,
    steps,
    ...NUMBER_PROMPTS[value],
    rule: '公历日期全部数字相加，逐次归数；不使用年月日分组法。',
  };
}
function secureIndex(max: number): number {
  if (!Number.isInteger(max) || max < 1 || max > 1_000_000) throw new Error('抽取范围无效。');
  if (!globalThis.crypto?.getRandomValues)
    throw new Error('当前浏览器无法提供安全随机数，请在受支持的安全连接中打开。');
  const limit = Math.floor(0x100000000 / max) * max,
    buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % max;
}
function sample<T>(items: readonly T[], count: number): T[] {
  if (!Number.isInteger(count) || count < 1 || count > items.length)
    throw new Error(`请选择1至${items.length}个。`);
  const pool = [...items],
    result: T[] = [];
  for (let i = 0; i < count; i += 1) result.push(pool.splice(secureIndex(pool.length), 1)[0]);
  return result;
}

export type TarotCard = {
  id: string;
  name: string;
  english: string;
  arcana: 'major' | 'minor';
  symbol: string;
  keyword: string;
  prompt: string;
};
const MAJOR_ROWS = [
  ['愚者', 'The Fool', '开放', '一个新的开始需要好奇，也需要哪些准备？'],
  ['魔术师', 'The Magician', '行动', '你手边已经有哪些可以使用的资源？'],
  ['女祭司', 'The High Priestess', '倾听', '暂时不急于回答，你还需要了解什么？'],
  ['皇后', 'The Empress', '滋养', '什么环境能让你的想法得到照料？'],
  ['皇帝', 'The Emperor', '秩序', '什么边界或结构能让事情更稳定？'],
  ['教皇', 'The Hierophant', '传统', '哪些继承的观念值得保留，哪些需要重新理解？'],
  ['恋人', 'The Lovers', '选择', '你的选择是否与你珍视的价值一致？'],
  ['战车', 'The Chariot', '方向', '面对不同力量，你希望把注意力放在哪里？'],
  ['力量', 'Strength', '温柔的坚持', '怎样用耐心而非自我苛责继续前进？'],
  ['隐者', 'The Hermit', '独处', '一次安静的回顾能为你带来什么？'],
  ['命运之轮', 'Wheel of Fortune', '变化', '面对不可控的部分，你仍能选择什么？'],
  ['正义', 'Justice', '衡量', '有哪些事实和他人立场需要同时看见？'],
  ['倒吊人', 'The Hanged Man', '换个视角', '如果暂停一下，你会发现哪个被忽略的角度？'],
  ['死神', 'Death', '告别与更新', '什么阶段正在结束，你想如何为它收尾？'],
  ['节制', 'Temperance', '调和', '如何在两种需要之间找到可持续的节奏？'],
  ['恶魔', 'The Devil', '依附', '哪一种习惯让你感觉失去选择，能否先留出一点距离？'],
  ['高塔', 'The Tower', '重新检视', '当原有假设不再适用，什么仍能支撑你？'],
  ['星星', 'The Star', '希望', '哪件细小而真实的事让你恢复信心？'],
  ['月亮', 'The Moon', '不确定', '哪些是观察到的事实，哪些只是你的猜测？'],
  ['太阳', 'The Sun', '清晰', '什么值得被坦率表达和庆祝？'],
  ['审判', 'Judgement', '回应', '回看过去之后，你想作出怎样的新回应？'],
  ['世界', 'The World', '完成', '这一阶段你学到了什么，又想带走什么？'],
];
const RANKS = ['王牌', '二', '三', '四', '五', '六', '七', '八', '九', '十', '侍从', '骑士', '王后', '国王'];
const RANK_EN = [
  'Ace',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Page',
  'Knight',
  'Queen',
  'King',
];
const SUIT_ROWS = [
  {
    id: 'wands',
    name: '权杖',
    english: 'Wands',
    symbol: '✦',
    entries: [
      ['火花', '哪个念头值得先做一次小尝试？'],
      ['规划', '在行动前，你需要选择怎样的方向？'],
      ['展开', '你已经迈出一步，下一步需要什么支持？'],
      ['庆祝', '哪一项进展值得与人分享？'],
      ['分歧', '不同意见之间能找到什么共同目标？'],
      ['认可', '你如何看待自己的努力，而不只等待外界肯定？'],
      ['立场', '哪些原则值得坚持，哪些方式可以调整？'],
      ['推进', '事情加速时，最需要确认哪个信息？'],
      ['韧性', '继续之前，你需要怎样的休息和保护？'],
      ['负担', '有哪些责任可以重新分配？'],
      ['好奇', '用初学者的眼光看，什么最吸引你？'],
      ['热情', '行动的速度是否给反思留下了空间？'],
      ['自信', '你如何既表达自己，也给别人空间？'],
      ['愿景', '一个清晰的目标需要怎样的责任感？'],
    ],
  },
  {
    id: 'cups',
    name: '圣杯',
    english: 'Cups',
    symbol: '▽',
    entries: [
      ['感受', '你想为哪一种感受留出表达空间？'],
      ['联结', '怎样的沟通能让双方都被听见？'],
      ['友谊', '有哪些支持你的人值得联系？'],
      ['停顿', '你是需要新的选择，还是需要先休息？'],
      ['失落', '承认遗憾之后，你还拥有什么支持？'],
      ['回忆', '一段旧经验给了你什么，也限制了你什么？'],
      ['想象', '哪些愿望可以转成具体可行的一步？'],
      ['离开', '什么需要已经发生变化，值得重新选择？'],
      ['满足', '你如何定义属于自己的满足？'],
      ['归属', '理想的共同生活需要哪些真实的沟通？'],
      ['敏感', '你可以如何温和地说出一个尚未成熟的想法？'],
      ['邀请', '美好的愿望需要怎样的实际承诺？'],
      ['共情', '理解他人时，怎样同时照顾自己？'],
      ['稳重', '感受强烈时，有什么方式让表达更清楚？'],
    ],
  },
  {
    id: 'swords',
    name: '宝剑',
    english: 'Swords',
    symbol: '†',
    entries: [
      ['辨明', '你需要把哪个模糊的问题说得更精确？'],
      ['犹疑', '做决定前还缺少哪些信息？'],
      ['难过', '你能怎样诚实而温柔地承认自己的难过？'],
      ['休整', '暂停什么能帮助你恢复注意力？'],
      ['冲突', '赢得争论之外，你真正希望保全什么？'],
      ['过渡', '离开旧处境时，有哪些帮助可以接受？'],
      ['策略', '你的计划是否需要更坦诚的沟通？'],
      ['局限', '哪些限制真实存在，哪些仍可以测试？'],
      ['忧虑', '把担忧写下来，哪些部分可以在白天逐项处理？'],
      ['收尾', '一段消耗结束后，最小的恢复行动是什么？'],
      ['求证', '面对新信息，你能先核查哪一项事实？'],
      ['直接', '清晰表达时，如何照顾对方的节奏？'],
      ['界限', '你希望把哪条界限表达得更明确？'],
      ['判断', '一个公平决定需要哪些证据？'],
    ],
  },
  {
    id: 'pentacles',
    name: '星币',
    english: 'Pentacles',
    symbol: '✧',
    entries: [
      ['种子', '什么小投入可以建立长期的基础？'],
      ['平衡', '多项任务之间，你需要怎样的优先顺序？'],
      ['协作', '每个人的专长可以怎样得到看见？'],
      ['守护', '对安全感的需要是否也给变化留了空间？'],
      ['求助', '遇到困难时，你可以向谁说明需要？'],
      ['给予', '怎样让付出与接受保持尊重？'],
      ['耐心', '你如何判断一项长期努力是否需要调整？'],
      ['练习', '今天可以认真练习哪一个小技能？'],
      ['自主', '你已建立了哪些值得珍惜的生活能力？'],
      ['延续', '你希望为共同生活留下怎样的基础？'],
      ['学习', '有什么可以通过实践而非想象开始学习？'],
      ['踏实', '怎样让进度稳定而不过度苛求自己？'],
      ['照料', '你的日常空间需要哪一份实际的照顾？'],
      ['经营', '你如何负责任地安排已有资源？'],
    ],
  },
];
export const TAROT_DECK: TarotCard[] = [
  ...MAJOR_ROWS.map(([name, english, keyword, prompt], i): TarotCard => ({
    id: `major-${i}`,
    name,
    english,
    keyword,
    prompt,
    arcana: 'major',
    symbol: '☼',
  })),
  ...SUIT_ROWS.flatMap((s) =>
    s.entries.map(([keyword, prompt], i): TarotCard => ({
      id: `${s.id}-${i + 1}`,
      name: `${s.name}${RANKS[i]}`,
      english: `${RANK_EN[i]} of ${s.english}`,
      keyword,
      prompt,
      arcana: 'minor',
      symbol: s.symbol,
    })),
  ),
];
export type DrawnCard = TarotCard & { reversed: boolean };
export function drawTarot(count: number, allowReversed = true): DrawnCard[] {
  return sample(TAROT_DECK, count).map((c) => ({ ...c, reversed: allowReversed && secureIndex(2) === 1 }));
}
export type Rune = { glyph: string; name: string; keyword: string; prompt: string };
export const RUNES: Rune[] = [
  ['ᚠ', 'Fehu', '资源', '你愿意怎样使用已有的资源？'],
  ['ᚢ', 'Uruz', '力量', '哪一种小行动能支持你的坚持？'],
  ['ᚦ', 'Thurisaz', '边界', '行动前，有什么需要停下来想一想？'],
  ['ᚨ', 'Ansuz', '语言', '一句更清晰的话能改变什么？'],
  ['ᚱ', 'Raidho', '旅程', '这段过程需要怎样的节奏？'],
  ['ᚲ', 'Kenaz', '照见', '什么新知识能让问题更明朗？'],
  ['ᚷ', 'Gebo', '交换', '互相给予时，怎样尊重彼此的选择？'],
  ['ᚹ', 'Wunjo', '喜悦', '什么小事带来了真实的愉快？'],
  ['ᚺ', 'Hagalaz', '变化', '面对不可控变化，你有哪些支持？'],
  ['ᚾ', 'Nauthiz', '需要', '真正的需要与习惯性的想要有何不同？'],
  ['ᛁ', 'Isa', '静止', '暂时停留能帮助你看见什么？'],
  ['ᛃ', 'Jera', '周期', '什么努力值得按自己的节奏持续？'],
  ['ᛇ', 'Eihwaz', '韧性', '过渡中，什么价值能支撑你？'],
  ['ᛈ', 'Perthro', '未知', '你可以接受哪些暂时没有答案的部分？'],
  ['ᛉ', 'Algiz', '保护', '哪条界限能让你感到更自在？'],
  ['ᛊ', 'Sowilo', '清晰', '把精力放在哪一件事最有帮助？'],
  ['ᛏ', 'Tiwaz', '原则', '你愿意为哪项公平原则承担责任？'],
  ['ᛒ', 'Berkano', '成长', '一个新计划需要怎样的照顾？'],
  ['ᛖ', 'Ehwaz', '协作', '共同前进需要哪些约定？'],
  ['ᛗ', 'Mannaz', '共同体', '你如何既独立又与人联结？'],
  ['ᛚ', 'Laguz', '流动', '你可以怎样表达正在变化的感受？'],
  ['ᛜ', 'Ingwaz', '酝酿', '什么尚未成熟，值得再留一点时间？'],
  ['ᛞ', 'Dagaz', '转折', '换个角度之后，你看到什么可能？'],
  ['ᛟ', 'Othala', '传承', '你想保留哪些经验，也想改变哪些惯例？'],
].map(([glyph, name, keyword, prompt]) => ({ glyph, name, keyword, prompt }));
export function drawRunes(count: number): Rune[] {
  return sample(RUNES, count);
}
const DICE_PLANETS = [
  '太阳',
  '月亮',
  '水星',
  '金星',
  '火星',
  '木星',
  '土星',
  '天王星',
  '海王星',
  '冥王星',
  '北交点',
  '南交点',
];
export const HOUSE_THEMES = [
  '自我呈现',
  '资源与价值',
  '交流与学习',
  '家与归属',
  '创造与玩心',
  '日常与工作',
  '合作与关系',
  '共享与边界',
  '远方与观念',
  '角色与责任',
  '朋友与愿望',
  '独处与回顾',
];
export function rollAstrologyDice() {
  const house = secureIndex(12) + 1;
  return {
    planet: DICE_PLANETS[secureIndex(12)],
    sign: SIGNS[secureIndex(12)],
    house,
    theme: HOUSE_THEMES[house - 1],
  };
}
export const SEFIROT = [
  { name: 'Keter', chinese: '冠冕', keyword: '意向', prompt: '这段探索最初的愿望是什么？' },
  { name: 'Chokhmah', chinese: '智慧', keyword: '萌发', prompt: '你想记下哪个尚未展开的想法？' },
  { name: 'Binah', chinese: '理解', keyword: '分辨', prompt: '怎样为这个想法建立清晰结构？' },
  { name: 'Chesed', chinese: '慈爱', keyword: '给予', prompt: '你能以什么具体方式表达善意？' },
  { name: 'Gevurah', chinese: '力量', keyword: '界限', prompt: '一份善意需要怎样的边界？' },
  { name: 'Tiferet', chinese: '美', keyword: '协调', prompt: '你希望在哪两种需要之间找到协调？' },
  { name: 'Netzach', chinese: '恒久', keyword: '坚持', prompt: '什么值得你持续投入？' },
  { name: 'Hod', chinese: '荣光', keyword: '表达', prompt: '如何清晰地说出你正在学习的内容？' },
  { name: 'Yesod', chinese: '根基', keyword: '联结', prompt: '让想法落地需要哪些关系与习惯？' },
  { name: 'Malkhut', chinese: '王国', keyword: '实践', prompt: '今天能完成的一件小事是什么？' },
];
export const MINERALS = [
  {
    id: 'quartz',
    name: '石英',
    english: 'Quartz',
    formula: 'SiO₂',
    family: '氧化物',
    hue: '#d7d5e4',
    note: '石英晶体标本可用于认识矿物的外形、颜色和生长条件。颜色、透明度及产地应结合具体标本记录，不用颜色推断所谓能量。',
    question: '选择一件日常物品，记录它的材料、纹理与带给你的个人联想。',
    url: 'https://www.si.edu/object/quartz-crystals%3Anmnheducation_10019240',
  },
  {
    id: 'calcite',
    name: '方解石',
    english: 'Calcite',
    formula: 'CaCO₃',
    family: '碳酸盐',
    hue: '#dbc6a5',
    note: '方解石属于碳酸盐矿物。认识矿物时，晶体外形与化学组成属于不同信息，透明或有光泽并不表示标本都是石英。',
    question: '观察光线改变时的颜色与阴影，用一句不带功效判断的话描述它。',
    url: 'https://uwaterloo.ca/earth-sciences-museum/resources/detailed-rocks-and-minerals-articles/calcite-limestone-and-marble',
  },
  {
    id: 'fluorite',
    name: '萤石',
    english: 'Fluorite',
    formula: 'CaF₂',
    family: '卤化物',
    hue: '#b6c7a7',
    note: '萤石的化学组成为氟化钙，馆藏标本具有不同颜色和产地。矿物资料说明其材料性质，不证明招财、疗愈或改变人体能量的主张。',
    question: '把欣赏材料的体验与对材料功效的期待分开记录。',
    url: 'https://digitalcommons.nmsu.edu/zuhlcollection/1546/',
  },
];
