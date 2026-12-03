import { describe, expect, it } from 'vitest';
import { ZHOUYI } from './zhouyi';
describe('public-domain Zhouyi corpus', () => {
  it('contains one judgment and six ordered line texts per hexagram', () => {
    expect(ZHOUYI).toHaveLength(64);
    for (const [i, entry] of ZHOUYI.entries()) {
      expect(entry.number).toBe(i + 1);
      expect(entry.judgment.length).toBeGreaterThan(4);
      expect(entry.lines).toHaveLength(6);
      expect(entry.lines[0]).toMatch(/^初[六九]/);
      expect(entry.lines[5]).toMatch(/^上[六九]/);
      expect([entry.judgment, ...entry.lines].join('')).not.toMatch(/\{\{|\}\}|<span|\[\[/);
    }
  });
  it('retains Qian/Kun special use texts and primary textual variants', () => {
    expect(ZHOUYI[0].lines[0]).toBe('初九：潛龍勿用。');
    expect(ZHOUYI[0].extra[0]).toContain('用九');
    expect(ZHOUYI[1].extra[0]).toContain('用六');
    expect(ZHOUYI[51].lines[2]).toContain('裂其夤');
    expect(ZHOUYI[63].lines[3]).toContain('三年有賞于大國');
  });
});
