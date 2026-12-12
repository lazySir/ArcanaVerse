export type ToolId =
  | 'bazi'
  | 'ziwei'
  | 'calendar'
  | 'time'
  | 'foundations'
  | 'iching'
  | 'liuyao'
  | 'meihua'
  | 'fengshui'
  | 'date-selection'
  | 'name'
  | 'qimen'
  | 'astrology'
  | 'natal'
  | 'transit'
  | 'synastry'
  | 'composite'
  | 'vedic'
  | 'tarot'
  | 'numerology'
  | 'dice'
  | 'runes'
  | 'kabbalah'
  | 'crystals';
export type ToolDefinition = {
  id: ToolId;
  title: string;
  english: string;
  description: string;
  category: 'chinese' | 'western' | 'foundations';
  symbol: string;
  tags: string[];
  entry: string;
  family: 'chinese' | 'divination' | 'western' | 'foundations';
};
export const toolDefinitions: ToolDefinition[] = [
  {
    id: 'bazi',
    title: '八字命理',
    english: 'FOUR PILLARS',
    description: '以四柱为经，五行为纬。探索干支、十神与时间的关系。',
    category: 'chinese',
    symbol: 'pillars',
    tags: ['四柱排盘', '十神五行'],
    entry: 'bazi',
    family: 'chinese',
  },
  {
    id: 'ziwei',
    title: '紫微斗数',
    english: 'ZI WEI DOU SHU',
    description: '十二宫中，星曜各有其位。循着传统规则展开一张命盘。',
    category: 'chinese',
    symbol: 'stars',
    tags: ['十二宫', '星曜四化'],
    entry: 'ziwei',
    family: 'chinese',
  },
  {
    id: 'astrology',
    title: '西方占星',
    english: 'WESTERN ASTROLOGY',
    description: '还原一个时刻的天体位置，观察黄道、行星与相位。',
    category: 'western',
    symbol: 'zodiac',
    tags: ['天体黄经', '相位计算'],
    entry: 'astrology',
    family: 'western',
  },
  {
    id: 'iching',
    title: '易经占卜',
    english: 'THE BOOK OF CHANGES',
    description: '一阴一阳，六爻成卦。在六十四种变化中寻找新的视角。',
    category: 'chinese',
    symbol: 'iching',
    tags: ['六十四卦', '本互变卦'],
    entry: 'iching',
    family: 'divination',
  },
  {
    id: 'tarot',
    title: '塔罗探索',
    english: 'THE ART OF TAROT',
    description: '从一张牌开始，以图像、象征与问题开启自我对话。',
    category: 'western',
    symbol: 'tarot',
    tags: ['78 张牌', '单牌 · 三牌 · 五牌', '实体牌录入'],
    entry: 'tarot',
    family: 'western',
  },
  {
    id: 'fengshui',
    title: '风水方位',
    english: 'SPACE & DIRECTION',
    description: '由方位到九宫，理解传统空间图式与不同规则的边界。',
    category: 'chinese',
    symbol: 'compass',
    tags: ['二十四山', '洛书九宫'],
    entry: 'fengshui',
    family: 'divination',
  },
  {
    id: 'calendar',
    title: '历法与节气',
    english: 'CALENDAR & SOLAR TERMS',
    description: '转换公历与农历，查阅干支、节气与时间的天文依据。',
    category: 'foundations',
    symbol: 'calendar',
    tags: ['农历转换', '二十四节气'],
    entry: 'solar-terms',
    family: 'chinese',
  },
  {
    id: 'numerology',
    title: '生命数秘',
    english: 'NUMEROLOGY',
    description: '逐步计算生日与A–Z出生姓名，核对数字赋值、主数与方法出处。',
    category: 'western',
    symbol: 'numbers',
    tags: ['生命灵数', '姓名命运数'],
    entry: 'numerology',
    family: 'western',
  },
  {
    id: 'liuyao',
    title: '六爻纳甲',
    english: 'SIX-LINE DIVINATION',
    description: '在卦象上标注纳甲、六亲、六神与世应。',
    category: 'chinese',
    symbol: 'iching',
    tags: ['纳甲', '六亲世应'],
    entry: 'liuyao',
    family: 'divination',
  },
  {
    id: 'meihua',
    title: '梅花易数',
    english: 'PLUM BLOSSOM',
    description: '从两组数起卦，查看体用、互卦与变卦。',
    category: 'chinese',
    symbol: 'iching',
    tags: ['数起卦', '体用互变'],
    entry: 'meihua',
    family: 'divination',
  },
  {
    id: 'date-selection',
    title: '择日历书',
    english: 'TRADITIONAL ALMANAC',
    description: '查阅建除十二值星与传统通书用语。',
    category: 'chinese',
    symbol: 'calendar',
    tags: ['建除十二神', '通书规则'],
    entry: 'date-selection',
    family: 'divination',
  },
  {
    id: 'name',
    title: '姓名五格',
    english: 'NAME NUMEROLOGY',
    description: '以核定的笔画数演算五格与三才，展开计算过程。',
    category: 'chinese',
    symbol: 'pillars',
    tags: ['五格', '三才'],
    entry: 'naming',
    family: 'divination',
  },
  {
    id: 'natal',
    title: '本命星盘',
    english: 'NATAL CHART',
    description: '计算出生时刻的行星位置与主要相位。',
    category: 'western',
    symbol: 'zodiac',
    tags: ['行星位置', '本命相位'],
    entry: 'natal',
    family: 'western',
  },
  {
    id: 'transit',
    title: '行运占星',
    english: 'TRANSITS',
    description: '将所选日期的天体位置与出生星盘比较。',
    category: 'western',
    symbol: 'zodiac',
    tags: ['日期对照', '行运相位'],
    entry: 'transits',
    family: 'western',
  },
  {
    id: 'synastry',
    title: '双人比较盘',
    english: 'SYNASTRY',
    description: '在同一黄道坐标中比较两组天体位置。',
    category: 'western',
    symbol: 'stars',
    tags: ['双盘对照', '跨盘相位'],
    entry: 'synastry',
    family: 'western',
  },
  {
    id: 'composite',
    title: '中点组合盘',
    english: 'COMPOSITE CHART',
    description: '按黄道短弧中点构建关系的象征性组合盘。',
    category: 'western',
    symbol: 'stars',
    tags: ['短弧中点', '组合相位'],
    entry: 'composite',
    family: 'western',
  },
  {
    id: 'vedic',
    title: '吠陀占星',
    english: 'JYOTISHA',
    description: '在明确的岁差参数下观察恒星黄道与月宿。',
    category: 'western',
    symbol: 'zodiac',
    tags: ['恒星黄道', '月宿'],
    entry: 'vedic',
    family: 'western',
  },
  {
    id: 'dice',
    title: '占星骰子',
    english: 'ASTRO DICE',
    description: '抽取行星、星座与宫位，组合成一个思考问题。',
    category: 'western',
    symbol: 'numbers',
    tags: ['三枚骰子', '象征练习'],
    entry: 'astro-dice',
    family: 'western',
  },
  {
    id: 'runes',
    title: '符文探索',
    english: 'ELDER FUTHARK',
    description: '认识二十四个老弗萨克字母与现代象征释义。',
    category: 'western',
    symbol: 'runes',
    tags: ['24 符文', '符号阅读'],
    entry: 'runes',
    family: 'western',
  },
  {
    id: 'kabbalah',
    title: '生命之树',
    english: 'TREE OF LIFE',
    description: '探索十个质点及其术语，区分不同思想传统。',
    category: 'western',
    symbol: 'stars',
    tags: ['十质点', '传统辨析'],
    entry: 'kabbalah',
    family: 'western',
  },
  {
    id: 'crystals',
    title: '水晶与象征',
    english: 'CRYSTALS & SYMBOLS',
    description: '将矿物知识与现代文化象征分开阅读。',
    category: 'western',
    symbol: 'runes',
    tags: ['矿物知识', '文化象征'],
    entry: 'crystals',
    family: 'western',
  },
  {
    id: 'time',
    title: '时间与天文',
    english: 'TIME & ASTRONOMY',
    description: '换算地点时区与真太阳时，核对儒略日和岁差坐标。',
    category: 'foundations',
    symbol: 'calendar',
    tags: ['时区与夏令时', '真太阳时'],
    entry: 'solar-terms',
    family: 'chinese',
  },
  {
    id: 'qimen',
    title: '奇门遁甲',
    english: 'QIMEN DUNJIA',
    description: '从节气与符头定局，逐层展开九宫、星门神与天地盘干。',
    category: 'chinese',
    symbol: 'compass',
    tags: ['时家转盘', '拆补与原典复算'],
    entry: 'qimen',
    family: 'divination',
  },
  {
    id: 'foundations',
    title: '基础图谱',
    english: 'THE FOUNDATIONS',
    description: '点击五行与八卦，展开干支、纳音、时辰和传统关系。',
    category: 'foundations',
    symbol: 'compass',
    tags: ['五行八卦', '六十甲子'],
    entry: 'five-elements',
    family: 'foundations',
  },
];
