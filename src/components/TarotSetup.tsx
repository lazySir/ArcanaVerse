import { drawTarot, TAROT_DECK } from '../engine/western';
import { getTarotSpread, resolveTarotCards, TAROT_SPREADS } from '../engine/tarot-spreads';
import type { TarotSpreadId } from '../engine/tarot-spreads';
import './tarot-setup.css';

export type TarotSetupValue = {
  spreadId: TarotSpreadId;
  drawMode: 'random' | 'manual';
  allowReversed: boolean;
  options: { a: string; b: string };
  selections: { id: string; reversed: boolean }[];
};

const emptySelections = (count: number) => Array.from({ length: count }, () => ({ id: '', reversed: false }));

export function createTarotSetup(spreadId: TarotSpreadId = 'action'): TarotSetupValue {
  return {
    spreadId,
    drawMode: 'random',
    allowReversed: true,
    options: { a: '', b: '' },
    selections: emptySelections(getTarotSpread(spreadId)!.positions.length),
  };
}

export function prepareTarotInput(value: TarotSetupValue) {
  const spread = getTarotSpread(value.spreadId);
  if (!spread) throw new Error('请选择有效的牌阵。');
  const a = value.options.a.trim(),
    b = value.options.b.trim();
  if (spread.id === 'two-path' && (!a || !b || a.length > 80 || b.length > 80))
    throw new Error('请分别填写两个方案，各不超过80字。');
  const selections =
    value.drawMode === 'random' ? drawTarot(spread.positions.length, value.allowReversed) : value.selections;
  const cards = resolveTarotCards(selections, spread.id, value.allowReversed);
  return {
    cards,
    spreadId: spread.id,
    drawMode: value.drawMode,
    allowReversed: value.allowReversed,
    spread: {
      id: spread.id,
      label: spread.label,
      description: spread.description,
      positions: spread.positions.map((position) => ({ ...position })),
    },
    ...(spread.id === 'two-path' ? { optionA: a, optionB: b, options: { a, b } } : {}),
  };
}

export function tarotSubmitLabel(value: TarotSetupValue, daily = false) {
  if (value.drawMode === 'manual') return daily ? '解读这组牌，看今日' : '解读录入的牌面';
  if (!daily) return '静心，抽取牌面';
  const count = getTarotSpread(value.spreadId)?.positions.length;
  return count === 1 ? '抽一张牌，看今日' : count === 5 ? '抽五张牌，看今日' : '抽三张牌，看今日';
}

export function storedTarotPositions(data: Record<string, unknown>, count: number) {
  const spread = data.spread;
  if (spread && typeof spread === 'object' && 'positions' in spread && Array.isArray(spread.positions)) {
    const positions = spread.positions;
    if (
      positions.length === count &&
      positions.every(
        (position) =>
          position &&
          typeof position === 'object' &&
          typeof position.label === 'string' &&
          typeof position.prompt === 'string',
      )
    )
      return positions as { label: string; prompt: string }[];
  }
  return (count === 1 ? ['当下的提示'] : ['观察', '思考', '行动']).map((label) => ({ label, prompt: '' }));
}

export function TarotResultContext({ data }: { data: Record<string, unknown> }) {
  const spread = data.spread;
  const label =
    spread && typeof spread === 'object' && 'label' in spread && typeof spread.label === 'string'
      ? spread.label
      : '';
  const options = data.options;
  const optionValues =
    options && typeof options === 'object' && 'a' in options && 'b' in options
      ? { a: options.a, b: options.b }
      : null;
  if (!label && !data.drawMode) return null;
  return (
    <div className="tarot-result-context" aria-label="本次牌阵与抽牌方式">
      <p>
        {label && <strong>{label}</strong>}
        {data.drawMode === 'manual' ? '实体牌手动录入' : data.drawMode === 'random' ? '系统随机抽牌' : ''}
        {typeof data.allowReversed === 'boolean' && (data.allowReversed ? ' · 包含逆位' : ' · 仅正位')}
      </p>
      {optionValues && typeof optionValues.a === 'string' && typeof optionValues.b === 'string' && (
        <dl>
          <div>
            <dt>方案 A</dt>
            <dd>{optionValues.a}</dd>
          </div>
          <div>
            <dt>方案 B</dt>
            <dd>{optionValues.b}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}

export default function TarotSetup({
  value,
  onChange,
}: {
  value: TarotSetupValue;
  onChange: (value: TarotSetupValue) => void;
}) {
  const spread = getTarotSpread(value.spreadId)!;
  return (
    <fieldset className="tarot-setup">
      <legend>选择牌阵与抽牌方式</legend>
      <div className="tarot-setup-grid">
        <label className="field">
          <span>牌阵</span>
          <select
            value={value.spreadId}
            onChange={(event) => {
              const next = getTarotSpread(event.target.value);
              if (next)
                onChange({ ...value, spreadId: next.id, selections: emptySelections(next.positions.length) });
            }}
          >
            {TAROT_SPREADS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label} · {item.positions.length}张
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>抽牌方式</span>
          <select
            value={value.drawMode}
            onChange={(event) =>
              onChange({
                ...value,
                drawMode: event.target.value as TarotSetupValue['drawMode'],
                selections: emptySelections(spread.positions.length),
              })
            }
          >
            <option value="random">系统随机抽牌</option>
            <option value="manual">录入我的实体牌</option>
          </select>
        </label>
      </div>
      <p className="tarot-setup-description">{spread.description}</p>
      <ol className="tarot-position-guide" aria-label="本次牌位">
        {spread.positions.map((position) => (
          <li key={position.label}>{position.label}</li>
        ))}
      </ol>
      {value.spreadId === 'two-path' && (
        <div className="tarot-setup-grid">
          <label className="field">
            <span>方案 A</span>
            <input
              required
              maxLength={80}
              value={value.options.a}
              placeholder="例如：今天主动约一次沟通"
              onChange={(event) =>
                onChange({ ...value, options: { ...value.options, a: event.target.value } })
              }
            />
          </label>
          <label className="field">
            <span>方案 B</span>
            <input
              required
              maxLength={80}
              value={value.options.b}
              placeholder="例如：先整理问题，明天再约"
              onChange={(event) =>
                onChange({ ...value, options: { ...value.options, b: event.target.value } })
              }
            />
          </label>
        </div>
      )}
      <label className="tarot-check">
        <input
          type="checkbox"
          checked={value.allowReversed}
          onChange={(event) =>
            onChange({
              ...value,
              allowReversed: event.target.checked,
              selections: value.selections.map((card) => ({
                ...card,
                reversed: event.target.checked ? card.reversed : false,
              })),
            })
          }
        />
        包含逆位
      </label>
      {value.drawMode === 'manual' && (
        <div className="tarot-manual-cards">
          <p>按牌位依次录入实际抽到的牌，每张牌只能出现一次。</p>
          {spread.positions.map((position, index) => {
            const card = value.selections[index] || { id: '', reversed: false };
            const updateCard = (next: typeof card) =>
              onChange({
                ...value,
                selections: value.selections.map((item, i) => (i === index ? next : item)),
              });
            return (
              <div className="tarot-manual-row" key={position.label}>
                <label className="field">
                  <span>
                    第{index + 1}张牌 · {position.label}
                  </span>
                  <select
                    required
                    value={card.id}
                    onChange={(event) => updateCard({ ...card, id: event.target.value })}
                  >
                    <option value="">请选择实际牌面</option>
                    {TAROT_DECK.map((item) => (
                      <option
                        key={item.id}
                        value={item.id}
                        disabled={value.selections.some((chosen, i) => i !== index && chosen.id === item.id)}
                      >
                        {item.name} · {item.english}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field tarot-orientation">
                  <span>第{index + 1}张朝向</span>
                  <select
                    disabled={!value.allowReversed}
                    value={card.reversed ? 'reversed' : 'upright'}
                    onChange={(event) => updateCard({ ...card, reversed: event.target.value === 'reversed' })}
                  >
                    <option value="upright">正位</option>
                    <option value="reversed">逆位</option>
                  </select>
                </label>
                <small>{position.prompt}</small>
              </div>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
