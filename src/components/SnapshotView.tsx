const labels: Record<string, string> = {
  dun: '阴阳遁',
  ju: '局数',
  juMode: '定局方式',
  dayBoundary: '干支换日规则',
  hourGanzhi: '时干支',
  xun: '时旬与遁干',
  head: '旬首',
  hiddenStem: '遁藏天干',
  offset: '旬内序差',
  chiefStar: '值符星',
  chiefDoor: '值使门',
  rawPalace: '寄宫前位置',
  earthStem: '地盘干',
  heavenStems: '天盘干与寄干',
  door: '门',
  deity: '神',
  effectiveDayGanzhi: '定元日干支',
  solarTerm: '节气区间',
  at: '交节时刻',
  nextName: '下一节气',
  nextAt: '下次交节',
  juDerivation: '定局推导',
  fuTou: '符头',
  yuan: '三元',
  yuanIndex: '三元索引',
  table: '上中下元局数',
  automaticDun: '日期对应阴阳遁',
  automaticJu: '日期对应局数',
  example: '原典复算说明',
  texts: '原典文本快照',
  source: '原文来源',
  revision: '原文修订号',
  judgment: '卦辞',
  extra: '用九／用六',
  raHours: '赤经（小时）',
  decDegrees: '赤纬（度）',
  angularShiftDegrees: '坐标夹角变化（度）',
  hour: '钟表小时',
  sourceIndex: '源宫序号',
  targetIndex: '目标宫序号',
  mutagenPreset: '四化表选项',
  provenance: '来源与规则快照',
  schemaVersion: '数据格式版本',
  ruleVersion: '规则版本',
  engines: '计算引擎版本',
  sourceUrls: '依据链接',
  sourceCheckedDate: '来源核对日期',
  lunarInput: '原始农历输入',
  calendarType: '历法输入类型',
  destabilizingCandidates: '条件性忌向待审项',
  principleSource: '传统原则与数值约定',
  flyingTransforms: '宫干飞化路径',
  sourcePalace: '飞化源宫',
  sourceStem: '源宫天干',
  targetPalace: '飞入宫',
  targetBranch: '飞入地支',
  isSelf: '是否自化',
  mutagenTable: '十干四化表',
  algorithm: '计算算法',
  inputName: '输入的出生全名',
  normalizedName: '大写姓名',
  letters: '逐字母赋值',
  letter: '字母',
  ignoredSeparators: '不计值的分隔符',
  character: '字符',
  total: '归数前合计',
  inputPolicy: '输入字符规则',
  rulesVersion: '规则版本',
  ziweiDayDivide: '子时换日',
  yearDivide: '年界规则',
  fixLeap: '闰月分半',
  kind: '记录类型',
  input: '计算输入',
  inputs: '输入与规则',
  date: '公历日期',
  time: '钟表时刻',
  gender: '排运性别参数',
  daySect: '日柱换日规则',
  luckSect: '起运折算规则',
  analysisMode: '结构分析模式',
  calendar: '历法信息',
  pillars: '四柱',
  analysis: '传统结构分析',
  elementCounts: '八个表层字五行计数',
  relations: '传统关系',
  dayMaster: '日主',
  luck: '大运',
  forward: '顺排',
  startDate: '起运时间',
  after: '出生后起运间隔',
  years: '年',
  months: '月',
  days: '日',
  hours: '时',
  decades: '大运周期',
  ganzhi: '干支',
  startYear: '起始年',
  endYear: '结束年',
  startAge: '起始年龄',
  endAge: '结束年龄',
  methodNotes: '算法与范围',
  version: '算法版本',
  engineVersion: '引擎版本',
  sources: '来源',
  method: '方法',
  rule: '计算规则',
  notes: '说明',
  name: '名称',
  title: '标题',
  stem: '天干',
  branch: '地支',
  stemGod: '天干十神',
  hiddenStems: '地支藏干',
  element: '五行',
  god: '十神',
  elements: '干支五行',
  nayin: '纳音',
  stage: '十二长生',
  voidBranches: '旬空',
  solarDateTime: '公历时刻',
  weekday: '星期',
  lunar: '农历',
  year: '年',
  month: '月',
  day: '日',
  text: '文本',
  isLeapMonth: '是否闰月',
  lunarYearGanzhi: '农历年干支',
  solarYearGanzhi: '节气年干支',
  monthGanzhi: '月干支',
  dayGanzhi: '日干支',
  timeGanzhi: '时干支',
  zodiac: '生肖',
  julianDayUtc: '儒略日（UTC）',
  currentTerm: '当前节气',
  nextTerm: '下一节气',
  terms: '二十四节气',
  dateTime: '时刻',
  festivals: '节日',
  convention: '计算约定',
  palaces: '宫位列表',
  majorStars: '主星',
  minorStars: '辅星',
  otherStars: '杂曜',
  bodyPalace: '身宫所在',
  originalPalace: '原始宫位／来因宫',
  brightness: '亮度',
  mutagen: '四化',
  type: '类别',
  ageRange: '年龄区间',
  decadalGanzhi: '大限干支',
  smallLimitAges: '小限年龄',
  growthStage: '长生',
  scholarlyStar: '博士十二神',
  yearlyStar: '岁前十二神',
  generalStar: '将前十二神',
  lunarDate: '农历生辰',
  chineseDate: '干支生辰',
  timeLabel: '时辰',
  timeRange: '时辰范围',
  soul: '命主',
  body: '身主',
  soulBranch: '命宫地支',
  bodyBranch: '身宫地支',
  fiveElementsClass: '五行局',
  mutagens: '四化映射',
  star: '星曜',
  transformation: '四化类型',
  palace: '宫位',
  palaceName: '所在宫',
  transits: '运限',
  nominalAge: '虚岁',
  chart: '星盘',
  secondChart: '第二星盘',
  positions: '行星位置',
  aspects: '主要相位',
  utc: 'UTC 时刻',
  frame: '坐标约定',
  houses: '宫位',
  longitude: '黄经／经度',
  latitude: '纬度',
  sign: '黄道宫',
  signIndex: '黄道宫序号',
  degree: '宫内度数',
  retrograde: '逆行',
  speed: '估计日运动',
  from: '起点',
  to: '终点',
  fromId: '起点标识',
  toId: '终点标识',
  angle: '角度',
  separation: '实际角距',
  orb: '与准确相位的偏差',
  maxOrb: '容许度',
  utcOffset: 'UTC 偏移',
  utcOffset2: '第二时刻 UTC 偏移',
  date2: '第二日期',
  time2: '第二钟点',
  mode: '计算模式',
  ayanamsa: '岁差值',
  mansion: '月宿',
  pada: '四分位',
  model: '规则模型',
  season: '月令季节',
  baseWeights: '基础权重',
  weightedElements: '模型加权五行',
  supportRatio: '同类与生助比值',
  strength: '模型分类',
  usefulCandidates: '条件性平衡候选',
  patternCandidate: '月令透干候选',
  evidence: '计算依据',
  limits: '模型限制',
  original: '本卦',
  changed: '之卦',
  mutual: '互卦',
  moving: '动爻位置',
  cast: '六爻数值',
  lines: '爻序',
  upper: '上卦',
  lower: '下卦',
  number: '序号',
  fullName: '全名',
  question: '当时的问题',
  cards: '抽取的牌',
  spreadId: '牌阵标识',
  spread: '本次牌阵与牌位',
  drawMode: '牌面来源',
  allowReversed: '允许逆位',
  options: '本次两个方案',
  description: '说明',
  reversed: '逆位',
  keyword: '关键词',
  keywords: '关键词',
  prompt: '反思提示',
  position: '牌位',
  drawnAt: '抽取时刻',
  steps: '逐步演算',
  value: '结果',
  keepMasters: '保留主数',
  runes: '抽取的符文',
  glyph: '字形',
  theme: '主题',
  house: '宫位编号',
  planet: '天体',
  concept: '学习概念',
  reflection: '阅读笔记',
  mineral: '矿物',
  note: '观察与说明',
  formula: '公式／化学式',
  family: '分类',
  english: '英文名称',
  chinese: '中文名称',
  url: '参考资料',
  hue: '示意色',
  compass: '罗盘方位',
  stars: '星曜',
  gua: '命卦',
  period: '运数',
  sittingMountain: '坐山',
  mountain: '山／山星',
  facing: '向／向星',
  direction: '方位',
  sittingAngle: '坐山角度',
  mountainStart: '山界起点',
  mountainEnd: '山界终点',
  effectiveYear: '采用年份',
  reduced: '归数',
  raw: '寄宫前结果',
  group: '分组',
  values: '计算值',
  formulas: '逐项公式',
  talents: '三才',
  digit: '尾数',
  tool: '工具',
  index: '序号',
  UTC: 'UTC',
  normalization: '时间换算',
  timeZone: 'IANA 时区',
  utcIso: 'UTC 时刻',
  offsetMinutes: 'UTC 偏移（分钟）',
  ambiguous: '是否重复钟点',
  alternatives: '可能的 UTC 时刻',
  utc8DateTime: '东八区标准时',
  meanSolarDateTime: '平太阳时',
  apparentSolarDateTime: '真太阳时',
  equationOfTimeMinutes: '均时差（分钟）',
  longitudeCorrectionMinutes: '经度修正（分钟）',
  totalSolarCorrectionMinutes: '总太阳时修正（分钟）',
  solarLongitude: '太阳视黄经',
  greenwichSiderealHours: '格林尼治视恒星时',
  precession: '岁差与章动坐标变换',
  ascendant: '上升点黄经',
  midheaven: '天顶黄经',
  cusps: '十二宫头',
  planetHouses: '行星落宫',
  system: '宫制',
  yearDays: '每约定年的日数',
  periods: '大运周期',
  balanceYears: '出生时大运余年',
  remainingAtBirth: '出生时剩余年数',
  ruler: '运主',
  start: '开始',
  end: '结束',
  topic: '学习主题',
  trigram: '八卦',
  arrangement: '方位图式',
  cycle: '所选干支',
  annual: '年度术语',
  branches: '地支观察',
  movement: '岁运',
  polarity: '阴阳或太过不及',
  heaven: '司天／天格',
  earth: '在泉／地格',
  stemElement: '天干五行',
  branchElement: '地支五行',
  label: '来源标题',
  a: '地支一',
  b: '地支二',
  id: '标识',
};
const values: Record<string, string> = {
  expression: '姓名命运数字',
  'life-path': '生日生命灵数',
  'pythagorean-full-name-total': '全名字母先合计再归数',
  qimen: '奇门遁甲',
  chaibu: '拆补法',
  manual: '手动指定',
  random: '系统随机抽牌',
  midnight: '子正 00:00 换日',
  'zi-hour': '子初 23:00 换日',
  yang: '阳遁',
  yin: '阴遁',
  male: '男',
  female: '女',
  bazi: '八字',
  ziwei: '紫微',
  calendar: '历法',
  time: '时间换算',
  foundations: '基础图谱',
  seasonal: '月令季节权重模型',
  none: '未启用',
  earlier: '先天',
  later: '后天',
  'whole-sign': '整宫制',
  equal: '等宫制',
  basic: '下卦',
  replacement: '替卦',
};
// User-authored names, questions and notes must never be treated as rule enums.
const translatedFields = new Set([
  'kind',
  'tool',
  'mode',
  'algorithm',
  'dun',
  'automaticDun',
  'juMode',
  'dayBoundary',
  'gender',
  'analysisMode',
  'calendarType',
  'system',
  'arrangement',
  'method',
  'drawMode',
]);
function shortName(value: unknown, i: number) {
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>;
    for (const key of ['name', 'title', 'fullName', 'ganzhi', 'year', 'date', 'ruler', 'direction'])
      if (typeof o[key] === 'string' || typeof o[key] === 'number') return String(o[key]);
  }
  return `第 ${i + 1} 项`;
}
export function SnapshotView({ data, depth = 0, field }: { data: unknown; depth?: number; field?: string }) {
  if (data === null || data === undefined) return <span className="snapshot-muted">未采用</span>;
  if (typeof data === 'boolean') return <span>{data ? '是' : '否'}</span>;
  if (typeof data === 'number') return <span>{Number.isInteger(data) ? data : Number(data.toFixed(6))}</span>;
  if (typeof data === 'string') {
    if (/^https:\/\//.test(data))
      return (
        <a href={data} target="_blank" rel="noreferrer" className="snapshot-link">
          打开来源 ↗
        </a>
      );
    return (
      <span className="snapshot-string">
        {field && translatedFields.has(field) && Object.hasOwn(values, data) ? values[data] : data}
      </span>
    );
  }
  if (depth > 7) return <span className="snapshot-muted">更详细的数据已保存在导出文件中。</span>;
  if (Array.isArray(data)) {
    if (!data.length) return <span className="snapshot-muted">无</span>;
    if (data.every((v) => typeof v !== 'object' || v === null))
      return (
        <div className="snapshot-chips">
          {data.map((v, i) => (
            <span key={i}>
              <SnapshotView data={v} depth={depth + 1} field={field} />
            </span>
          ))}
        </div>
      );
    return (
      <div className="snapshot-list">
        {data.map((v, i) => (
          <details className="snapshot-section" key={i} open={depth < 2 && data.length <= 6}>
            <summary>{shortName(v, i)}</summary>
            <SnapshotView data={v} depth={depth + 1} />
          </details>
        ))}
      </div>
    );
  }
  if (typeof data === 'object')
    return (
      <dl className={`snapshot-fields level-${depth}`}>
        {Object.entries(data)
          .filter(([k]) => !['id', 'fromId', 'toId', 'hue'].includes(k))
          .map(([key, value]) => (
            <div key={key} className="snapshot-field">
              <dt>
                {field === 'options' && (key === 'a' || key === 'b')
                  ? key === 'a'
                    ? '方案 A'
                    : '方案 B'
                  : key === 'positions' && 'spreadId' in data
                    ? '牌位'
                    : key === 'positions' && 'description' in data && 'label' in data
                      ? '牌位'
                      : key === 'originalPalace'
                        ? typeof value === 'boolean'
                          ? '来因宫'
                          : '原始落宫'
                        : key === 'index' && ('letter' in data || 'character' in data)
                          ? '原输入位置（从0计）'
                          : labels[key] || key}
              </dt>
              <dd>
                {value && typeof value === 'object' && depth > 0 ? (
                  <details className="snapshot-section" open={depth < 2}>
                    <summary>{Array.isArray(value) ? `${value.length} 项内容` : '展开查看'}</summary>
                    <SnapshotView data={value} depth={depth + 1} field={key} />
                  </details>
                ) : (
                  <SnapshotView data={value} depth={depth + 1} field={key} />
                )}
              </dd>
            </div>
          ))}
      </dl>
    );
  return null;
}
