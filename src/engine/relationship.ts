import { LunarUtil } from 'lunar-typescript';
import { validDailyDate } from '../lib/daily';
import { profileTime, type Profile } from '../lib/profiles';
import { calculateBazi, calculateZiwei, type Element, type ZiweiPalace } from './chinese';
import { branchRelations, elementRelation, STEMS } from './foundations';
import { compositeChart, findAspects, lifePath, planetaryChart, type Chart } from './western';
import { chartHouses, houseNumber } from './western-advanced';

// Choosing a topic changes the conversation and the palace to inspect, never the charts.
export const RELATIONSHIPS = {
  partners: {
    label: '伴侣',
    palace: '夫妻',
    topic: '陪伴和独处怎么安排',
    question: '这周你想留哪段时间一起过，哪段时间自己安排？',
    action: '各自选一段想保留的时间，先说想怎么过，再一起看日历。',
  },
  interest: {
    label: '心仪对象',
    palace: '仆役',
    topic: '发出一次容易拒绝的邀请',
    question: '这周有兴趣一起喝杯茶吗？不方便也没关系。',
    action: '把邀请说清楚，给对方留出回答的时间。没有得到明确同意，就先停在这里。',
  },
  spouses: {
    label: '夫妻',
    palace: '夫妻',
    topic: '让看不见的家务也有人接手',
    question: '最近哪件家事最占心力？从记住它到做完，我们怎么分？',
    action: '选一件反复发生的家事，约好谁来安排、谁来做，以及忙不过来时怎么交接。',
  },
  family: {
    label: '家人',
    palace: '田宅',
    topic: '先问清楚，再伸手帮忙',
    question: '这件事你希望我帮到哪一步？哪些部分想自己决定？',
    action: '说清自己能提供的帮助和时间。先听完回应，把最后的选择留给当事人。',
  },
  friends: {
    label: '朋友',
    palace: '仆役',
    topic: '听一听，还是一起想办法',
    question: '你现在更想让我听你说，还是一起找个办法？',
    action: '先确认彼此有没有时间。聊完用一句话复述你听到的重点，给对方补充的机会。',
  },
  coworkers: {
    label: '同事',
    palace: '官禄',
    topic: '把交接标准说具体',
    question: '这次交接，做到哪一步你就能接手？如果延期，最晚何时同步？',
    action: '把交付内容、负责人和确认时间写在同一条消息里，请对方修正遗漏。',
  },
};
export type RelationshipKind = keyof typeof RELATIONSHIPS;
export const RELATIONSHIP_ORB = 6;
function resolveClock(profile: Profile, side: string) {
  try {
    if (!validDailyDate(profile.date)) throw new Error('请核对公历出生日期。');
    if (profile.time === '') return null;
    if (!profile.city.trim() && profile.clockBasis !== 'utc8') {
      throw new Error('使用太阳时需要出生地，请补充地点或选择 UTC+8。');
    }
    const { pillarInput, calendarInput, result } = profileTime(profile);
    return { pillarInput, calendarInput, utcIso: result.utcIso };
  } catch (error) {
    throw new Error(`${side}档案 · ${error instanceof Error ? error.message : '请核对出生资料。'}`);
  }
}

type Clock = NonNullable<ReturnType<typeof resolveClock>>;

function birthPillars(profile: Profile, clock: Clock) {
  const { pillars, elementCounts } = calculateBazi({
    ...clock.pillarInput,
    calendarInput: clock.calendarInput,
    daySect: profile.daySect,
    luckSect: profile.luckSect,
    // The shared adapter requires a luck direction. Only gender-independent pillars leave here.
    gender: profile.gender ?? 'male',
  });
  const { ganzhi, stem, branch, elements } = pillars[2];
  return {
    day: ganzhi,
    stem,
    branch,
    stemElement: elements[0] as Element,
    branchElement: elements[1] as Element,
    pillars: pillars.map((p) => p.ganzhi),
    counts: elementCounts,
  };
}

type BirthPillars = ReturnType<typeof birthPillars>;

function perspective(from: BirthPillars, to: BirthPillars) {
  const god = LunarUtil.SHI_SHEN[from.stem + to.stem];
  if (!god) throw new Error('无法核对双方日干的十神关系。');
  return { god: god === '偏官' ? '七杀' : god, relation: elementRelation(from.stemElement, to.stemElement) };
}

function comparePillars(a: BirthPillars, b: BirthPillars) {
  const pair = a.stem + b.stem;
  let stems = '';
  if (a.stem === b.stem) stems = '同干';
  else if (LunarUtil.HE_GAN_5[STEMS.indexOf(a.stem)] === b.stem) stems = '天干五合';
  // Same four stem clashes as chinese.ts. LunarUtil.CHONG_GAN is a different table.
  else if (['甲庚', '乙辛', '丙壬', '丁癸'].some((s) => s === pair || s === b.stem + a.stem))
    stems = '天干相冲';
  const branches = branchRelations(a.branch, b.branch);
  if (a.branch === b.branch) branches.unshift('同支');
  return { fromA: perspective(a, b), fromB: perspective(b, a), stems, branches };
}

function palaceSummary(palaces: ZiweiPalace[], name: string) {
  const palace = palaces.find((p) => p.name === name || (name === '仆役' && p.name === '交友'));
  if (!palace) throw new Error(`未找到${name}宫。`);
  return {
    name: palace.name,
    stem: palace.stem,
    branch: palace.branch,
    stars: palace.majorStars.map((star) => star.name),
  };
}

function natalPalaces(profile: Profile, clock: Clock | null, focus: string) {
  if (!clock) return { ziwei: null, ziweiNote: '出生时刻未知，无法安命宫和主星。' };
  if (!profile.gender) return { ziwei: null, ziweiNote: '未填写排盘性别，暂不排紫微盘。' };
  try {
    const { palaces } = calculateZiwei({
      ...clock.pillarInput,
      gender: profile.gender,
      ziweiDayDivide: profile.daySect === 1 ? 'forward' : 'current',
      // The adapter also produces transits. Keep only natal data, independent of today.
      targetDate: clock.pillarInput.date,
    });
    return {
      ziwei: { soul: palaceSummary(palaces, '命宫'), focus: palaceSummary(palaces, focus) },
      ziweiNote: '',
    };
  } catch (error) {
    return { ziwei: null, ziweiNote: error instanceof Error ? error.message : '紫微排盘失败，请核对档案。' };
  }
}

function person(profile: Profile, clock: Clock | null, focus: string) {
  return {
    clock,
    path: lifePath(profile.date),
    bazi: clock ? birthPillars(profile, clock) : null,
    ...natalPalaces(profile, clock, focus),
  };
}

export function compareCharts(a: Chart, b: Chart) {
  const synastry = findAspects(a.positions, b.positions, RELATIONSHIP_ORB);
  try {
    const { positions } = compositeChart(a, b);
    return {
      synastry,
      composite: {
        positions: positions.map(({ name, longitude, sign, degree }) => ({ name, longitude, sign, degree })),
        aspects: findAspects(positions, undefined, RELATIONSHIP_ORB),
      },
      compositeNote: '',
    };
  } catch (error) {
    return {
      synastry,
      composite: null,
      compositeNote: error instanceof Error ? error.message : '组合中点无法确定。',
    };
  }
}

function overlays(a: Chart, b: Chart, first: Profile, second: Profile) {
  // An empty city can carry UTC+8 placeholder coordinates. Never compute either angle in that case.
  if (!first.city.trim() || !second.city.trim()) {
    return {
      overlays: null,
      houseNote: '缺少出生地，未计算上升点和双向落宫。请在档案中补充双方的实际出生地。',
    };
  }
  const locate = (points: Chart, host: Chart, profile: Profile) => {
    const { cusps } = chartHouses(host, profile.latitude, profile.longitude, 'whole-sign');
    return points.positions.map((p) => ({ planet: p.name, house: houseNumber(p.longitude, cusps) }));
  };
  try {
    return { overlays: { aInB: locate(a, b, second), bInA: locate(b, a, first) }, houseNote: '' };
  } catch (error) {
    return { overlays: null, houseNote: error instanceof Error ? error.message : '无法确定宫位。' };
  }
}

function westernPair(a: Profile, b: Profile, clockA: Clock, clockB: Clock) {
  const x = planetaryChart(new Date(clockA.utcIso));
  const y = planetaryChart(new Date(clockB.utcIso));
  return { ...compareCharts(x, y), ...overlays(x, y, a, b) };
}

export function calculateRelationship(first: Profile, second: Profile, kind: RelationshipKind) {
  if (!first.id || !second.id || first.id === second.id) throw new Error('请选择两份不同的档案。');
  if (!Object.hasOwn(RELATIONSHIPS, kind)) throw new Error('请选择有效的关系类型。');
  const guide = RELATIONSHIPS[kind];
  const clockA = resolveClock(first, '甲方');
  const clockB = resolveClock(second, '乙方');
  const a = person(first, clockA, guide.palace);
  const b = person(second, clockB, guide.palace);
  return {
    guide,
    a,
    b,
    bazi: a.bazi && b.bazi ? comparePillars(a.bazi, b.bazi) : null,
    western: clockA && clockB ? westernPair(first, second, clockA, clockB) : null,
  };
}

export type RelationshipResult = ReturnType<typeof calculateRelationship>;
