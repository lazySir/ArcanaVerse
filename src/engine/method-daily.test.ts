import { describe, expect, it, vi } from 'vitest';
import { calculateBazi, calculateCalendar } from './chinese';
import { analyzeHexagram, meihua } from './divination';
import { explainResult } from './interpretation';
import { TAROT_DECK } from './western';
import { baziDaily, meihuaDaily, tarotDaily } from './method-daily';
import { TAROT_SPREADS } from './tarot-spreads';

const birth = { date: '2000-01-07', time: '04:00', daySect: 2 as const };
const card = (id: string, reversed = false) => ({ ...TAROT_DECK.find((item) => item.id === id)!, reversed });

describe('method-selected daily readings', () => {
  it('keeps the actual declared spread, source, direction settings and option inputs in the result', () => {
    for (const spread of TAROT_SPREADS) {
      const input = {
        question: '今天怎样安排更合适？',
        focus: 'work' as const,
        spreadId: spread.id,
        drawMode: 'manual' as const,
        allowReversed: false,
        cards: TAROT_DECK.slice(0, spread.positions.length).map((known) => ({ ...known, reversed: false })),
        ...(spread.id === 'two-path' ? { optionA: '  先写计划  ', optionB: '先讨论' } : {}),
      };
      const result = tarotDaily('2026-12-12', input);
      expect(result.raw).toMatchObject({
        spreadId: spread.id,
        drawMode: 'manual',
        allowReversed: false,
        spread: { id: spread.id, positions: spread.positions },
      });
      expect(result.reading.items.filter((item) => item.id.startsWith('card-'))).toHaveLength(
        spread.positions.length,
      );
      expect(result.boundary).toContain('系统未执行随机抽取');
      expect(result.contextLabel).toContain(spread.label);
      expect(result.evidence.join(' ')).toContain('手动录入');
      expect(result.raw.options).toEqual(
        spread.id === 'two-path' ? { a: '先写计划', b: '先讨论' } : undefined,
      );
      expect(result.version).toBe('method-daily-2026.12.13-v3');
    }
  });

  it('rejects unsupported spreads, card counts, options, sources and reversal settings before generating advice', () => {
    const base = { question: '今天如何？', focus: 'work' as const, cards: [card('major-19')] };
    for (const change of [
      { spreadId: 'unknown' },
      { spreadId: 'action' },
      { drawMode: 'inferred' },
      { allowReversed: 'true' },
      { allowReversed: false, cards: [card('major-19', true)] },
      { optionA: '额外方案' },
      { spreadId: 'two-path', cards: TAROT_DECK.slice(0, 5).map((known) => ({ ...known, reversed: false })) },
      {
        spreadId: 'two-path',
        optionA: 'A'.repeat(81),
        optionB: 'B',
        cards: TAROT_DECK.slice(0, 5).map((known) => ({ ...known, reversed: false })),
      },
    ])
      expect(() => tarotDaily('2026-12-12', { ...base, ...change } as never)).toThrow();
  });

  it('does not share saved spread positions or options with another daily result', () => {
    const input = {
      question: '今天怎么做？',
      focus: 'work' as const,
      spreadId: 'two-path' as const,
      optionA: '先做A',
      optionB: '先做B',
      cards: TAROT_DECK.slice(0, 5).map((known) => ({ ...known, reversed: false })),
    };
    const first = tarotDaily('2026-12-12', input);
    (first.raw.spread as { positions: { label: string }[] }).positions[0].label = '篡改';
    (first.raw.options as { a: string }).a = '篡改';
    const second = tarotDaily('2026-12-12', input);
    expect((second.raw.spread as { positions: { label: string }[] }).positions[0].label).toBe('A可用资源');
    expect(second.raw.options).toEqual({ a: '先做A', b: '先做B' });
    expect(second.reading.items[0].evidence).toContain('方案A：先做A');
  });
  it('derives bazi from the complete birth input and the selected calendar day', () => {
    const result = baziDaily('2026-12-12', birth);
    const natal = calculateBazi({ ...birth, gender: 'male' });
    expect(result).toMatchObject({ method: 'bazi', date: '2026-12-12' });
    expect(result.raw.pillars).toEqual(natal.pillars);
    expect(result.raw.input).toMatchObject(birth);
    expect(result.raw.dailyCalendar).toMatchObject({
      dayGanzhi: calculateCalendar({ date: '2026-12-12', time: '12:00' }).dayGanzhi,
    });
    expect(result.raw).not.toHaveProperty('luck');
    expect(result.raw.dailyComparison).toMatchObject({ dayMaster: '甲', dailyStem: '庚', dailyGod: '七杀' });
    expect(result.evidence.join(' ')).toContain('时柱丙寅');
    expect(result.evidence.join(' ')).toContain('2026-12-12');
    expect(result.reading.conclusion).toEqual({
      verdict: result.verdict,
      suitable: result.suitable,
      avoid: result.avoid,
    });
  });

  it('does not collect or persist the unused gender parameter for a daily reading', () => {
    const result = baziDaily('2026-12-12', birth);
    expect(result.raw.input).toEqual(birth);
    expect(JSON.stringify(result)).not.toMatch(/gender|性别|男|女|顺排|逆排/);
    const legacyMale = { ...birth, gender: 'male' };
    const legacyFemale = { ...birth, gender: 'female' };
    expect(baziDaily('2026-12-12', legacyMale)).toEqual(baziDaily('2026-12-12', legacyFemale));
  });

  it('uses the actual birth hour in conclusions and advice, rather than only displaying it', () => {
    const morning = baziDaily('2026-12-12', birth);
    const noon = baziDaily('2026-12-12', { ...birth, time: '12:00' });
    expect(morning.raw.dailyComparison).toMatchObject({ hourGod: '食神' });
    expect(noon.raw.dailyComparison).toMatchObject({ hourGod: '七杀' });
    expect(morning.verdict).not.toBe(noon.verdict);
    expect(morning.suitable).not.toEqual(noon.suitable);
    expect(morning.avoid).not.toEqual(noon.avoid);
    expect(morning.boundary).toContain('本站');
    expect(morning.boundary).toContain('时干');
  });

  it('changes the daily relation and conclusion when the selected date changes', () => {
    const original = baziDaily('2026-12-12', birth);
    const later = baziDaily('2026-12-14', birth);
    expect(original.raw.dailyComparison).not.toEqual(later.raw.dailyComparison);
    expect(original.title).not.toBe(later.title);
    expect(original.verdict).not.toBe(later.verdict);
  });

  it('compares the daily branch against all four natal pillars and exposes the actual matches', () => {
    const result = baziDaily('2000-01-07', { ...birth, time: '12:00' });
    const comparison = result.raw.dailyComparison as { branchRelations: unknown[] };
    expect(comparison.branchRelations).toHaveLength(4);
    expect(comparison.branchRelations).toContainEqual(
      expect.objectContaining({ pillar: '日柱', relation: '同支' }),
    );
    expect(comparison.branchRelations).toContainEqual(
      expect.objectContaining({ pillar: '月柱', relation: '六合' }),
    );
    expect(comparison.branchRelations).toContainEqual(
      expect.objectContaining({ pillar: '时柱', relation: '六冲' }),
    );
    expect(result.evidence.join(' ')).toContain('子午六冲');
    expect(result.evidence.join(' ')).toContain('子丑六合');
  });

  it('honors the declared midnight convention at a 23:30 birth', () => {
    const one = baziDaily('2026-12-12', { ...birth, time: '23:30', daySect: 1 });
    const two = baziDaily('2026-12-12', { ...birth, time: '23:30', daySect: 2 });
    expect((one.raw.pillars as { name: string; ganzhi: string }[])[2].ganzhi).not.toBe(
      (two.raw.pillars as { name: string; ganzhi: string }[])[2].ganzhi,
    );
    expect(one.verdict).not.toBe(two.verdict);
    expect(one.contextLabel).toContain('23:00');
    expect(two.contextLabel).toContain('00:00');
  });

  it('uses only the actual canonical tarot cards and distinguishes their orientation', () => {
    const input = {
      question: '今天沟通什么要留意？',
      focus: 'relationships' as const,
      cards: [card('major-19')],
    };
    const upright = tarotDaily('2026-12-12', input);
    const reversed = tarotDaily('2026-12-12', { ...input, cards: [card('major-19', true)] });
    expect(upright.verdict).toBe(explainResult('tarot', input)?.conclusion?.verdict);
    expect(upright.verdict).not.toBe(reversed.verdict);
    expect(upright.raw).toMatchObject({ date: '2026-12-12', question: input.question, focus: input.focus });
    expect(upright.evidence.join(' ')).toContain('The Sun');
    expect(upright.boundary).toContain('提问范围');
    expect(upright.boundary).toContain('不按日期');
    const otherDate = tarotDaily('2026-12-13', input);
    expect(otherDate.verdict).toBe(upright.verdict);
    expect(otherDate.date).not.toBe(upright.date);
  });

  it('keeps the three-card action and thought position mapping', () => {
    const input = {
      question: '今天怎么安排？',
      focus: 'work' as const,
      cards: [card('major-0'), card('major-18', true), card('major-19')],
    };
    const result = tarotDaily('2026-12-12', input);
    expect(result.verdict).toBe(explainResult('tarot', { cards: [input.cards[2]] })?.conclusion?.verdict);
    expect(result.avoid).toEqual(explainResult('tarot', { cards: [input.cards[1]] })?.conclusion?.avoid);
    expect(result.evidence.join(' ')).toContain('位置：行动');
  });

  it('derives meihua from the two real numbers and the explicit selected day', () => {
    const input = { question: '今天谈这个安排如何？', upperSeed: 3, lowerSeed: 8 };
    const result = meihuaDaily('2000-01-07', input);
    const expected = meihua(3, 8);
    const selected = analyzeHexagram(expected.cast, '2000-01-07');
    expect(result.raw.original).toEqual(selected.original);
    expect(result.raw.cast).toEqual(selected.cast);
    expect(result.raw).toMatchObject({ day: selected.day, seeds: { upper: 3, lower: 8, moving: 11 } });
    expect(result.verdict).toBe(explainResult('meihua', { ...expected, ...selected })?.conclusion?.verdict);
    expect(result.evidence.join(' ')).toContain('3');
    expect(result.evidence.join(' ')).toContain('8');
    expect(result.evidence.join(' ')).toContain('2000-01-07');
    const later = meihuaDaily('2000-01-08', input);
    expect(later.raw.day).not.toBe(result.raw.day);
    expect(later.raw.original).toEqual(result.raw.original);
    expect(later.boundary).toContain('日期不改变报数卦');
  });

  it('changes the number-derived conclusion when the actual hexagram changes', () => {
    const first = meihuaDaily('2026-12-12', { question: '今天如何？', upperSeed: 1, lowerSeed: 1 });
    const second = meihuaDaily('2026-12-12', { question: '今天如何？', upperSeed: 8, lowerSeed: 8 });
    expect(first.raw.original).not.toEqual(second.raw.original);
    expect(first.verdict).not.toBe(second.verdict);
  });

  it('never consults the device clock while interpreting an explicitly selected day', () => {
    const input = { question: '今天如何？', upperSeed: 3, lowerSeed: 8 };
    const expected = meihuaDaily('2000-01-07', input);
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2201-01-01T00:00:00Z'));
      expect(meihuaDaily('2000-01-07', input)).toEqual(expected);
    } finally {
      vi.useRealTimers();
    }
  });

  it('validates the supported day, birth details, question, focus, cards and seeds before returning a reading', () => {
    for (const date of ['invalid', '2023-02-29', '1900-12-31', '2100-01-01']) {
      expect(() => baziDaily(date, birth)).toThrow();
      expect(() =>
        tarotDaily(date, { question: '今天如何？', focus: 'work', cards: [card('major-0')] }),
      ).toThrow();
      expect(() => meihuaDaily(date, { question: '今天如何？', upperSeed: 1, lowerSeed: 2 })).toThrow();
    }
    expect(() => baziDaily('1999-01-01', birth)).toThrow();
    expect(() => baziDaily('2026-12-12', { ...birth, time: '24:00' })).toThrow();
    expect(() => baziDaily('2026-12-12', { ...birth, daySect: 3 as 1 })).toThrow();
    for (const question of ['   ', '问'.repeat(501)]) {
      expect(() => tarotDaily('2026-12-12', { question, focus: 'work', cards: [card('major-0')] })).toThrow();
      expect(() => meihuaDaily('2026-12-12', { question, upperSeed: 1, lowerSeed: 2 })).toThrow();
    }
    expect(() =>
      tarotDaily('2026-12-12', {
        question: '今天如何？',
        focus: 'other' as 'work',
        cards: [card('major-0')],
      }),
    ).toThrow();
    expect(() =>
      tarotDaily('2026-12-12', {
        question: '今天如何？',
        focus: 'work',
        cards: [card('major-0'), card('major-0'), card('major-1')],
      }),
    ).toThrow();
    expect(() =>
      tarotDaily('2026-12-12', {
        question: '今天如何？',
        focus: 'work',
        cards: [{ ...card('major-0'), reversed: undefined as unknown as boolean }],
      }),
    ).toThrow();
    for (const seed of [0, -1, 1.5, NaN, Infinity, 1_000_000_001])
      expect(() =>
        meihuaDaily('2026-12-12', { question: '今天如何？', upperSeed: seed, lowerSeed: 2 }),
      ).toThrow();
  });

  it('isolates nested source and raw-symbol mutations from every future method reading', () => {
    const tarotInput = {
      question: '今天怎样沟通？',
      focus: 'relationships' as const,
      cards: [card('major-19')],
    };
    const tarotResult = tarotDaily('2026-12-12', tarotInput);
    const tarotBaseline = JSON.parse(JSON.stringify(tarotResult));
    const originalSource = tarotResult.reading.sources[0].url;
    const meihuaInput = { question: '今天怎样沟通？', upperSeed: 3, lowerSeed: 8 };
    const meihuaResult = meihuaDaily('2026-12-12', meihuaInput);
    const meihuaBaseline = JSON.parse(JSON.stringify(meihuaResult));
    const upper = (meihuaResult.raw.original as { upper: { bits: number[] } }).upper;
    const originalBit = upper.bits[0];
    try {
      tarotResult.reading.sources[0].url = 'javascript:alert(1)';
      upper.bits[0] = originalBit === 1 ? 0 : 1;
      expect(tarotDaily('2026-12-12', tarotInput)).toEqual(tarotBaseline);
      expect(meihuaDaily('2026-12-12', meihuaInput)).toEqual(meihuaBaseline);
    } finally {
      // Keep a failing implementation from contaminating unrelated tests.
      tarotResult.reading.sources[0].url = originalSource;
      upper.bits[0] = originalBit;
    }
  });

  it('returns independent data and works through the supported end date', () => {
    const input = { question: '今天怎么安排？', focus: 'work' as const, cards: [card('major-19')] };
    const first = tarotDaily('2099-12-31', input);
    const baseline = JSON.parse(JSON.stringify(first));
    first.suitable.push('改写');
    first.reading.conclusion!.avoid.push('改写');
    expect(tarotDaily('2099-12-31', input)).toEqual(baseline);
    expect(input.cards[0].id).toBe('major-19');
    expect(baziDaily('2099-12-31', birth).date).toBe('2099-12-31');
    expect(meihuaDaily('2099-12-31', { question: '今天如何？', upperSeed: 1, lowerSeed: 2 }).date).toBe(
      '2099-12-31',
    );
  });
});
