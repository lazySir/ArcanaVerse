import { describe, expect, it } from 'vitest';
import { expressionNumber } from './numerology';

describe('Expression / Destiny full-name letter sum', () => {
  it('reproduces the published Nicholas Evan Smith example, including every letter and reduction', () => {
    // Numerology.com, Your Expression Number: 75 -> 12 -> 3.
    // https://www.numerology.com/articles/your-numerology-chart/expression-number/
    const result = expressionNumber('Nicholas Evan Smith');
    expect(result.letters.map(({ letter }) => letter).join('')).toBe('NICHOLASEVANSMITH');
    expect(result.letters.map(({ value }) => value)).toEqual([
      5, 9, 3, 8, 6, 3, 1, 1, 5, 4, 1, 5, 1, 4, 9, 2, 8,
    ]);
    expect(result.total).toBe(75);
    expect(result.steps).toEqual([
      '5 + 9 + 3 + 8 + 6 + 3 + 1 + 1 + 5 + 4 + 1 + 5 + 1 + 4 + 9 + 2 + 8 = 75',
      '7 + 5 = 12',
      '1 + 2 = 3',
    ]);
    expect(result.value).toBe(3);
  });

  it('uses the complete A–Z 1–9 repeating table, with case-independent calculation', () => {
    const result = expressionNumber('abcdefghijklmnopqrstuvwxyz');
    expect(result.letters.map(({ value }) => value)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 1, 2, 3, 4, 5, 6, 7, 8, 9, 1, 2, 3, 4, 5, 6, 7, 8,
    ]);
    expect(result.total).toBe(126);
    expect(result.value).toBe(9);
  });

  it.each([
    ['BBG', 11, 2],
    ['VVVVF', 22, 4],
    ['IIIF', 33, 6],
    ['IIIB', 11, 2], // Total 29 reduces to the intermediate master number 11.
  ])('keeps master numbers only when enabled for %s', (name, kept, reduced) => {
    expect(expressionNumber(name, true).value).toBe(kept);
    expect(expressionNumber(name, false).value).toBe(reduced);
  });

  it('sums every letter before reduction, including when a name segment sums to a master number', () => {
    // BBG = 11, III = 27; all letters = 38 -> 11; separately reduced words = 11 + 9 = 20 -> 2.
    const result = expressionNumber('BBG III');
    expect(result.total).toBe(38);
    expect(result.steps.slice(1)).toEqual(['3 + 8 = 11']);
    expect(result.value).toBe(11);
  });

  it('retains the exact input and records permitted separators without adding them to the total', () => {
    const input = "  Anne-Marie O’Neil D'Arc ‘A’  ";
    const result = expressionNumber(input);
    expect(result.inputName).toBe(input);
    expect(result.normalizedName).toBe("ANNE-MARIE O’NEIL D'ARC ‘A’");
    expect(result.letters.map(({ letter }) => letter).join('')).toBe('ANNEMARIEONEILDARCA');
    expect(result.letters[0]).toEqual({ index: 2, letter: 'A', value: 1 });
    expect(result.ignoredSeparators.map(({ character }) => character).join('')).toBe("  - ’ ' ‘’  ");
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });

  it.each([
    '',
    '   ',
    "-’'‘",
    '王小明',
    'José',
    'A\u0301',
    'ß',
    'Ａ',
    'Alice2',
    'A.B',
    'A_B',
    'A/B',
    'A\nB',
    'A\tB',
    'A\u00a0B',
    'A–B',
    '😀',
  ])('rejects unsupported or empty input %j', (name) => {
    expect(() => expressionNumber(name)).toThrow();
  });

  it('accepts the documented input limit and rejects longer names without truncating', () => {
    expect(expressionNumber('A'.repeat(160)).letters).toHaveLength(160);
    expect(() => expressionNumber('A'.repeat(161))).toThrow(/160/);
  });

  it('preserves the chosen method, version, and source alongside the result', () => {
    const result = expressionNumber('Nicholas Evan Smith', false);
    expect(result).toMatchObject({
      kind: 'expression',
      keepMasters: false,
      algorithm: 'pythagorean-full-name-total',
      rulesVersion: 'numerology-expression-2026.12.03',
      source: 'https://www.numerology.com/articles/your-numerology-chart/expression-number/',
    });
  });
});
