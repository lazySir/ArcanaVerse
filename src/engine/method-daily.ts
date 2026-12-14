import { LunarUtil } from 'lunar-typescript';
import { FORTUNE_THEMES } from '../data/fortune-content';
import { BAZI_CONCLUSIONS } from '../data/interpretation-conclusions';
import { validDailyDate } from '../lib/daily';
import { calculateBazi, calculateCalendar, type BaziInput, type BaziResult } from './chinese';
import { DAILY_THEMES } from './daily';
import { analyzeHexagram, TRIGRAMS } from './divination';
import { explainResult, READING_FOCUSES, type Reading, type ReadingFocus } from './interpretation';
import type { DrawnCard } from './western';
import { getTarotSpread, resolveTarotCards, type TarotSpreadId } from './tarot-spreads';

export const METHOD_DAILY_VERSION = 'method-daily-2026.12.13-v3';

export type DailyMethod = 'bazi' | 'tarot' | 'meihua';
export type MethodDailyReading = {
  version: string;
  method: DailyMethod;
  date: string;
  title: string;
  verdict: string;
  suitable: string[];
  avoid: string[];
  evidence: string[];
  boundary: string;
  contextLabel: string;
  raw: Record<string, unknown>;
  reading: Reading;
};
export type DailyBaziInput = Pick<BaziInput, 'date' | 'time' | 'daySect'>;
export type DailyTarotInput = {
  question: string;
  focus: ReadingFocus;
  cards: DrawnCard[];
  spreadId?: TarotSpreadId;
  drawMode?: 'random' | 'manual';
  allowReversed?: boolean;
  optionA?: string;
  optionB?: string;
};
export type DailyMeihuaInput = { question: string; upperSeed: number; lowerSeed: number };

function checkDate(date: string) {
  if (!validDailyDate(date)) throw new Error('请选择1901–2099年有效的公历日期。');
}
function questionText(question: string) {
  if (typeof question !== 'string' || !question.trim() || question.length > 500)
    throw new Error('请填写不超过500字的本次问题。');
  return question.trim();
}
function knownGod(god: string) {
  const normalized = god === '偏官' ? '七杀' : god;
  if (!Object.hasOwn(FORTUNE_THEMES, normalized)) throw new Error('无法读取本次十神关系。');
  return normalized;
}
function readResult(method: DailyMethod, raw: Record<string, unknown>): Reading {
  const reading = explainResult(method, raw);
  if (!reading?.conclusion) throw new Error('本次资料未能生成完整解读，请检查输入。');
  return reading;
}
function unique(values: string[]) {
  return [...new Set(values)];
}
function finish(
  method: DailyMethod,
  date: string,
  raw: Record<string, unknown>,
  reading: Reading,
  evidence: string[],
  boundary: string,
  contextLabel: string,
): MethodDailyReading {
  const conclusion = reading.conclusion;
  if (!conclusion) throw new Error('本次解读缺少结论。');
  // Interpretation sources and trigram objects come from shared tables. Detach every
  // nested value before exposing a mutable result or persisting it as a snapshot.
  return structuredClone({
    version: METHOD_DAILY_VERSION,
    method,
    date,
    title: reading.title,
    verdict: conclusion.verdict,
    suitable: [...conclusion.suitable],
    avoid: [...conclusion.avoid],
    evidence: [...evidence],
    boundary,
    contextLabel,
    raw,
    reading: { ...reading, boundary },
  });
}

// Each hour stem is classified against the natal day master by the original bazi engine.
// Combining that natal category with the daily category is this project's editorial rule.
const HOUR_ADVICE: Record<string, { verdict: string; suitable: string; avoid: string }> = {
  比肩: {
    verdict: '安排上先留一段自己作主的时间，不必凡事等人一起。',
    suitable: '独立完成一项小事',
    avoid: '因为比较临时改计划',
  },
  劫财: {
    verdict: '临时帮忙先问清要花多少时间，自己的事情也要留出位置。',
    suitable: '先确认帮忙范围',
    avoid: '不好意思就接下所有请求',
  },
  食神: {
    verdict: '给手头的事留一个从容收尾，做出小成果，也记得按时休息。',
    suitable: '从容完成一个小成果',
    avoid: '只顾享受忘了收尾',
  },
  伤官: {
    verdict: '想改的地方可以说，先带上具体办法，发消息前再缓一句。',
    suitable: '带着改法表达意见',
    avoid: '未经重读发出气话',
  },
  正财: {
    verdict: '把答应的小事一件件兑现，今天先照看已有的安排。',
    suitable: '兑现一项已答应的事',
    avoid: '临时添项挤掉原约定',
  },
  偏财: {
    verdict: '新邀约先聊清条件，小范围接触就好，不用当场投入太多。',
    suitable: '问清新邀约的条件',
    avoid: '初次接触就投入过多',
  },
  正官: {
    verdict: '先对齐要求与交付时间，谁负责什么说清楚，后面少些反复。',
    suitable: '确认验收要求与时间',
    avoid: '未问标准就埋头全做',
  },
  七杀: {
    verdict: '时间越紧越要留核查余地，先完成最要紧的一步。',
    suitable: '给紧急安排留核查时间',
    avoid: '被催促就跳过核对',
  },
  正印: {
    verdict: '不清楚的地方先找可靠资料或请教一个人，再把答案用起来。',
    suitable: '请教并应用一个答案',
    avoid: '只收集资料不动手',
  },
  偏印: {
    verdict: '换个角度可以，先找一条事实验证想法，别替别人补完心思。',
    suitable: '用事实验证一个猜想',
    avoid: '凭片面线索替人下结论',
  },
};
type BranchRelation = '六冲' | '六合' | '同支' | '无上述直接关系';
const BRANCH_PAIRS = {
  六合: ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'],
  六冲: ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'],
};
function branchRelation(a: string, b: string): BranchRelation {
  if (a === b) return '同支';
  for (const relation of ['六冲', '六合'] as const)
    if (BRANCH_PAIRS[relation].some((pair) => pair === a + b || pair === b + a)) return relation;
  return '无上述直接关系';
}
const BRANCH_ADVICE: Record<BranchRelation, { verdict: string; suitable: string; avoid: string }> = {
  六冲: {
    verdict: '安排上若有两头拉扯，先协调轻重，别靠硬顶解决。',
    suitable: '为相互牵扯的安排排先后',
    avoid: '硬把冲突安排塞进同一时段',
  },
  六合: {
    verdict: '需要配合的事可以主动商量，也把各自的责任说清。',
    suitable: '确认合作双方的职责',
    avoid: '因为熟悉就省略约定',
  },
  同支: {
    verdict: '熟悉的做法可以先用，再查一眼旧习惯里容易漏掉的地方。',
    suitable: '检查熟悉流程的漏项',
    avoid: '凭熟练跳过最后检查',
  },
  无上述直接关系: {
    verdict: '眼前这一步按实际条件安排，不必额外寻找吉凶信号。',
    suitable: '按真实条件安排今天',
    avoid: '把普通变化都当成征兆',
  },
};

export function baziDaily(date: string, input: DailyBaziInput): MethodDailyReading {
  checkDate(date);
  if (!validDailyDate(input.date) || input.date > date) throw new Error('出生日期须为当天或此前的有效日期。');
  const natal = calculateBazi({
    date: input.date,
    time: input.time,
    // The shared full-chart API requires a luck-direction parameter. Daily readings
    // use only pillars; never expose or persist this unused internal default.
    gender: 'male',
    daySect: input.daySect,
  });
  return baziReadingForDate(date, natal);
}

export function baziReadingForDate(date: string, natal: BaziResult): MethodDailyReading {
  checkDate(date);
  const input = natal.input;
  const physical = input.calendarInput;
  if ((physical?.date ?? input.date) > date) throw new Error('出生日期不能晚于查看日期。');
  const adjusted = physical && (physical.date !== input.date || physical.time !== input.time);
  const clockLabel = adjusted ? `校正钟点，交节按东八区 ${physical.date} ${physical.time}` : '东八区';
  const calendar = calculateCalendar({ date, time: '12:00' });
  const dailyStem = calendar.dayGanzhi[0];
  const dailyBranch = calendar.dayGanzhi[1];
  const dailyGod = knownGod(LunarUtil.SHI_SHEN[natal.dayMaster + dailyStem]);
  const hour = natal.pillars[3];
  const hourGod = knownGod(hour.stemGod);
  const hourAdvice = HOUR_ADVICE[hourGod];
  const branchRelations = natal.pillars.map((pillar) => ({
    pillar: pillar.name,
    natalBranch: pillar.branch,
    dailyBranch,
    relation: branchRelation(dailyBranch, pillar.branch),
  }));
  const relation = (['六冲', '六合', '同支', '无上述直接关系'] as const).find((candidate) =>
    branchRelations.some((row) => row.relation === candidate),
  )!;
  const branchAdvice = BRANCH_ADVICE[relation];
  const theme = FORTUNE_THEMES[dailyGod];
  const verdict =
    '今天，' +
    BAZI_CONCLUSIONS[dailyGod].verdict.replace('这张盘的做事提醒是：', '') +
    hourAdvice.verdict +
    branchAdvice.verdict;
  const conclusion = {
    verdict,
    suitable: unique([theme.suitable[0], hourAdvice.suitable, branchAdvice.suitable]),
    avoid: unique([theme.avoid[0], hourAdvice.avoid, branchAdvice.avoid]),
  };
  const boundary =
    '本站简式八字日读：以本命日主对照流日干十神，以本命时干十神补充行动，再核对流日支与四柱的同支、六合、六冲；组合顺序为本站约定，六冲优先，其次六合、同支。出生时刻用于真实时柱与相关提醒，本页不取大运。流日以东八区所选公历日正午取值，出生换日按所选规则；未分析旺衰喜忌、合化、刑害和流时，不代表完整流派断法或事件预测。';
  const convention = natal.input.daySect === 1 ? '23:00换日' : '00:00换日';
  const evidence = [
    `出生输入：${input.date} ${input.time}，${convention}，${adjusted ? clockLabel : '东八区标准时'}。`,
    `本命四柱：${natal.pillars.map((pillar) => pillar.name + pillar.ganzhi).join('、')}；日主${natal.dayMaster}。`,
    `${date}正午为${calendar.dayGanzhi}日；流日干${dailyStem}相对日主${natal.dayMaster}为${dailyGod}，决定第一组提醒。`,
    `出生时柱${hour.ganzhi}；时干${hour.stem}相对日主${natal.dayMaster}为${hourGod}，按本站约定参与第二组具体行动。`,
    ...branchRelations.map((row) =>
      row.relation === '无上述直接关系'
        ? `流日支${dailyBranch}与本命${row.pillar}${row.natalBranch}：无同支、六合或六冲。`
        : `流日支${dailyBranch}与本命${row.pillar}${row.natalBranch}：${dailyBranch}${row.natalBranch}${row.relation}。`,
    ),
    `本次附加提醒按六冲、六合、同支的顺序采用${relation}；结构名称不等于已经发生的事情或吉凶判断。`,
  ];
  const raw = {
    kind: 'bazi',
    input: {
      date: natal.input.date,
      time: natal.input.time,
      daySect: natal.input.daySect,
      ...(adjusted ? { calendarInput: { date: physical.date, time: physical.time } } : {}),
    },
    pillars: natal.pillars,
    dayMaster: natal.dayMaster,
    elementCounts: natal.elementCounts,
    provenance: natal.provenance,
    targetDate: date,
    dailyCalendar: {
      date,
      dayGanzhi: calendar.dayGanzhi,
      weekday: calendar.weekday,
      lunar: { text: calendar.lunar.text },
      currentTerm: { name: calendar.currentTerm.name },
    },
    dailyComparison: {
      dayMaster: natal.dayMaster,
      dailyStem,
      dailyBranch,
      dailyGod,
      hourGod,
      branchRelations,
    },
  };
  const base = readResult('bazi', raw);
  const reading: Reading = {
    ...base,
    version: METHOD_DAILY_VERSION,
    title: '今日八字：' + DAILY_THEMES[dailyGod].title,
    summary: `本次以${input.date} ${input.time}的四柱，对照${date}的${calendar.dayGanzhi}日；本命时柱与当天关系共同参与提醒。`,
    conclusion: { ...conclusion, suitable: [...conclusion.suitable], avoid: [...conclusion.avoid] },
    items: [
      {
        id: 'daily-comparison',
        title: '本次资料怎样参与今日结果',
        explanation:
          '流日十神决定主提醒；本命时干十神决定辅助行动；流日支逐一对照四柱地支，按公开次序补充一组提醒。这是本站组合规则。',
        evidence: [...evidence],
        sourceIds: ['lunar', 'editorial'],
      },
      ...base.items,
    ],
    nextSteps: [...conclusion.suitable],
    boundary,
  };
  return finish(
    'bazi',
    date,
    raw,
    reading,
    evidence,
    boundary,
    `${input.date} ${input.time} · ${convention} · ${clockLabel}`,
  );
}

export function tarotDaily(date: string, input: DailyTarotInput): MethodDailyReading {
  checkDate(date);
  const question = questionText(input.question);
  if (!READING_FOCUSES.some((focus) => focus.id === input.focus)) throw new Error('请选择本次关注的方面。');
  const spread = getTarotSpread(input.spreadId, Array.isArray(input.cards) ? input.cards.length : 0);
  if (!spread) throw new Error('请提供与所选牌阵数量一致的实际牌面。');
  const drawMode = input.drawMode === undefined ? 'random' : input.drawMode;
  if (!['random', 'manual'].includes(drawMode)) throw new Error('请选择随机抽牌或手动录入。');
  const allowReversed = input.allowReversed === undefined ? true : input.allowReversed;
  const cards = resolveTarotCards(input.cards, spread.id, allowReversed);
  let options: { a: string; b: string } | undefined;
  if (spread.id === 'two-path') {
    if (
      ![input.optionA, input.optionB].every(
        (option) => typeof option === 'string' && option.trim().length > 0 && option.length <= 80,
      )
    )
      throw new Error('请分别填写1至80字的方案A和方案B。');
    options = { a: input.optionA!.trim(), b: input.optionB!.trim() };
  } else if (input.optionA !== undefined || input.optionB !== undefined) {
    throw new Error('只有双方案探索需要填写两个方案。');
  }
  const raw = {
    kind: 'tarot',
    date,
    question,
    focus: input.focus,
    cards,
    spreadId: spread.id,
    drawMode,
    allowReversed,
    spread: {
      id: spread.id,
      label: spread.label,
      description: spread.description,
      positions: spread.positions,
    },
    ...(options ? { options } : {}),
  };
  const reading = readResult('tarot', raw);
  const boundary =
    '本次日期是提问范围，塔罗不按日期或生辰排盘；结论只来自本次实际牌面与正逆位。问题和关注角度用于组织阅读，不自动解析问题全文。' +
    reading.boundary;
  const evidence = [
    `本次提问范围：${date}（东八区公历日）；问题：${question}`,
    `牌阵：${spread.label}；来源：${drawMode === 'manual' ? '手动录入' : '随机抽取'}；${allowReversed ? '允许逆位' : '仅正位'}。`,
    ...reading.items.flatMap((item) => item.evidence),
  ];
  return finish(
    'tarot',
    date,
    raw,
    reading,
    evidence,
    boundary,
    `${date} · ${spread.label} · ${cards.length}张牌 · ${drawMode === 'manual' ? '手动录入' : '随机抽取'} · ${READING_FOCUSES.find((focus) => focus.id === input.focus)!.label}`,
  );
}

export function meihuaDaily(date: string, input: DailyMeihuaInput): MethodDailyReading {
  checkDate(date);
  const question = questionText(input.question);
  for (const seed of [input.upperSeed, input.lowerSeed])
    if (!Number.isSafeInteger(seed) || seed < 1 || seed > 1_000_000_000)
      throw new Error('两次报数都须为1–1000000000的整数。');
  // Same two-number convention as divination.meihua, with an explicit calendar day.
  const upper = TRIGRAMS[(input.upperSeed - 1) % 8];
  const lower = TRIGRAMS[(input.lowerSeed - 1) % 8];
  const total = input.upperSeed + input.lowerSeed;
  const movingLine = ((total - 1) % 6) + 1;
  const cast = [...lower.bits, ...upper.bits].map((bit, index) =>
    index === movingLine - 1 ? (bit ? 9 : 6) : bit ? 7 : 8,
  );
  const selectedDay = analyzeHexagram(cast, date);
  const body = movingLine <= 3 ? upper : lower;
  const use = movingLine <= 3 ? lower : upper;
  const elements = ['木', '火', '土', '金', '水'];
  const delta = (elements.indexOf(use.element) - elements.indexOf(body.element) + 5) % 5;
  const raw = {
    ...selectedDay,
    body,
    use,
    relationship: ['体用比和', '体生用', '体克用', '用克体', '用生体'][delta],
    seeds: { upper: input.upperSeed, lower: input.lowerSeed, moving: total },
    method: '两数和取动爻（报数法约定）',
    question,
  };
  const reading = readResult('meihua', raw);
  const boundary =
    '本次采用两数报数法：首数除8取上卦、次数除8取下卦，两数之和除6取动爻，余0分别取8或6。所选日期用于本次提问和当天历法字段，日期不改变报数卦；本页按本卦给结论，变卦与体用作为细读依据，不声称自动断应期。' +
    reading.boundary;
  const evidence = [
    `本次问题：${question}；日期${date}，日柱${selectedDay.day}。`,
    `首数${input.upperSeed}取上卦${raw.original.upper.name}，次数${input.lowerSeed}取下卦${raw.original.lower.name}；和数${raw.seeds.moving}取第${raw.moving[0]}爻动。`,
    ...reading.items.flatMap((item) => item.evidence),
  ];
  return finish(
    'meihua',
    date,
    raw,
    reading,
    evidence,
    boundary,
    `${date} · 报数${input.upperSeed}、${input.lowerSeed} · 第${raw.moving[0]}爻动`,
  );
}
