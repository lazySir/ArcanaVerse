import { describe, expect, it } from 'vitest';
import { TAROT_DECK } from './western';
import { getTarotSpread, resolveTarotCards, TAROT_SPREADS } from './tarot-spreads';

describe('declared tarot spreads', () => {
  it('keeps layouts and advice indices consistent with the actual card count', () => {
    expect(TAROT_SPREADS.map((spread) => [spread.id, spread.positions.length])).toEqual([
      ['single', 1],
      ['action', 3],
      ['relationship', 3],
      ['two-path', 5],
    ]);
    expect(getTarotSpread(undefined, 1)?.id).toBe('single');
    expect(getTarotSpread(undefined, 3)?.id).toBe('action');
    expect(getTarotSpread(undefined, 5)).toBeNull();
    expect(getTarotSpread('relationship', 1)).toBeNull();
    expect(getTarotSpread('toString')).toBeNull();
    for (const spread of TAROT_SPREADS) {
      expect(spread.conclusionIndex).toBeLessThan(spread.positions.length);
      expect(spread.avoidIndices.every((index) => index >= 0 && index < spread.positions.length)).toBe(true);
    }
  });

  it('normalizes real selected cards and rejects duplicates, missing cards and disallowed reversals', () => {
    const selected = [{ id: 'major-19', reversed: false }];
    expect(resolveTarotCards(selected, 'single', false)).toEqual([{ ...TAROT_DECK[19], reversed: false }]);
    expect(() => resolveTarotCards([{ id: 'unknown', reversed: false }], 'single', true)).toThrow();
    expect(() => resolveTarotCards([{ id: 'major-19', reversed: true }], 'single', false)).toThrow('逆位');
    expect(() => resolveTarotCards(selected, 'action', true)).toThrow('3');
    expect(() =>
      resolveTarotCards([...selected, ...selected, { id: 'major-0', reversed: false }], 'action', true),
    ).toThrow('重复');
    expect(() =>
      resolveTarotCards([{ id: 'major-19', reversed: 'false' } as never], 'single', true),
    ).toThrow();
  });

  it('returns detached definitions and cards so editing a draft does not change later readings', () => {
    const spread = getTarotSpread('relationship')!;
    spread.positions[0].label = 'changed';
    spread.avoidIndices.push(0);
    expect(getTarotSpread('relationship')!.positions[0].label).toBe('我的表达');
    expect(getTarotSpread('relationship')!.avoidIndices).toEqual([1]);
    const cards = resolveTarotCards([{ id: 'major-19', reversed: false }], 'single', true);
    cards[0].name = 'changed';
    expect(resolveTarotCards([{ id: 'major-19', reversed: false }], 'single', true)[0].name).toBe('太阳');
  });
});
