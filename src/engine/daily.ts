import { LunarUtil } from 'lunar-typescript';
import { calculateCalendar } from './chinese';

export const DAILY_VERSION = 'daily-2026.12.12';
export const DAILY_ZONE = 'Asia/Shanghai';
export const DAILY_FOCUSES = [
  { id: 'work', label: '工作与学习' },
  { id: 'relationships', label: '关系与沟通' },
  { id: 'money', label: '收支与安排' },
] as const;
export type DailyFocus = (typeof DAILY_FOCUSES)[number]['id'];
export type DailyTheme = {
  title: string;
  meaning: string;
  watch: string;
  actions: Record<DailyFocus, string>;
};

// The names and relationships are traditional. These task suggestions are original editorial writing.
export const DAILY_THEMES: Record<string, DailyTheme> = {
  比肩: {
    title: '明确自己的立场，也把分工说清',
    meaning:
      '比肩指与日干五行、阴阳相同的关系，传统上用于讨论同类与自主。今天可借这个主题整理自己的职责，避免把独立推进变成各做各的。',
    watch: '坚持观点前，先听清对方真正需要什么。',
    actions: {
      work: '选一项你能独立完成的任务，写下交付标准，再向协作者确认分工。',
      relationships: '把一个期待说成具体请求：我希望你在什么时候，帮我做哪件事。',
      money: '检查一项共同支出，把各自承担的金额和时间写清楚。',
    },
  },
  劫财: {
    title: '先谈清共享资源的边界',
    meaning:
      '劫财指同五行、异阴阳的关系。传统名称涉及同类之间的资源分配，不等于今天会破财。可把重点放在合作、时间分配和自己的边界。',
    watch: '别因为不好意思，就答应超出余力的请求。',
    actions: {
      work: '在接下新请求前，列出今天已有任务，并协商优先顺序。',
      relationships: '核对一件共同安排：谁负责、何时完成、做不到时怎样告知。',
      money: '打开一笔待分摊账目，确认金额和付款约定，避免凭印象答应。',
    },
  },
  食神: {
    title: '让一个想法成为看得见的成果',
    meaning:
      '食神属于日干所生、同阴阳的关系，传统讨论常涉及表达与产出。可把今日主题理解为稳步完成一件事，并留出恢复精力的空间。',
    watch: '舒服的节奏，也需要一个明确的完成点。',
    actions: {
      work: '用二十五分钟完成一个小版本：一段文字、一页方案或一道练习，再实际检查。',
      relationships: '用具体的小行动表达关心，并询问对方是否需要，而不替对方决定。',
      money: '为今天的一项享受先定额度，再看看是否符合本月计划。',
    },
  },
  伤官: {
    title: '把不同意见说得具体、可验证',
    meaning:
      '伤官属于日干所生、异阴阳的关系，传统上常与表达和对既有规则的质疑相联系。今天可用来检查一个不顺手的做法，并提出可测试的改进。',
    watch: '把对事的批评和对人的评价分开。',
    actions: {
      work: '挑一个流程问题，写清现象、影响和一个可试行的改法，先征求反馈。',
      relationships: '把一句你总想反驳的话改写为：我观察到什么、我感受如何、我希望怎样做。',
      money: '核对一项促销或收费条件，算出实际总价，再考虑是否需要。',
    },
  },
  正财: {
    title: '先把已有资源和承诺整理稳',
    meaning:
      '正财是日干所克、异阴阳的关系。传统的财是分类术语；可将今天的关注点落在资源管理、兑现约定和日常安排。',
    watch: '别让追求面面俱到挤掉最重要的一项。',
    actions: {
      work: '核对一项已承诺的交付：截止时间、所需资料、今天能完成哪一步。',
      relationships: '落实一件已经答应的小事；做不到时提前说明并重新约定。',
      money: '核对一笔账单、余额或订阅，记录实付金额与下次扣款日期。',
    },
  },
  偏财: {
    title: '面对新机会，先核对投入与退出条件',
    meaning: '偏财是日干所克、同阴阳的关系。可借它讨论灵活调配资源和外部机会；它不代表今天会有额外收入。',
    watch: '新鲜感不等于已经验证的价值。',
    actions: {
      work: '对一个新机会写下投入时间、预期产出与退出条件，再决定是否小范围尝试。',
      relationships: '联系一个许久未交流的人，用一个具体近况开启对话，不预设对方的回应。',
      money: '面对临时消费先列总成本与替代方案，给自己一段考虑时间。',
    },
  },
  正官: {
    title: '用明确标准减少反复猜测',
    meaning:
      '正官是克日干、异阴阳的关系。传统上涉及规范、责任与秩序。今天可以先明确约定，再按顺序推进一件需要认真完成的事。',
    watch: '区分真正的要求和自己想象的要求。',
    actions: {
      work: '向任务发起人确认验收标准和截止时间，先完成最关键的要求。',
      relationships: '为一个容易反复争执的安排共同约定规则，并确认双方都能做到。',
      money: '检查一项合同或账单中的期限与费用，不清楚的条款先向提供方核实。',
    },
  },
  七杀: {
    title: '先拆解压力，再做可控的一步',
    meaning:
      '七杀是克日干、同阴阳的关系。传统名称不等于危险预告；可借来观察外部要求与行动节奏，先处理眼前最明确的一项。',
    watch: '时间紧时，也给核查与求助留出余地。',
    actions: {
      work: '把最有压力的任务拆为三个步骤，先做可独立完成的一步，并告知真实进度。',
      relationships: '在急着回应前留几分钟，先确认事实，再说明自己能承担什么。',
      money: '列出近期必须支付的项目和日期，先安排已确定的支出。',
    },
  },
  正印: {
    title: '先获取支持，再把信息用起来',
    meaning:
      '正印是生日干、异阴阳的关系。传统上常涉及学习、照应与支持。今天可把关注点放在可靠资料和已经能向谁求助。',
    watch: '搜集资料之后，记得形成自己的结论。',
    actions: {
      work: '找一份可靠资料解决一个具体问题，写三句摘要并实际应用一次。',
      relationships: '向一个信任的人说明你需要怎样的支持，也确认对方是否有余力。',
      money: '把一项不理解的收费或保障条款查到原始说明，记录仍需询问的地方。',
    },
  },
  偏印: {
    title: '换个角度思考，再用事实检验',
    meaning:
      '偏印是生日干、同阴阳的关系。可借它讨论间接学习与不同视角；它不证明直觉一定正确。今天适合检验一个不太确定的想法。',
    watch: '不要把尚未证实的猜测当成结论。',
    actions: {
      work: '给一个卡住的问题列出两种解释，找一项能区分它们的资料或小实验。',
      relationships: '把你对对方的一个猜测写下来，用一次开放提问核实，而不替对方回答。',
      money: '把一个听来的省钱方法与官方条款对照，确认适用条件和隐含成本。',
    },
  },
};

export function dateInDailyZone(now = new Date()): string {
  if (!Number.isFinite(now.getTime())) throw new Error('当前时间无效。');
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DAILY_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (name: string) => parts.find((part) => part.type === name)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function dailyInsight(date: string, birthDate?: string) {
  const calendar = calculateCalendar({ date, time: '12:00' });
  if (!birthDate) return { date, calendar, personal: null };
  const birth = calculateCalendar({ date: birthDate, time: '12:00' });
  const dayMaster = birth.dayGanzhi[0],
    dailyStem = calendar.dayGanzhi[0];
  const god = LunarUtil.SHI_SHEN[dayMaster + dailyStem];
  if (!Object.hasOwn(DAILY_THEMES, god)) throw new Error('无法匹配流日十神。');
  return {
    date,
    calendar,
    personal: {
      birthDate,
      dayMaster,
      dailyStem,
      god,
      theme: DAILY_THEMES[god],
      evidence: `出生日期 ${birthDate} 的日柱为 ${birth.dayGanzhi}，以 ${dayMaster} 为日干；${date} 为 ${calendar.dayGanzhi}日，流日天干 ${dailyStem} 与 ${dayMaster} 的关系按十神表记作${god}。`,
    },
  };
}
