import { TAROT_DECK, type DrawnCard } from './western';

export type TarotSpreadId = 'single' | 'action' | 'relationship' | 'two-path';
export type TarotSpread = {
  id: TarotSpreadId;
  label: string;
  description: string;
  positions: { label: string; prompt: string }[];
  conclusionIndex: number;
  avoidIndices: number[];
};
export type TarotSelection = { id: string; reversed: boolean };

const definitions: TarotSpread[] = [
  {
    id: 'single',
    label: '单牌提醒',
    description: '围绕一张牌，找出今天值得留意的一件事。',
    positions: [{ label: '当下提醒', prompt: '今天可以从这张牌的主题里留意什么？' }],
    conclusionIndex: 0,
    avoidIndices: [0],
  },
  {
    id: 'action',
    label: '三牌行动',
    description: '先观察处境，再思考，最后选一个可做的小行动。',
    positions: [
      { label: '观察', prompt: '目前有哪些可以直接观察到的事实？' },
      { label: '思考', prompt: '有哪些假设或盲点值得重新核实？' },
      { label: '行动', prompt: '今天可以尝试哪一个小行动？' },
    ],
    conclusionIndex: 2,
    avoidIndices: [1],
  },
  {
    id: 'relationship',
    label: '关系沟通',
    description: '梳理自己的表达、需要核实的信息和可以发起的沟通。',
    positions: [
      { label: '我的表达', prompt: '我希望表达什么需要，怎样说得更具体？' },
      { label: '需要核实', prompt: '哪些理解仍只是猜测，需要直接向对方确认？这张牌不代表对方的真实想法。' },
      { label: '沟通行动', prompt: '今天可以提出哪一条具体请求，并留出倾听的空间？' },
    ],
    conclusionIndex: 2,
    avoidIndices: [1],
  },
  {
    id: 'two-path',
    label: '双方案探索',
    description: '分别查看两个方案的资源与留意点，找出共同的下一步；不替你判断输赢。',
    positions: [
      { label: 'A可用资源', prompt: '方案A有哪些现实资源可以核实和运用？' },
      { label: 'A需留意', prompt: '方案A有哪些代价、前提或信息缺口需要核实？' },
      { label: 'B可用资源', prompt: '方案B有哪些现实资源可以核实和运用？' },
      { label: 'B需留意', prompt: '方案B有哪些代价、前提或信息缺口需要核实？' },
      { label: '共同下一步', prompt: '无论选择哪个方案，今天都能先做哪一步来补充事实？' },
    ],
    conclusionIndex: 4,
    avoidIndices: [1, 3],
  },
];

// The exported catalog is read-only; callers that need editable copies use getTarotSpread.
export const TAROT_SPREADS: readonly TarotSpread[] = Object.freeze(
  definitions.map((spread) =>
    Object.freeze({
      ...spread,
      positions: Object.freeze(spread.positions.map((position) => Object.freeze(position))),
      avoidIndices: Object.freeze([...spread.avoidIndices]),
    }),
  ) as unknown as TarotSpread[],
);

/** An absent id keeps the original one-card / three-card convention. */
export function getTarotSpread(id?: unknown, count?: number): TarotSpread | null {
  const key = id === undefined ? (count === 1 ? 'single' : count === 3 ? 'action' : undefined) : id;
  const spread = definitions.find((entry) => entry.id === key);
  if (!spread || (count !== undefined && count !== spread.positions.length)) return null;
  return structuredClone(spread);
}

export function resolveTarotCards(
  selections: TarotSelection[],
  spreadId: TarotSpreadId,
  allowReversed: boolean,
): DrawnCard[] {
  const spread = getTarotSpread(spreadId);
  if (!spread) throw new Error('请选择有效的牌阵。');
  if (typeof allowReversed !== 'boolean') throw new Error('请确认是否包含逆位。');
  if (!Array.isArray(selections) || selections.length !== spread.positions.length)
    throw new Error(`此牌阵需要${spread.positions.length}张牌。`);
  const ids = new Set<string>();
  return selections.map((selected) => {
    const card = selected && TAROT_DECK.find((entry) => entry.id === selected.id);
    if (!card || typeof selected.reversed !== 'boolean')
      throw new Error('请为每个牌位选择有效牌面与正逆位。');
    if (ids.has(card.id)) throw new Error('同一次抽牌不能重复选择同一张牌。');
    if (!allowReversed && selected.reversed) throw new Error('未开启逆位时，请将各牌位设为正位。');
    ids.add(card.id);
    return { ...card, reversed: selected.reversed };
  });
}
