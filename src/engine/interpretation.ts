import { ZHOUYI } from '../data/zhouyi';
import {
  HEXAGRAM_NOTES,
  TEN_GOD_GUIDANCE,
  SIGN_STYLES,
  PLANET_THEMES,
  PALACE_THEMES,
  MUTAGEN_THEMES,
  MAJOR_STAR_GUIDANCE,
} from '../data/interpretation-content';
import { TAROT_DECK, RUNES, NUMBER_PROMPTS, SEFIROT, MINERALS, HOUSE_THEMES } from './western';
import { readHexagram } from './divination';
import { getTarotSpread } from './tarot-spreads';
import {
  BAZI_CONCLUSIONS,
  HEXAGRAM_CONCLUSIONS,
  TAROT_CONCLUSIONS,
  type ReadingConclusion,
} from '../data/interpretation-conclusions';

export const READING_VERSION = 'arcanaverse-reading-2026-12-12-tarot-spreads-v3';
export type { ReadingConclusion } from '../data/interpretation-conclusions';
export type ReadingSource = { id: string; title: string; url: string; scope: string };
export const READING_FOCUSES = [
  { id: 'work', label: '工作与学习' },
  { id: 'relationships', label: '关系与沟通' },
  { id: 'money', label: '收支与资源' },
  { id: 'study', label: '学习与成长' },
] as const;
export type ReadingFocus = (typeof READING_FOCUSES)[number]['id'];
export type ReadingItem = {
  id: string;
  title: string;
  explanation: string;
  evidence: string[];
  sourceIds: string[];
};
export type ReadingContext = {
  question?: string;
  focus?: ReadingFocus;
};
export type Reading = {
  version: string;
  toolId: string;
  title: string;
  summary: string;
  conclusion?: ReadingConclusion;
  items: ReadingItem[];
  nextSteps: string[];
  boundary: string;
  sources: ReadingSource[];
};
type Data = Record<string, unknown>;
const obj = (v: unknown): Data =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Data) : {};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const own = <T>(map: Record<string, T>, key: string): T | undefined =>
  Object.hasOwn(map, key) ? map[key] : undefined;
const EDITORIAL: ReadingSource = {
  id: 'editorial',
  title: 'ArcanaVerse · 现代阅读与行动提示',
  url: '#/sources',
  scope: '现代转述、提问和行动建议由项目独立编写，不是古籍原文或经过验证的个人预测。',
};
const SOURCES: Record<string, ReadingSource> = {
  sanming: {
    id: 'sanming',
    title: '《三命通会》',
    url: 'https://zh.wikisource.org/wiki/三命通會',
    scope: '子平术语与干支关系的文献入口；本站实际十神映射由固定历法库计算。',
  },
  lunar: {
    id: 'lunar',
    title: 'lunar-typescript 1.8.7',
    url: 'https://6tail.cn/calendar/lunar.bazi.html',
    scope: '四柱、十神及历法字段的实现规则。',
  },
  hko: {
    id: 'hko',
    title: '香港天文台 · 公农历与节气',
    url: 'https://www.hko.gov.hk/tc/gts/time/conversion.htm',
    scope: '历法转换及节气背景，不支持个人运势推断。',
  },
  palace: {
    id: 'palace',
    title: 'iztro 作者文档 · 十二宫',
    url: 'https://docs.iztro.com/learn/palace',
    scope: '项目采用的现代宫位解释；不代表所有流派的统一解释。',
  },
  mutagen: {
    id: 'mutagen',
    title: 'iztro 作者文档 · 四化',
    url: 'https://docs.iztro.com/learn/mutagen',
    scope: '禄权科忌术语的现代规则说明；具体安星依据本盘所选表。',
  },
  majorstar: {
    id: 'majorstar',
    title: 'iztro 作者文档 · 十四主星',
    url: 'https://docs.iztro.com/learn/major-star',
    scope: '主星象征术语背景；本站主题转述与行动为原创，不是作者原文或个人性格定论。',
  },
  ptol: {
    id: 'ptol',
    title: 'Ptolemy · Tetrabiblos, Book I',
    url: 'https://www.gutenberg.org/cache/epub/70850/pg70850-images.html',
    scope: '星座相位的传统几何与质性；现代心理主题及外行星词义为本站编辑，不归给此书。',
  },
  astro: {
    id: 'astro',
    title: 'Astronomy Engine · 天体位置算法',
    url: 'https://github.com/cosinekitty/astronomy',
    scope: '天体位置与角度计算；天文精度不验证占星意义。',
  },
  waite: {
    id: 'waite',
    title: 'A. E. Waite · The Pictorial Key to the Tarot, Part III',
    url: 'https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot/Part_3',
    scope: 'RWS 牌组与历史解读背景；本站中文关键词、逆位读法及行动提示为现代原创，不冒充原书翻译。',
  },
  liuyao: {
    id: 'liuyao',
    title: '《增删卜易》八卦各宫全图',
    url: 'https://zh.wikisource.org/wiki/增刪卜易/3/八卦各宮全圖',
    scope: '卦宫与世应等结构；本次不替用户选择用神或断应期。',
  },
  meihua: {
    id: 'meihua',
    title: '《梅花易数》卷一',
    url: 'https://zh.wikisource.org/wiki/梅花易數/卷一',
    scope: '体用与互变卦的传统结构；行动建议为现代编辑。',
  },
  qimen: {
    id: 'qimen',
    title: '《遁甲演义》值符值使原例',
    url: 'https://www.shidianguji.com/zh/book/SK1616/chapter/1l9lopi0x6hpf',
    scope: '核对转盘的值符值使位置；不据此生成个人吉凶断事。',
  },
  fengshui: {
    id: 'fengshui',
    title: '《沈氏玄空学》卷一',
    url: 'https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533',
    scope: '运山向三盘与坐向规则；不支持现场或建筑安全判断。',
  },
  time: {
    id: 'time',
    title: 'NOAA · 太阳时与均时差',
    url: 'https://gml.noaa.gov/grad/solcalc/calcdetails.html',
    scope: '太阳时修正的物理定义。',
  },
  numbers: {
    id: 'numbers',
    title: 'Numerology.com · Expression Number',
    url: 'https://www.numerology.com/articles/your-numerology-chart/expression-number/',
    scope: '现代姓名字母全名合计法；本站数字主题和行动提示为编辑内容。',
  },
  numberhistory: {
    id: 'numberhistory',
    title: 'Sepharial · Cosmic Symbolism (1912)',
    url: 'https://www.gutenberg.org/ebooks/70749',
    scope:
      '近代数字象征的思想史背景，不作为本站逐位生日归数算法或心理主题的原文依据；算法在计算步骤中单独声明。',
  },
  runes: {
    id: 'runes',
    title: '维京船博物馆 · 符文文字',
    url: 'https://www.vikingeskibsmuseet.dk/en/professions/education/viking-age-people/runes',
    scope: '符文字母与碑铭背景，不支持现代关键词为古代统一占卜法。',
  },
  kabbalah: {
    id: 'kabbalah',
    title: 'Sefaria · Sefer Yetzirah',
    url: 'https://www.sefaria.org/Sefer_Yetzirah',
    scope: '宗教概念阅读背景；本站提示不代表教义或仪轨。',
  },
  naming: {
    id: 'naming',
    title: '熊崎式姓名学原著影像',
    url: 'https://dl.ndl.go.jp/pid/1107089/1/70',
    scope: '五格虚数等公式核对；不生成姓名人格或命运评分。',
  },
};
function item(
  id: string,
  title: string,
  explanation: string,
  evidence: string[],
  ...sourceIds: string[]
): ReadingItem {
  return { id, title, explanation, evidence, sourceIds };
}
function finish(
  toolId: string,
  title: string,
  summary: string,
  items: ReadingItem[],
  nextSteps: string[],
  sourceIds: string[],
  boundary = '这是所选规则下的阅读提示，不预知个人事件。请结合真实处境核对；下一步为项目编辑的现代建议。',
  extraSources: ReadingSource[] = [],
): Reading {
  const ids = [...new Set([...sourceIds, ...items.flatMap((x) => x.sourceIds)])];
  return {
    version: READING_VERSION,
    toolId,
    title,
    summary,
    items: items.slice(0, toolId === 'tarot' ? 6 : 4),
    nextSteps: [...new Set(nextSteps)].slice(0, 3),
    boundary,
    sources: [...ids.flatMap((id) => (SOURCES[id] ? [SOURCES[id]] : [])), ...extraSources, EDITORIAL],
  };
}
export function tenGodGuidance(god: string) {
  return own(TEN_GOD_GUIDANCE, god);
}
export function explainTenGod(god: string) {
  return tenGodGuidance(god);
}

function hexReading(toolId: string, d: Data): Reading | null {
  const original = obj(d.original),
    number = original.number,
    cast = arr(d.cast);
  if (
    !finite(number) ||
    !Number.isInteger(number) ||
    number < 1 ||
    number > 64 ||
    cast.length !== 6 ||
    !cast.every((v) => [6, 7, 8, 9].includes(v as number))
  )
    return null;
  const actual = readHexagram(cast.map((v) => (v as number) % 2));
  if (actual.number !== number) return null;
  const text = ZHOUYI[number - 1],
    note = HEXAGRAM_NOTES[number - 1],
    moving = cast.flatMap((v, i) => (v === 6 || v === 9 ? [i + 1] : []));
  const sourceId = `zhouyi-${number}`;
  const items = [
    item('main', note[0], note[1], [`本卦：第${number}卦《${text.name}》`, text.judgment], sourceId),
  ];
  if (moving.length)
    items.unshift(
      item(
        'moving',
        moving.length === 1 ? `先读第${moving[0]}爻的变化` : `有${moving.length}个动爻，逐条看变化`,
        moving.length === 1
          ? '这次只有一爻变化，可先把该爻写出的处境与你的问题对照。爻位是阅读位置，不是事件发生的日期。'
          : '本次保留全部动爻原文，不替你在不同多动爻流派之间选唯一断语。先辨认各爻说的是哪种处境，再比较共同点与差异。',
        moving.map((n) => `第${n}爻：${text.lines[n - 1]}`),
        sourceId,
      ),
    );
  else
    items.push(
      item(
        'still',
        '六爻皆静，先理解本卦',
        '本卦与之卦相同，当前没有由老阴、老阳触发的变化。可以先围绕卦辞的主要主题整理问题，不需要额外寻找一条动爻。',
        ['动爻数：0'],
        sourceId,
      ),
    );
  const changed = readHexagram(cast.map((v) => (v === 6 ? 1 : v === 9 ? 0 : (v as number) % 2)));
  if (moving.length) {
    const n = HEXAGRAM_NOTES[changed.number - 1];
    items.push(
      item(
        'changed',
        `变化后的另一种视角：${changed.name}`,
        `动爻变换得到《${changed.name}》。${n[1]}这里是变化后的阅读参照，不是已确定的未来。`,
        [`本卦${actual.name} → 之卦${changed.name}`, ZHOUYI[changed.number - 1].judgment],
        `zhouyi-${changed.number}`,
      ),
    );
  }
  if (toolId === 'meihua' && str(d.relationship))
    items.push(
      item(
        'body-use',
        '体用：把自身立场与应对对象分开',
        '体为本次所取参照，用为相对作用的一方；生克名称先说明关系，不直接等同事情成败。',
        [
          `体：${str(obj(d.body).name)}（${str(obj(d.body).element)}）`,
          `用：${str(obj(d.use).name)}（${str(obj(d.use).element)}）`,
          `关系：${str(d.relationship)}`,
        ],
        'meihua',
      ),
    );
  if (toolId === 'liuyao')
    items.push(
      item(
        'world-response',
        '世应：先辨认观察位置',
        '世爻与应爻是本卦结构中两个位置，六亲则相对卦宫五行命名。应如何对应现实人物与所问之事，仍需有明确占问和选用神规则。',
        [
          `卦宫：${str(obj(d.palace).name)}`,
          `世爻：${obj(d.palace).worldLine}`,
          `应爻：${obj(d.palace).responseLine}`,
        ],
        'liuyao',
      ),
    );
  const extra = [...new Set([number, changed.number])].map((n) => ({
    id: `zhouyi-${n}`,
    title: `《周易》${ZHOUYI[n - 1].name} · 修订${ZHOUYI[n - 1].revision}`,
    url: ZHOUYI[n - 1].source,
    scope: '引文为项目保存的古典原文；通俗说明与行动建议为现代原创转述。',
  }));
  return finish(
    toolId,
    `《${text.name}》：${note[0]}`,
    `这次得到${actual.fullName}，${moving.length ? `${moving.length}爻变化，先读动爻，再参照本卦与之卦。` : '六爻皆静，先从卦辞理解整体处境。'}`,
    items,
    [note[2], '写下哪一句与你的实际处境有关，并补一条现实证据；不贴合的部分可以舍弃。'],
    toolId === 'iching' ? [] : [toolId === 'meihua' ? 'meihua' : 'liuyao'],
    '卦象提供传统文本的阅读线索；不将吉凶字样换算为成功概率，也不自动套用未声明的多动爻断法。',
    extra,
  );
}

function baziReading(toolId: string, d: Data): Reading | null {
  const pillars = arr(d.pillars).map(obj),
    counts = obj(d.elementCounts);
  if (
    pillars.length !== 4 ||
    !str(d.dayMaster) ||
    pillars.some((p) => !str(p.ganzhi) || !str(p.stem) || !str(p.branch)) ||
    !['木', '火', '土', '金', '水'].every((k) => finite(counts[k]) && (counts[k] as number) >= 0)
  )
    return null;
  const ranked = Object.entries(counts)
    .filter(([k]) => ['木', '火', '土', '金', '水'].includes(k))
    .sort((a, b) => (b[1] as number) - (a[1] as number));
  const max = ranked[0][1],
    leaders = ranked.filter((x) => x[1] === max).map((x) => x[0]),
    absent = ranked.filter((x) => x[1] === 0).map((x) => x[0]);
  const month = pillars[1],
    guide = tenGodGuidance(str(month.stemGod));
  const items = [
    item(
      'day-master',
      `以${str(d.dayMaster)}为日主：所有十神都相对它命名`,
      '日主是出生日的天干，是这一套关系表的参照点。十神首先描述干之间的生克与阴阳关系，名称不能直接当作职业、人格或人生事件。',
      [`日柱：${str(pillars[2].ganzhi)}`, `日主：${str(d.dayMaster)}`],
      'lunar',
      'sanming',
    ),
    item(
      'elements',
      `${leaders.join('、')}在表面八字计数中较多`,
      `这里按四个天干与四个地支的本气计数。${absent.length ? `${absent.join('、')}计数为0，但藏干可能仍有，不能直接推出“缺什么就补什么”。` : '五行均有出现；数量齐全也不等于达到唯一理想平衡。'}数量不是旺衰、用神或个人能力评分。`,
      ranked.map(([k, v]) => `${k}：${v}`),
      'lunar',
    ),
  ];
  if (guide)
    items.push(
      item(
        'ten-god',
        `月干${str(month.stemGod)}：${guide.theme}`,
        guide.meaning,
        [`月柱：${str(month.ganzhi)}`, `月干十神：${str(month.stemGod)}`],
        'lunar',
        'sanming',
      ),
    );
  const analysis = obj(d.analysis);
  if (str(analysis.model))
    items.push(
      item(
        'model',
        `可选教学模型：${str(analysis.strength)}`,
        `此项采用${str(analysis.model)}权重，结论是条件化的教学模型。格局候选为“${str(analysis.patternCandidate)}”；可先看模型列出的证据和限制，再与其他流派比较。`,
        arr(analysis.evidence)
          .filter((x) => typeof x === 'string')
          .slice(0, 3) as string[],
        'lunar',
      ),
    );
  return finish(
    toolId,
    guide ? `先看${str(d.dayMaster)}日主与“${guide.theme}”主题` : `从${str(d.dayMaster)}日主读懂四柱`,
    '先看参照点，再看关系与结构。下面只解释这张盘里实际出现的字段，不从单项数量断定命运。',
    items,
    [
      guide?.action || '选一个盘中术语，用自己的经历举一个例子，也记下一个不符合的反例。',
      '若用于现实选择，把出生资料、换日与起运口径核对后，再将想法与实际条件比较。',
    ],
    ['lunar', 'sanming'],
  );
}
function ziweiReading(toolId: string, d: Data): Reading | null {
  const palaces = arr(d.palaces).map(obj);
  if (palaces.length !== 12) return null;
  const life = palaces.find((p) => str(p.name) === '命宫' || str(p.name) === '命');
  if (!life || !str(life.branch) || !Array.isArray(life.majorStars)) return null;
  const stars = arr(life.majorStars)
      .map(obj)
      .map((s) => str(s.name)),
    guides = stars.flatMap((name) => {
      const guide = own(MAJOR_STAR_GUIDANCE, name);
      return guide ? [{ name, ...guide }] : [];
    });
  const items = [
    item(
      'life-palace',
      '先从命宫理解全盘的参照',
      `十二宫把生活议题分开。命宫用于观察自我定位和处事方式；${stars.length ? `${stars.join('、')}是本盘落在这里的主星名称。` : '本盘命宫无主星，阅读时需结合其他宫位，不能当作“没有主见”。'}下面的主题供你用真实经历核对，不直接给个人定性。`,
      [`命宫地支：${str(life.branch)}`, `主星：${stars.join('、') || '无主星'}`],
      'palace',
    ),
  ];
  if (guides.length)
    items.push(
      item(
        'major-stars',
        guides.map((g) => `${g.name}：${g.theme}`).join('；'),
        guides.map((g) => `${g.name}：${g.meaning}`).join(' '),
        guides.map((g) => `命宫实际主星：${g.name}`),
        'majorstar',
        'editorial',
      ),
    );
  const transforms = arr(d.mutagens)
    .map(obj)
    .flatMap((m) => {
      const key = str(m.transformation).replace('化', ''),
        theme = own(MUTAGEN_THEMES, key),
        palace = str(m.palace);
      return theme && str(m.star) && palace
        ? [{ m, key, theme, palace, domain: own(PALACE_THEMES, palace) || palace }]
        : [];
    });
  if (transforms.length)
    items.push(
      item(
        'mutagens',
        '生年四化：哪些议题值得分别观察',
        transforms
          .map((t) => `${str(t.m.star)}化${t.key}在${t.palace}：从${t.domain}中的${t.theme}切入。`)
          .join(' ') + '四化不是四项事件预告；化忌也不等于必有灾祸，可先定位尚待梳理的问题。',
        transforms.map((t) => `${str(t.m.star)}化${t.key} → ${t.palace}`),
        'mutagen',
        'palace',
      ),
    );
  if (items.length === 1)
    items.push(
      item(
        'reading-order',
        '空宫也有可核对的生活议题',
        '这里不自动借对宫主星或补造星义。可以先从实际关注的宫位记录现况，再选择明确流派的三方四正或借星方法继续学习。',
        [`命宫：${str(life.branch)}`, `已识别命宫主星：${guides.length}`],
        'palace',
      ),
    );
  return finish(
    toolId,
    '从命宫和生年四化找到阅读顺序',
    `本盘${str(d.fiveElementsClass)}，先辨认命宫，再看禄权科忌分别落在哪些生活议题。`,
    items,
    [
      guides[0]?.action || '挑一个最关心的宫位，写下该领域一项已知事实和一个需要核实的问题。',
      '比较运限前先确认目标日期；本命、流年和宫干飞化是不同层次，不把同名四化混作同一件事。',
    ],
    ['palace', 'mutagen'],
    '十二宫及四化采用本盘已选的 iztro 规则和四化表；不同流派会有差异。主星主题与行动是本站现代转述，不用于诊断疾病或保证关系与财富。',
  );
}
function astrologyReading(toolId: string, d: Data): Reading | null {
  const display = obj(d.display),
    positions = arr(display.positions).map(obj);
  if (
    positions.length < 2 ||
    !positions.every((p) => finite(p.longitude) && str(p.name) && own(SIGN_STYLES, str(p.sign)))
  )
    return null;
  const mode = str(d.mode),
    positionOwner = mode === 'transit' ? '本命' : mode === 'synastry' ? '甲方' : '';
  const focus = positions.filter((p) => ['Sun', 'Moon', 'Mercury'].includes(str(p.id))).slice(0, 2);
  const items = focus.map((p) =>
    item(
      `planet-${str(p.id)}`,
      `${positionOwner}${str(p.name)}在${str(p.sign)}`,
      `${own(PLANET_THEMES, str(p.name)) || '这个天体的传统主题'}，可借“${own(SIGN_STYLES, str(p.sign))}”的现代象征语言来观察。它是一个反思角度，不证明你一定有这种性格。`,
      [
        `${str(p.name)}黄经：${(p.longitude as number).toFixed(2)}°`,
        `${str(p.sign)}内度数：${finite(p.degree) ? (p.degree as number).toFixed(2) : '—'}°`,
      ],
      'astro',
      'editorial',
    ),
  );
  const aspect = arr(d.aspects)
    .map(obj)
    .filter((a) => finite(a.orb) && str(a.name))
    .sort((a, b) => (a.orb as number) - (b.orb as number))[0];
  if (aspect) {
    const relation: Record<string, string> = {
      合相: '两个主题靠在一起，需要同时考虑',
      六合: '两个主题可以尝试建立配合',
      刑相: '两个主题的需要可能有张力，适合拆开协商',
      拱相: '两个主题容易被一并联想，可检查是否忽略了主动投入',
      对冲: '两个主题形成两端，适合寻找可协商的平衡',
    };
    items.push(
      item(
        'aspect',
        `${mode === 'transit' ? '行运' : mode === 'synastry' ? '甲方' : ''}${str(aspect.from)}与${mode === 'transit' ? '本命' : mode === 'synastry' ? '乙方' : ''}${str(aspect.to)}：${str(aspect.name)}`,
        `在传统相位语言中，${own(relation, str(aspect.name)) || '这里表示一种角度关系'}。本面板按容许度最小者先展示，是阅读排序，不能据此认定它对人生影响最大。`,
        [
          `相位：${str(aspect.name)} ${aspect.angle}°`,
          `偏离精确相位：${(aspect.orb as number).toFixed(2)}°`,
          ...(mode === 'transit'
            ? [`from：行运${str(aspect.from)}；to：本命${str(aspect.to)}`]
            : mode === 'synastry'
              ? [`from：甲方${str(aspect.from)}；to：乙方${str(aspect.to)}`]
              : []),
        ],
        'ptol',
        'astro',
        'editorial',
      ),
    );
  }
  const retro = positions.filter((p) => p.retrograde === true).map((p) => str(p.name));
  if (retro.length)
    items.push(
      item(
        'retrograde',
        `${retro.join('、')}显示视逆行`,
        '视逆行是从地球看黄经暂时反向，不是天体真的倒退。可以把“复核、重读”作为自选提醒，但不能由此推出事情必然受阻。',
        [`视逆行：${retro.join('、')}`],
        'astro',
        'editorial',
      ),
    );
  const desc =
    mode === 'transit'
      ? '本次相位比较输入的行运时刻与本命时刻，不是仅凭太阳星座的公共日运。'
      : mode === 'synastry'
        ? '本次比较两张盘的角度关系，用来提出相处议题，不给关系成败评分。'
        : mode === 'composite'
          ? '这是两人对应天体短弧中点组成的数学盘，不是某一真实时刻的天空。'
          : mode === 'vedic'
            ? '本盘使用已声明岁差的恒星黄道，不能将热带黄道的星座位置直接套入。'
            : '天体位置已算出，接下来把角度与象征词义分开阅读。';
  return finish(
    toolId,
    '把星盘翻译成可观察的生活议题',
    desc,
    items,
    [
      '从上面的一个主题选择一件真实小事，写出支持和不支持这段描述的证据。',
      '若牵涉他人，直接沟通一次具体需求，不用星盘代替对方的表达。',
    ],
    ['astro', 'ptol'],
    '天文坐标是计算结果，星座、行星心理主题和行动建议是文化解释与现代编辑，不表示预测效验。相位、宫位与岁差口径以本次结果为准。',
  );
}
function tarotReading(toolId: string, d: Data): Reading | null {
  const raw = arr(d.cards);
  const spread = getTarotSpread(d.spreadId, raw.length);
  if (
    !spread ||
    (d.drawMode !== undefined && !['random', 'manual'].includes(str(d.drawMode))) ||
    (d.allowReversed !== undefined && typeof d.allowReversed !== 'boolean')
  )
    return null;
  const cards = raw.map(obj).map((c) => ({ raw: c, card: TAROT_DECK.find((t) => t.id === c.id) }));
  if (
    cards.some((x) => !x.card || (x.raw.reversed !== undefined && typeof x.raw.reversed !== 'boolean')) ||
    new Set(cards.map((entry) => entry.card?.id)).size !== cards.length ||
    (d.allowReversed === false && cards.some((entry) => entry.raw.reversed === true))
  )
    return null;
  const options = obj(d.options);
  if (
    spread.id === 'two-path' &&
    ![options.a, options.b].every(
      (value) => typeof value === 'string' && value.trim().length > 0 && value.length <= 80,
    )
  )
    return null;
  if (spread.id !== 'two-path' && d.options !== undefined) return null;
  const items = cards.map(({ raw, card }, i) => {
    const c = card!;
    const reversed = raw.reversed === true;
    const position = spread.positions[i];
    const label = d.spreadId === undefined && cards.length === 1 ? '此刻主题' : position.label;
    const optionEvidence =
      spread.id === 'two-path' && i < 4
        ? [`方案${i < 2 ? 'A' : 'B'}：${str(i < 2 ? options.a : options.b)}`]
        : [];
    return item(
      `card-${i}`,
      `${label}：${c.name}${reversed ? '（逆位）' : '（正位）'}`,
      `以“${c.keyword}”为阅读入口。${c.prompt}${d.spreadId === undefined ? '' : position.prompt}${reversed ? '本站逆位读法是把主题转向内在、受阻或需要重新审视的部分；不简单翻译为坏结果。' : '先找实际处境中与这个主题有关的一件事，不必强行让所有描述都符合。'}`,
      [
        `牌面：${c.english}`,
        `位置：${d.spreadId === undefined && cards.length === 1 ? '单牌' : position.label}`,
        `朝向：${reversed ? '逆位' : '正位'}`,
        ...optionEvidence,
      ],
      'waite',
      'editorial',
    );
  });
  const keywords = cards.map((x) => x.card!.keyword);
  if (cards.length === 1)
    items.push(
      item(
        'question',
        '把这张牌变成一个可回答的问题',
        cards[0].card!.prompt,
        [`由${cards[0].card!.name}的“${keywords[0]}”主题生成`],
        'editorial',
      ),
    );
  return finish(
    toolId,
    `${keywords.join(' → ')}：把牌面连成一个问题`,
    d.spreadId !== undefined && spread.id !== 'action'
      ? `本次采用「${spread.label}」，依次以${spread.positions.map((position, index) => `“${position.label}”结合“${keywords[index]}”`).join('、')}组织阅读。${spread.id === 'two-path' ? '分别核实两个方案的现实条件，不比较胜负或预测成功。' : spread.description}`
      : cards.length === 1
        ? `这次是${cards[0].card!.name}，可以围绕“${keywords[0]}”观察当下。`
        : `依次从“${keywords[0]}”看现状，用“${keywords[1]}”重新思考，再由“${keywords[2]}”选一个小行动；三牌不自动代表过去、现在、未来。`,
    items,
    [
      cards.at(-1)!.card!.prompt,
      '把回答缩小成今天可完成的一步，稍后记录实际发生了什么；不因不喜欢结果而反复抽到满意为止。',
    ],
    ['waite'],
    (d.drawMode === 'manual' ? '本次由你录入牌面与正逆位；系统未执行随机抽取。' : '本次为随机抽取。') +
      '牌位及中文提示是本站现代原创练习。' +
      (spread.id === 'action'
        ? '本站三牌约定：结论与宜项取行动位，忌项取思考位。'
        : `本站牌阵约定：结论与宜项取${spread.positions[spread.conclusionIndex].label}位，忌项取${spread.avoidIndices.map((index) => spread.positions[index].label).join('、')}位。`) +
      (spread.id === 'relationship' ? '牌面不代表对方真实想法，需要向当事人直接核实。' : '') +
      (spread.id === 'two-path' ? '双方案不比较胜负，不给选择评分；各牌位用于列出应核实的资源与代价。' : '') +
      '未使用 Waite 的全部历史断语，逆位也不是经验证的负面事件预告。',
  );
}

function explainBaseResult(toolId: string, data: unknown): Reading | null {
  const d = obj(data);
  if (!Object.keys(d).length) return null;
  if (['iching', 'liuyao', 'meihua'].includes(toolId)) return hexReading(toolId, d);
  if (toolId === 'bazi') return baziReading(toolId, d);
  if (toolId === 'ziwei') return ziweiReading(toolId, d);
  if (['astrology', 'natal', 'transit', 'synastry', 'composite', 'vedic'].includes(toolId))
    return astrologyReading(toolId, d);
  if (toolId === 'tarot') return tarotReading(toolId, d);
  if (toolId === 'calendar') {
    const current = obj(d.currentTerm),
      next = obj(d.nextTerm),
      lunar = obj(d.lunar);
    if (!str(d.solarDateTime) || !str(lunar.text) || !str(current.name) || !str(next.name)) return null;
    return finish(
      toolId,
      `${str(lunar.text)}：把日历和节气一起看`,
      '农历日期说明月序和日序，节气按太阳位置划分；两者是不同刻度。',
      [
        item(
          'calendar',
          '同一天，两种历法标签',
          '公历与农历是在给同一天定位，不代表两种不同的个人运势。闰月是历法协调的一部分。',
          [`公历：${str(d.solarDateTime)}`, `农历：${str(lunar.text)}`, `日干支：${str(d.dayGanzhi)}`],
          'hko',
        ),
        item(
          'term',
          `当前在${str(current.name)}与${str(next.name)}之间`,
          '节气描述季节在太阳周年运动中的位置。可作为安排季节性活动的时间参照，具体天气仍需查当地预报。',
          [
            `上一节气：${str(current.name)} ${str(current.dateTime)}`,
            `下一节气：${str(next.name)} ${str(next.dateTime)}`,
          ],
          'hko',
        ),
      ],
      ['核对要办的事使用公历还是农历；需要精确到交节时刻时，使用结果显示的时区。'],
      ['hko'],
    );
  }
  if (toolId === 'time') {
    if (!str(d.utcIso) || !str(d.apparentSolarDateTime) || !finite(d.totalSolarCorrectionMinutes))
      return null;
    return finish(
      toolId,
      '先确定真实时刻，再选择钟表刻度',
      `本次太阳时相对当地民用钟点修正${(d.totalSolarCorrectionMinutes as number).toFixed(2)}分钟；换一种刻度不会创造新的真实时刻。`,
      [
        item(
          'instant',
          'UTC用于固定真实瞬间',
          '跨时区记录先用UTC对齐，历史夏令时与重复钟点的选择会影响结果。',
          [`UTC：${str(d.utcIso)}`, `时区：${str(d.timeZone)}`],
          'time',
        ),
        item(
          'solar',
          '真太阳时用于比较太阳钟表读数',
          '经度与均时差共同修正钟点。是否用于排盘是另一个需要明确声明的流派选择。',
          [`真太阳时：${str(d.apparentSolarDateTime)}`, `总修正：${d.totalSolarCorrectionMinutes}分钟`],
          'time',
        ),
      ],
      ['保存原始钟点、时区与换算结果，避免只留下修正后的时间而丢失原始记录。'],
      ['time'],
    );
  }
  if (toolId === 'numerology') {
    if (
      !finite(d.value) ||
      !own(NUMBER_PROMPTS, String(d.value)) ||
      !arr(d.steps).length ||
      !arr(d.steps).every((s) => typeof s === 'string') ||
      !str(d.rule)
    )
      return null;
    const prompt = NUMBER_PROMPTS[d.value as number],
      source = d.kind === 'expression' ? 'numbers' : 'numberhistory';
    return finish(
      toolId,
      `数字${d.value}：${prompt.title}`,
      `按本次${d.kind === 'expression' ? '姓名全名合计' : '生日逐位相加'}规则得到${d.value}。先核对算法，再把主题作为自选练习。`,
      [
        item('number', prompt.title, prompt.prompt, arr(d.steps) as string[], 'editorial'),
        item(
          'number-rule',
          '算法口径决定数字怎么来',
          str(d.rule),
          [`保留11、22、33：${d.keepMasters === true ? '是' : '否'}`, `本次结果：${d.value}`],
          source,
        ),
      ],
      [prompt.prompt, '用一个具体的小动作回答这个问题，过后看实际结果，而不是将数字当作人格评分。'],
      [source],
    );
  }
  if (toolId === 'dice') {
    if (
      !str(d.planet) ||
      !own(SIGN_STYLES, str(d.sign)) ||
      !finite(d.house) ||
      !Number.isInteger(d.house) ||
      d.house < 1 ||
      d.house > 12
    )
      return null;
    const theme = HOUSE_THEMES[(d.house as number) - 1];
    return finish(
      toolId,
      `${theme}：用${str(d.planet)}的主题换个视角`,
      '这三个随机符号组成一个问题，不是计算出的今日天空。',
      [
        item(
          'dice',
          `${str(d.planet)} × ${str(d.sign)} × 第${d.house}宫`,
          `围绕${theme}，把${own(PLANET_THEMES, str(d.planet)) || '当前动力'}与“${own(SIGN_STYLES, str(d.sign))}”放在一起思考，看看是否提供了一个此前忽略的问题。`,
          [`行星：${str(d.planet)}`, `星座：${str(d.sign)}`, `宫位：${d.house}（${theme}）`],
          'editorial',
        ),
      ],
      [`在“${theme}”方面写一个你能控制的小行动，并与实际条件核对。`],
      [],
    );
  }
  if (toolId === 'runes') {
    const names = arr(d.runes)
        .map(obj)
        .map((r) => str(r.name)),
      runes = names.map((n) => RUNES.find((r) => r.name === n));
    if (!runes.length || runes.some((r) => !r)) return null;
    return finish(
      toolId,
      `从${runes.map((r) => r!.keyword).join('、')}展开联想`,
      '先认出本次字母，再读本站现代主题，字母历史与个人联想分开。',
      runes.map((r, i) =>
        item(
          `rune-${i}`,
          `${r!.name}：${r!.keyword}`,
          r!.prompt,
          [`字母：${r!.glyph} ${r!.name}`],
          'runes',
          'editorial',
        ),
      ),
      [runes.at(-1)!.prompt, '找一个真实例子，记下符合和不符合之处。'],
      ['runes'],
    );
  }
  if (toolId === 'kabbalah') {
    const concept = obj(d.concept),
      known = SEFIROT.find((s) => s.name === concept.name);
    if (!known) return null;
    return finish(
      toolId,
      `${known.chinese}：从概念走向你的笔记`,
      `本次选择${known.name}（${known.chinese}），以“${known.keyword}”作为现代学习入口。${known.prompt}`,
      [
        item(
          'concept',
          `${known.name} · ${known.keyword}`,
          '这里展示一个术语与本站独立学习提问，不能把现代个人联想当作这一宗教传统的完整教义。',
          [`选中概念：${known.name}（${known.chinese}）`],
          'kabbalah',
          'editorial',
        ),
        item(
          'reflection',
          '把象征主题写成一条自己的思考',
          known.prompt,
          [`现代练习主题：${known.keyword}`],
          'editorial',
        ),
      ],
      [known.prompt, '读一段来源文本，标出你自己的联想与原文主张有哪些区别。'],
      ['kabbalah'],
    );
  }
  if (toolId === 'crystals') {
    const mineral = obj(d.mineral),
      known = MINERALS.find((m) => m.id === mineral.id);
    if (!known) return null;
    return finish(
      toolId,
      `先认识${known.name}的材料事实`,
      '把可观察的矿物特征、文化联想与个人感受分开，会得到更清楚的笔记。',
      [
        item(
          'mineral',
          `${known.name} · ${known.formula}`,
          `分类为${known.family}。名称、化学式与矿物分类属于材料知识，不能据此推出治疗作用或个人运势。`,
          [`矿物：${known.name}`, `化学式：${known.formula}`, `分类：${known.family}`],
          'editorial',
        ),
      ],
      ['观察标本或可靠照片，记下颜色、透明度、形态；将个人感受另起一行。'],
      [],
      '矿物观察与文化象征不支持水晶治疗疾病的主张。',
      [
        {
          id: 'mineral-source',
          title: `${known.name}的矿物资料`,
          url: known.url,
          scope: '支持本矿物的材料事实，不支持治疗或运势判断。',
        },
      ],
    );
  }
  if (toolId === 'name') {
    const values = obj(d.values),
      talents = arr(d.talents).map(obj);
    if (!finite(values.person) || !finite(values.total) || talents.length !== 3) return null;
    return finish(
      toolId,
      '五格是公式结果，先核对笔画与流派',
      `人格${values.person}、总格${values.total}来自本次输入的笔画数；数值不是人格或名字优劣分数。`,
      [
        item(
          'grids',
          '分清五格各自如何组成',
          '人格连接姓的末字与名的首字，总格是全名笔画和。单姓单名的虚数规则会使结果不同，应先确认采用的笔画标准。',
          [
            `人格：${values.person}`,
            `总格：${values.total}`,
            `三才五行：${talents.map((t) => str(t.element)).join('／')}`,
          ],
          'naming',
        ),
      ],
      ['核对每个字采用的笔画版本，比较读音、书写、个人意愿等现实因素，不按一个数字决定姓名。'],
      ['naming'],
    );
  }
  if (toolId === 'date-selection') {
    const rows = arr(d.rows).map(obj);
    if (!rows.length || !str(rows[0].officer) || !str(rows[0].date)) return null;
    const r = rows[0];
    return finish(
      toolId,
      '先确定现实可行日，再参考历书条目',
      `本次有${rows.length}天的历书记录；本次查询起始日期${str(r.date)}为“${str(r.officer)}”日，不代表它在现实条件上最优。`,
      [
        item(
          'officer',
          `${str(r.date)}：${str(r.officer)}日`,
          '建除是传统十二值日名称，宜忌是历书字段。筛选表示符合你选择的条目，不表示事件成功有保证。',
          [`日干支：${str(r.day)}`, `宜：${arr(r.yi).join('、')}`, `忌：${arr(r.ji).join('、')}`],
          'lunar',
        ),
      ],
      ['把场地、人员、手续、天气与费用列为硬条件，再在可行日期里比较传统偏好。'],
      ['lunar'],
    );
  }
  if (toolId === 'fengshui') {
    const chart = obj(d.chart),
      compass = obj(chart.compass),
      sitting = obj(chart.sitting);
    if (!finite(chart.period) || !str(compass.mountain) || arr(chart.cells).length !== 9) return null;
    return finish(
      toolId,
      `坐${str(sitting.mountain)}向${str(compass.mountain)}：先核对测量与运期`,
      '三盘数字来自所选运期、坐向和下卦／替卦规则。先理解图式如何形成，再讨论空间中的实际使用。',
      [
        item(
          'orientation',
          '坐向是整张图的输入依据',
          '靠近二十四山边界时，少量测量差可能改变取山与排布。图中的方向名称不等于已经测量过现场。',
          [
            `朝向：${compass.angle}° ${str(compass.mountain)}`,
            `坐山：${str(sitting.mountain)}`,
            `运数：${chart.period}`,
            `排法：${str(chart.method)}`,
          ],
          'fengshui',
        ),
        item(
          'space',
          '传统星名与现实空间检查分开',
          '运星、山星和向星是不同层。图式不能检查采光、通风、消防、结构或动线，也不能自动判断住宅吉凶。',
          [`三盘宫数：${arr(chart.cells).length}`, `个人命卦：${obj(d.gua).number ?? '未启用'}`],
          'fengshui',
        ),
      ],
      ['先复测朝向并记录真北口径；再实际检查一项采光、通风或动线问题，必要时寻求相关专业意见。'],
      ['fengshui'],
    );
  }
  if (toolId === 'qimen') {
    const star = obj(d.chiefStar),
      door = obj(d.chiefDoor);
    if (!finite(d.ju) || !str(star.name) || !str(door.name) || arr(d.palaces).length !== 9) return null;
    return finish(
      toolId,
      `先看值符${str(star.name)}与值使${str(door.name)}的落宫`,
      '值符和值使给这张时家转盘提供结构阅读起点；它们的位置是排布结果，不是自动断事答案。',
      [
        item(
          'chiefs',
          '读盘顺序：时干支 → 值符值使 → 宫内组合',
          '先确定本次时辰和局，再看值符、值使落在哪一宫。个人事项如何取用神、如何解释宫中组合需要另行声明规则，不能只凭“开门”等字面下结论。',
          [
            `时干支：${str(d.hourGanzhi)}`,
            `${d.dun === 'yang' ? '阳' : '阴'}遁${d.ju}局`,
            `值符：${str(star.name)}落${star.palace}宫`,
            `值使：${str(door.name)}落${door.palace}宫`,
          ],
          'qimen',
        ),
      ],
      ['先写清所问事项、时间与可验证条件；把盘上结构当作学习线索，现实行动仍需具体信息。'],
      ['qimen'],
    );
  }
  if (toolId === 'foundations') {
    const cycle = obj(d.cycle),
      branches = obj(d.branches);
    if (
      !str(d.topic) ||
      !str(d.element) ||
      !str(d.trigram) ||
      !str(cycle.ganzhi) ||
      !str(branches.a) ||
      !str(branches.b)
    )
      return null;
    return finish(
      toolId,
      '把基础符号读成关系，保留参照点',
      `当前主题为${str(d.topic)}。这些对应表用来理解术语与图式，不是对个人的自动判断。`,
      [
        item(
          'foundation',
          '先说清你选择了什么',
          '五行的生克、八卦的方位与干支的序列，分别属于不同层次。比较时使用同一套参照和排列口径，避免把相同的字当作相同的含义。',
          [
            `五行：${str(d.element)}`,
            `八卦：${str(d.trigram)}`,
            `干支：${str(cycle.ganzhi)}`,
            `地支比较：${str(branches.a)}／${str(branches.b)}`,
          ],
          'sanming',
        ),
      ],
      ['选一对关系，用图和一句自己的话解释；再回到来源检查是否混用了不同概念。'],
      ['sanming'],
    );
  }
  return null;
}

const FOCUS_GUIDANCE: Record<ReadingFocus, { label: string; action: string }> = {
  work: {
    label: '工作与学习',
    action: '把这次主题缩成一个30分钟内可完成的小步骤，并写清怎样判断它完成了。',
  },
  relationships: {
    label: '关系与沟通',
    action: '把你在意的需要改写成一条具体请求，再留出空间听对方的实际想法。',
  },
  money: {
    label: '收支与资源',
    action: '先核实相关金额、期限和替代方案，再决定是否需要采取行动。',
  },
  study: {
    label: '学习与成长',
    action: '找一项可靠资料或真实例子，写下一条支持这个联想的证据和一条不符合的反例。',
  },
};

function isReadingFocus(value: unknown): value is ReadingFocus {
  return typeof value === 'string' && Object.hasOwn(FOCUS_GUIDANCE, value);
}

function resultConclusion(toolId: string, d: Data): ReadingConclusion | undefined {
  let result: ReadingConclusion | undefined;
  if (['iching', 'liuyao', 'meihua'].includes(toolId)) {
    result = HEXAGRAM_CONCLUSIONS[(obj(d.original).number as number) - 1];
  } else if (toolId === 'bazi') {
    const monthGod = str(obj(arr(d.pillars)[1]).stemGod);
    result = own(BAZI_CONCLUSIONS, monthGod === '偏官' ? '七杀' : monthGod);
  } else if (toolId === 'tarot') {
    const cards = arr(d.cards).map(obj);
    const spread = getTarotSpread(d.spreadId, cards.length);
    if (!spread) return undefined;
    const advice = cards.map((card) => {
      const known = own(TAROT_CONCLUSIONS, str(card.id));
      return known?.[card.reversed === true ? 'reversed' : 'upright'];
    });
    if (advice.some((entry) => !entry)) return undefined;
    result = {
      verdict: advice[spread.conclusionIndex]!.verdict,
      suitable: advice[spread.conclusionIndex]!.suitable,
      avoid: [...new Set(spread.avoidIndices.flatMap((index) => advice[index]!.avoid))].slice(0, 8),
    };
  }
  // Return independent arrays: changing a displayed/saved reading must not mutate later readings.
  return result
    ? { verdict: result.verdict, suitable: [...result.suitable], avoid: [...result.avoid] }
    : undefined;
}

export function explainResult(toolId: string, data: unknown, context: ReadingContext = {}): Reading | null {
  const d = obj(data);
  const base = explainBaseResult(toolId, data);
  if (!base) return null;
  const conclusion = resultConclusion(toolId, d);
  const reading: Reading = conclusion ? { ...base, conclusion } : base;
  const focus = isReadingFocus(d.focus) ? d.focus : context.focus;
  if (!focus || !['iching', 'liuyao', 'meihua', 'tarot', 'dice'].includes(toolId)) return reading;

  const selected = FOCUS_GUIDANCE[focus];
  return {
    ...reading,
    summary: reading.summary + '你选择以「' + selected.label + '」作为行动角度。',
    items: [
      ...reading.items,
      item(
        'user-focus',
        '按你选择的「' + selected.label + '」聚焦',
        '这个角度由你主动选择，只用来组织下一步提示；系统不会自动解析问题全文，也不会改变原始卦象、牌面或随机结果。',
        ['关注角度：' + selected.label + '（由你选择）'],
        'editorial',
      ),
    ],
    nextSteps: [selected.action, ...reading.nextSteps].slice(0, 3),
  };
}
