import { toolDefinitions } from './tools';
import type { ToolId } from './tools';

// Describes implemented forms/results. Matching knowledge entries provide sources.
export const purposeOptions = [
  { id: 'time', label: '核对时间', description: '查历法、节气与天体位置', icon: 'calendar' },
  { id: 'tradition', label: '认识传统', description: '理解规则、术语与排盘结构', icon: 'compass' },
  { id: 'reflection', label: '换个视角', description: '用象征提出新的思考问题', icon: 'stars' },
  { id: 'compare', label: '比较图式', description: '比较时刻、星盘与空间结构', icon: 'zodiac' },
] as const;
export type ToolPurpose = (typeof purposeOptions)[number]['id'];
export type ToolFilters = { purpose: ToolPurpose | 'all'; withoutBirthData: boolean; query: string };
export function parseToolFilters(search: string): ToolFilters {
  const params = new URLSearchParams(search);
  return {
    purpose: purposeOptions.find((item) => item.id === params.get('purpose'))?.id ?? 'all',
    withoutBirthData: params.get('noBirth') === '1',
    query: (params.get('q') ?? '').slice(0, 200),
  };
}
export function serializeToolFilters(filters: ToolFilters) {
  const params = new URLSearchParams();
  if (filters.purpose !== 'all') params.set('purpose', filters.purpose);
  if (filters.withoutBirthData) params.set('noBirth', '1');
  if (filters.query) params.set('q', filters.query);
  return params.toString();
}
export type ToolMode = 'calculation' | 'tradition' | 'reflection' | 'learning';
export const modeLabels: Record<ToolMode, string> = {
  calculation: '历法 / 天文计算',
  tradition: '传统规则演算',
  reflection: '象征思考练习',
  learning: '知识学习',
};
export type ToolGuidance = {
  mode: ToolMode;
  purposes: ToolPurpose[];
  requiresBirthData: boolean;
  inputs: string;
  outcome: string;
  use: string;
  boundary: string;
};
export const toolGuidance: Record<ToolId, ToolGuidance> = {
  bazi: {
    mode: 'tradition',
    purposes: ['tradition'],
    requiresBirthData: true,
    inputs: '出生日期、时间与传统顺逆运公式；需要时补充时区和经度。',
    outcome: '四柱、藏干、十神、五行及大运流年；可选季节权重分析。',
    use: '先核对生辰、换日与起运约定，再读四柱和十神的对应关系。',
    boundary: '旺衰权重属于声明的规则模型；喜忌与用神不构成人生选择的确定答案。',
  },
  ziwei: {
    mode: 'tradition',
    purposes: ['tradition'],
    requiresBirthData: true,
    inputs: '出生日期、时间、传统排盘性别公式与观察日期；可选择安星、四化规则。',
    outcome: '十二宫、主辅星、四化与运限结构。',
    use: '先确认安星流派、闰月与日界，再对照各宫星曜和规则来源。',
    boundary: '传统星曜不是同名天体的真实天空位置；命盘不预测必然事件。',
  },
  calendar: {
    mode: 'calculation',
    purposes: ['time', 'tradition'],
    requiresBirthData: false,
    inputs: '要查询的公历或农历日期、钟点；农历输入需标明闰月。',
    outcome: '公农历互换、干支、生肖与二十四节气时间。',
    use: '核对转换方向、日期与时区，作为其他工具的历法输入。',
    boundary: '历法数据与历书中的传统用语含义不同；节气不能直接推导个人吉凶。',
  },
  time: {
    mode: 'calculation',
    purposes: ['time', 'compare'],
    requiresBirthData: false,
    inputs: '当地日期、钟点、IANA 地点时区与经度；岁差演示可输入 J2000 坐标。',
    outcome: 'UTC、当地太阳时、儒略日与坐标岁差校正的计算过程。',
    use: '先核对地点时区和历史夏令时，遇重复钟点明确选择，再使用换算后的时刻。',
    boundary: '经度修正与均时差有不同作用；太阳时结果不会自动替换其他工具的输入。',
  },
  foundations: {
    mode: 'learning',
    purposes: ['tradition', 'compare'],
    requiresBirthData: false,
    inputs: '选择五行、八卦、干支或时辰；无需个人资料。',
    outcome: '五行关系、先后天八卦、六十甲子、纳音与时辰对应图谱。',
    use: '从一个术语开始，点击图中节点并阅读对应的知识依据。',
    boundary: '图谱展示传统分类与对应关系；不能当作现代自然科学中的因果规律。',
  },
  iching: {
    mode: 'reflection',
    purposes: ['tradition', 'reflection'],
    requiresBirthData: false,
    inputs: '手动录入自下而上的六爻，或使用三钱随机起卦；主题选填。',
    outcome: '本卦、互卦、变卦与《周易》卦爻辞。',
    use: '把卦辞当作阅读材料，写下它让你想到的问题，再核对现实信息。',
    boundary: '随机卦象不提供事件概率；当前三钱法与蓍草法的概率不同。',
  },
  liuyao: {
    mode: 'tradition',
    purposes: ['tradition', 'reflection'],
    requiresBirthData: false,
    inputs: '起卦日期与六爻点数；可手动录入，也可随机起卦。',
    outcome: '卦象、纳甲、六亲、六神、世应与动爻标注。',
    use: '先核对爻序和日期，再沿每一爻查看纳甲与六亲的推导。',
    boundary: '标注是传统规则下的结构；随机结果与传统断语不等于事实证据。',
  },
  meihua: {
    mode: 'tradition',
    purposes: ['tradition', 'reflection'],
    requiresBirthData: false,
    inputs: '两组正整数，或已核对的农历年月日与时辰序数。',
    outcome: '上、下卦与动爻推导，本互变卦和体用关系。',
    use: '先确认数起卦或时间起卦的输入，再逐步核对取余与体用规则。',
    boundary: '体用是传统解释框架；数字演算不验证某个现实方案的成败。',
  },
  fengshui: {
    mode: 'tradition',
    purposes: ['tradition', 'compare'],
    requiresBirthData: false,
    inputs: '真北朝向角、运数与玄空排法；飞星不需出生资料，可选个人八宅命卦另需出生年与传统公式。',
    outcome: '二十四山、玄空运山向三盘与八宅方位结构。',
    use: '先实测朝向并校正磁偏角，明确运数依据，再比较不同排法的图式。',
    boundary: '空间图式不代替采光、通风、结构和消防等实际居住条件的评估。',
  },
  'date-selection': {
    mode: 'tradition',
    purposes: ['time', 'tradition', 'compare'],
    requiresBirthData: false,
    inputs: '起始日期、查询天数；可按历书事项筛选。',
    outcome: '日期范围内的建除十二值星、干支与传统宜忌用语。',
    use: '把历书信息作为文化参考，另行核对参与者、场地、天气和办理时限。',
    boundary: '历书宜忌不是事件成功率；筛选命中也不表示当天一定适合你的实际安排。',
  },
  name: {
    mode: 'tradition',
    purposes: ['tradition'],
    requiresBirthData: false,
    inputs: '已核定的姓与名各字笔画；姓名显示标签选填。',
    outcome: '天、人、地、外、总五格及三才的逐步算式。',
    use: '先明确笔画字典和单复姓、单复名结构，核对五格公式。',
    boundary: '不自动判定汉字笔画，也不生成姓名吉凶分数；数字不证明个人命运。',
  },
  qimen: {
    mode: 'tradition',
    purposes: ['tradition', 'compare'],
    requiresBirthData: false,
    inputs: '东八区日期、时间与换日规则；选择拆补法或手动定局。',
    outcome: '定局过程、九宫、天地盘干、九星、八门、八神和值符值使。',
    use: '先核对东八区时刻，再展开定局过程并逐宫复核；原典例子用于检查排布。',
    boundary: '当前为声明规则的时家转盘；原典固定例子不用于验证自动拆补定局。',
  },
  astrology: {
    mode: 'calculation',
    purposes: ['time', 'tradition', 'compare'],
    requiresBirthData: false,
    inputs: '所选时刻的日期、时间与 UTC 偏移；计算宫位时还需地点经纬度。',
    outcome: '天体黄经、黄道星座、主要相位及可选宫位。',
    use: '可用一个非出生时刻学习天空坐标；先核对 UTC 偏移和宫制，再读图。',
    boundary: '天体位置可计算；星座、宫位与相位的象征解释不证明个人预测。',
  },
  natal: {
    mode: 'calculation',
    purposes: ['tradition'],
    requiresBirthData: true,
    inputs: '出生日期、时间与 UTC 偏移；宫位需出生地经纬度，也可只看天体位置。',
    outcome: '出生时刻天体黄经、相位与所选宫制的落宫。',
    use: '核对出生记录和当时的夏令时；时间不确定时应保留这种不确定性。',
    boundary: '当前支持整宫和等宫；图中结构不是人格测验或人生事件的确定预测。',
  },
  transit: {
    mode: 'calculation',
    purposes: ['time', 'tradition', 'compare'],
    requiresBirthData: true,
    inputs: '出生时刻与对照时刻，各自的 UTC 偏移；可选本命宫位。',
    outcome: '行运与本命天体的跨盘相位及可选落宫。',
    use: '确认两组日期与容许度，再观察天体位置在两个时刻之间的对应。',
    boundary: '相位满足角度条件不表示某种人生事件必然发生，也不是择时成功率。',
  },
  synastry: {
    mode: 'calculation',
    purposes: ['tradition', 'compare'],
    requiresBirthData: true,
    inputs: '两组出生日期、时间与 UTC 偏移；叠宫需双方出生地点坐标。',
    outcome: '跨盘相位、双方宫位与双向叠盘结构。',
    use: '先分别核对两组资料，再比较同一天体之间的角度关系。',
    boundary: '跨盘结构不等于关系兼容度；关系判断还需要双方意愿和真实相处信息。',
  },
  composite: {
    mode: 'tradition',
    purposes: ['tradition', 'compare'],
    requiresBirthData: true,
    inputs: '两组出生日期、时间与 UTC 偏移。',
    outcome: '黄道短弧中点组合盘与盘内相位；当前不生成组合宫位。',
    use: '先核对双方天体位置，再查看中点如何构成象征性组合图。',
    boundary: '组合盘不是某一真实时刻的天空，也不输出关系成败分数。',
  },
  vedic: {
    mode: 'tradition',
    purposes: ['tradition', 'compare'],
    requiresBirthData: true,
    inputs: '出生时刻、UTC 偏移与岁差规则；宫位需地点坐标，大运需约定年长。',
    outcome: '恒星黄道、月宿、相位与 Vimshottari 大运时间表。',
    use: '先核对 Lahiri 或手动岁差值及年长约定，再读月宿与大运余额。',
    boundary: '大运日期是给定规则的计算表，不对应必然人生事件；不同约定会改变日期。',
  },
  tarot: {
    mode: 'reflection',
    purposes: ['reflection', 'tradition'],
    requiresBirthData: false,
    inputs: '选择单牌、三牌行动、关系沟通或五牌双方案牌阵；可随机抽牌或录入实体牌，并选择是否使用逆位。',
    outcome: '78 张牌的实际牌面、对应牌位与行动提示；双方案保留各自资源和需核实的部分。',
    use: '按每个牌位阅读，把牌意转为一个可以核实或尝试的问题；双方案不自动评分或替你决定。',
    boundary: '抽牌是随机的思考练习，不揭示他人隐秘想法，也不提供未来概率。',
  },
  numerology: {
    mode: 'tradition',
    purposes: ['tradition'],
    requiresBirthData: true,
    inputs: '生日，或由 A–Z 字母组成的出生姓名；选择是否保留主数。',
    outcome: '生命灵数或姓名命运数字、逐项加总和归数步骤。',
    use: '核对输入模式、姓名字母与主数开关，沿算式检查数字如何得出。',
    boundary: '不自动音译中文姓名；归数公式及象征意义不证明个人能力与命运。',
  },
  dice: {
    mode: 'reflection',
    purposes: ['reflection'],
    requiresBirthData: false,
    inputs: '探索主题选填；无需出生资料。',
    outcome: '随机组合的行星、星座、宫位与思考提示。',
    use: '用组合提示补充一个自己尚未考虑的角度，再找现实证据核对。',
    boundary: '骰子组合不是实际星盘；象征提示不提供个人预报。',
  },
  runes: {
    mode: 'reflection',
    purposes: ['reflection', 'tradition'],
    requiresBirthData: false,
    inputs: '选择抽取一枚或三枚；无需个人资料。',
    outcome: '老弗萨克二十四符文中的随机符号、名称与现代思考提示。',
    use: '分别阅读符文的字母历史与现代象征说明，记录自己的联想。',
    boundary: '现代占卜释义不等于古代统一用法；随机符号不能证明未来事件。',
  },
  kabbalah: {
    mode: 'learning',
    purposes: ['tradition', 'reflection'],
    requiresBirthData: false,
    inputs: '选择生命之树上的质点；阅读笔记选填。',
    outcome: '十质点术语、思想传统提示与可保存的阅读笔记。',
    use: '先区分犹太神秘传统与后来的西方秘教解释，再沿原始来源阅读。',
    boundary: '这是概念学习图，不把不同传统合并成个人命运计算。',
  },
  crystals: {
    mode: 'learning',
    purposes: ['tradition', 'reflection'],
    requiresBirthData: false,
    inputs: '选择矿物；观察笔记选填。',
    outcome: '矿物特征、文化象征和可以保存的个人观察。',
    use: '将可查证的矿物信息与个人审美联想分别记录。',
    boundary: '不提供晶石疗法、能量诊断或招财承诺；象征不等于物理效应。',
  },
};

export function filterTools({
  purpose = 'all',
  withoutBirthData = false,
  query = '',
}: { purpose?: ToolPurpose | 'all'; withoutBirthData?: boolean; query?: string } = {}) {
  const normalized = query.trim().toLocaleLowerCase('zh-CN');
  return toolDefinitions.filter((tool) => {
    const guide = toolGuidance[tool.id];
    return (
      (purpose === 'all' || guide.purposes.includes(purpose)) &&
      (!withoutBirthData || !guide.requiresBirthData) &&
      [
        tool.title,
        tool.english,
        tool.description,
        ...tool.tags,
        guide.inputs,
        guide.outcome,
        modeLabels[guide.mode],
      ]
        .join(' ')
        .toLocaleLowerCase('zh-CN')
        .includes(normalized)
    );
  });
}
