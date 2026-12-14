import type { DayEntry } from '../lib/daily';
import type { SavedRecord } from '../lib/storage';
import type { Reading, ReadingItem, ReadingSource } from './interpretation';

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isText);
}

function isSourceUrl(value: unknown): value is string {
  if (!isText(value)) return false;
  if (value === '#/sources') return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Saved interpretations keep their original rules and must be safe to render after import. */
export function isSavedReading(value: unknown, toolId: string): value is Reading {
  if (
    !isObject(value) ||
    value.toolId !== toolId ||
    !isText(value.version) ||
    !isText(value.title) ||
    !isText(value.summary) ||
    !isText(value.boundary) ||
    !isTextList(value.nextSteps) ||
    !Array.isArray(value.items) ||
    !Array.isArray(value.sources)
  )
    return false;

  if (
    'conclusion' in value &&
    (!isObject(value.conclusion) ||
      !isText(value.conclusion.verdict) ||
      !isTextList(value.conclusion.suitable) ||
      value.conclusion.suitable.length === 0 ||
      !isTextList(value.conclusion.avoid) ||
      value.conclusion.avoid.length === 0)
  )
    return false;

  if (
    !value.sources.every(
      (source) =>
        isObject(source) &&
        isText(source.id) &&
        isText(source.title) &&
        isSourceUrl(source.url) &&
        isText(source.scope),
    )
  )
    return false;

  const sourceIds = new Set(value.sources.map((source) => (source as { id: string }).id));
  return value.items.every(
    (item) =>
      isObject(item) &&
      isText(item.id) &&
      isText(item.title) &&
      isText(item.explanation) &&
      isTextList(item.evidence) &&
      isTextList(item.sourceIds) &&
      item.sourceIds.every((id) => sourceIds.has(id)),
  );
}

export const guideQuestions = [
  { id: 'why', label: '为什么这样解读？' },
  { id: 'simple', label: '能说简单点吗？' },
  { id: 'work', label: '工作上怎么做？' },
  { id: 'relationships', label: '关系中怎么说？' },
  { id: 'time', label: '能看出时间吗？' },
  { id: 'compare', label: '和上次有何不同？' },
] as const;
export type GuideQuestion = (typeof guideQuestions)[number]['id'];

type GuideAnswer = {
  lead: string;
  steps: string[];
  item?: ReadingItem;
  sources: ReadingSource[];
};

// Prefer the saved observation behind the takeaway. The last card is the action
// position in all four built-in spreads. A user's focus is a separate observation.
function mainObservation(reading: Reading) {
  const { items, toolId } = reading;
  if (toolId === 'tarot') return items.filter((item) => /^card-\d+$/.test(item.id)).at(-1) ?? items[0];
  return (
    items.find((item) => ['daily-comparison', 'ten-god', 'main', 'major-stars'].includes(item.id)) ?? items[0]
  );
}

function timeScope(reading: Reading) {
  if (reading.items.some((item) => item.id === 'daily-comparison'))
    return '这份提醒只对照所选公历日。可以在当日结束时回顾，不能据此推算事情会在几点发生。';
  switch (reading.toolId) {
    case 'iching':
    case 'liuyao':
    case 'meihua':
      return '爻位从下往上数。第几爻动，指的是哪一处发生变化，不能换算成几天后应验。';
    case 'tarot':
      return '牌位说明每张牌回答什么问题。即使提问限定了日期，牌的顺序也推不出事件发生的日子。';
    case 'bazi':
    case 'ziwei':
      return '出生时刻用于排盘。要看某一段时间，先核对盘中是否列出对应的运限和起止日期。单个符号无法给出事件日期。';
    case 'transit':
      return '行运相位对应选定时刻与本命盘的角度。要查一段时间内的变化，需要另有区间数据。';
    case 'calendar':
    case 'date-selection':
    case 'time':
      return '日期与钟点要按原记录的历法、时区和范围核对。安排日程时，再向相关的人确认是否可行。';
    default:
      return '这份解读没有给出可验证的事件时间表。可以自己约一个复盘时间，届时只记录实际发生的变化。';
  }
}

function takeaway(reading: Reading) {
  return reading.conclusion?.verdict ?? reading.summary;
}

function action(reading: Reading) {
  return reading.conclusion?.suitable[0] ?? reading.nextSteps[0];
}

/** Only use text already in the reading. A saved result never enters the calculation engine. */
export function guideAnswer(
  reading: Reading,
  question: Exclude<GuideQuestion, 'compare'>,
  itemIndex?: number,
): GuideAnswer {
  const focus = action(reading) ?? mainObservation(reading)?.title ?? reading.title;
  switch (question) {
    case 'why': {
      const item =
        (itemIndex === undefined ? undefined : reading.items[itemIndex]) ?? mainObservation(reading);
      return {
        item,
        lead: item?.explanation ?? reading.summary,
        steps: item?.evidence.length ? item.evidence : ['这份解读没有保存这一项的具体依据。'],
        sources: reading.sources.filter((source) => item?.sourceIds.includes(source.id)),
      };
    }
    case 'simple':
      return { lead: takeaway(reading), steps: action(reading) ? [focus] : [], sources: [] };
    case 'work':
      return {
        lead: `把「${focus}」放进手头的一项任务里。`,
        steps: [
          '只挑一件今天能完成的事，写下交付物和验收人。例如，先把方案的前三行发给同事确认方向。',
          '留出 30 分钟试做。结束时对照完成标准，记下还缺哪一条信息、该向谁确认。',
        ],
        sources: [],
      };
    case 'relationships':
      return {
        lead: `从「${focus}」出发，想想你希望对方了解哪件事。`,
        steps: [
          '先说自己看到的事和需要。例如，“这周有两次临时改期，我有点难安排时间。”',
          '提一个能协商的请求。“下次能提前告诉我吗？你觉得怎样更方便？”听完对方的想法，再确认彼此的约定。',
        ],
        sources: [],
      };
    case 'time':
      return { lead: timeScope(reading), steps: [reading.boundary], sources: [] };
  }
}

/** Only the selector and the validated reading leave this adapter. Never include
 * raw questions, record titles (sometimes birth dates), notes or journal text. */
export function comparisonChoices(toolId: string, records: SavedRecord[], days: DayEntry[]) {
  const choices: { id: string; label: string; savedAt: number; reading: Reading }[] = [];
  const clock = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    dateStyle: 'short',
    timeStyle: 'medium',
  });
  for (const { id, tool, createdAt, data } of records) {
    if (tool !== toolId || !isObject(data) || !isSavedReading(data.reading, toolId)) continue;
    const savedAt = Date.parse(createdAt);
    if (!Number.isFinite(savedAt)) continue;
    choices.push({
      id: `record:${id}`,
      label: `工坊 · ${clock.format(savedAt)} · ${data.reading.title}`,
      savedAt,
      reading: data.reading,
    });
  }
  for (const { date, updatedAt, methodReading } of days) {
    if (methodReading?.method !== toolId || !isSavedReading(methodReading.reading, toolId)) continue;
    choices.push({
      id: `day:${date}`,
      label: `日读 · ${date} · ${methodReading.reading.title}`,
      savedAt: Date.parse(updatedAt),
      reading: methodReading.reading,
    });
  }
  return choices.sort((a, b) => b.savedAt - a.savedAt);
}

export function compareReadings(current: Reading, previous: Reading | undefined) {
  if (!previous || previous.toolId !== current.toolId) return null;
  const evidence = (reading: Reading) => new Set(reading.items.flatMap((item) => item.evidence));
  const now = evidence(current);
  const then = evidence(previous);
  const side = (reading: Reading, own: Set<string>, other: Set<string>) => ({
    title: reading.title,
    takeaway: takeaway(reading),
    action: action(reading),
    version: reading.version,
    evidence: [...own].filter((line) => !other.has(line)),
  });
  return {
    current: side(current, now, then),
    previous: side(previous, then, now),
    shared: [...now].filter((line) => then.has(line)),
    versionChanged: current.version !== previous.version,
  };
}

export type LearningTopic = 'bazi' | 'ziwei' | 'tarot' | 'iching' | 'astrology';

type Exercise = {
  topic: LearningTopic;
  question: string;
  choices: [string, string, string];
  answer: string;
  explanation: string;
};

const exercises: Exercise[] = [
  {
    topic: 'bazi',
    question: '用十神描述月干时，哪个字是参照点？',
    choices: ['年支', '日干', '月干'],
    answer: '日干',
    explanation: '日干也叫日主。先看月干与日主的五行关系，再分阴阳是否相同，才能给这对关系命名。',
  },
  {
    topic: 'ziwei',
    question: '想观察合作中的分工，可以先翻到哪个宫位？',
    choices: ['田宅宫', '福德宫', '交友宫'],
    answer: '交友宫',
    explanation: '本站用交友宫讨论合作网络与往来界限。可以由此列出分工问题，再找伙伴核对。',
  },
  {
    topic: 'tarot',
    question: '读“三牌行动”时，第三张牌对应什么位置？',
    choices: ['行动', '未来', '思考'],
    answer: '行动',
    explanation: '本站采用观察、思考、行动的顺序。第三张牌帮助你选一个小行动，无法确定未来会发生什么。',
  },
  {
    topic: 'iching',
    question: '读乾卦的“潛龍勿用”时，要在卦图的哪里找初九？',
    choices: ['最上方', '最下方', '从上往下第二爻'],
    answer: '最下方',
    explanation: '六爻自下而上排列。乾卦最下面一爻是初九，最上面一爻是上九，可以对照两处的龙象。',
  },
  {
    topic: 'astrology',
    question: '在“水星在双子座”这个例子里，哪部分是本站的现代解读？',
    choices: ['水星黄经', '星座内度数', '思考与沟通'],
    answer: '思考与沟通',
    explanation: '黄经和星座内度数能按指定黄道计算。“思考与沟通”是本站读水星时采用的象征主题。',
  },
  {
    topic: 'bazi',
    question: '某天干与日主同五行、同阴阳，十神中怎样称呼？',
    choices: ['比肩', '劫财', '正印'],
    answer: '比肩',
    explanation: '同五行时，再看阴阳。阴阳相同称比肩，阴阳相异称劫财。两个词都在描述关系。',
  },
  {
    topic: 'ziwei',
    question: '读“紫微在命宫”这句话时，哪一个词指出观察的生活领域？',
    choices: ['紫微', '命宫', '化禄'],
    answer: '命宫',
    explanation: '宫位提示观察哪个领域，星曜提供阅读角度。这里可以从统筹与责任切入，观察自己的处事方式。',
  },
  {
    topic: 'tarot',
    question: '按本站约定，面对一张逆位牌，可以先问什么？',
    choices: ['谁注定会离开？', '坏事哪天发生？', '这个主题在哪里受阻？'],
    answer: '这个主题在哪里受阻？',
    explanation: '本站把逆位用作重新审视主题的提示。牌面无法替别人作答，可以把疑问改成一次具体沟通。',
  },
  {
    topic: 'iching',
    question: '想先看一整卦写的是什么，应从哪段经文读起？',
    choices: ['第五爻爻辞', '卦辞', '初爻爻辞'],
    answer: '卦辞',
    explanation: '卦辞说明一卦的整体处境，爻辞对应各爻所在的位置。先看整体，再比较不同位置写了什么。',
  },
  {
    topic: 'astrology',
    question: '读星盘之前，换用恒星黄道时还要核对什么？',
    choices: ['岁差基准', '抽牌顺序', '换日流派'],
    answer: '岁差基准',
    explanation: '恒星黄道需要指定岁差基准。比较两张盘的落座前，先确认它们采用的黄道和计算口径。',
  },
];

/** The caller supplies a civil day in the app’s daily zone. UTC here only counts calendar days. */
export function dailyExercise(date: string): Exercise {
  const day = Date.parse(`${date}T00:00:00Z`);
  if (!Number.isFinite(day) || new Date(day).toISOString().slice(0, 10) !== date)
    throw new Error('日期无效。');
  const index = (day / 86_400_000) % exercises.length;
  return exercises[(index + exercises.length) % exercises.length];
}
