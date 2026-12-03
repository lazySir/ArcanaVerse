import { describe, it, expect } from 'vitest';
import { knowledgeEntries, sources } from './knowledge';
import { toolDefinitions } from './tools';
describe('verifiable knowledge catalogue', () => {
  it('retains every specifically requested field, not just the total count', () => {
    const expected = [
      'bazi',
      'ziwei',
      'ziping',
      'iching',
      'liuyao',
      'meihua',
      'qimen',
      'liuren',
      'taiyi',
      'naming',
      'zodiac',
      'physiognomy',
      'palm',
      'fengshui',
      'yangzhai',
      'yinzhai',
      'xuankong',
      'bazhai',
      'sanhe',
      'date-selection',
      'astrology',
      'natal',
      'transits',
      'synastry',
      'composite',
      'vedic',
      'tarot',
      'numerology',
      'kabbalah',
      'astro-dice',
      'runes',
      'crystals',
      'yin-yang',
      'five-elements',
      'stems-branches',
      'hetu-luoshu',
      'early-heaven',
      'later-heaven',
      'solar-terms',
      'double-hours',
      'ganzhi-calendar',
      'nayin',
      'wuyun-liuqi',
    ];
    expect(knowledgeEntries.map((e) => e.id).sort()).toEqual(expected.sort());
  });
  it('covers all43 requested knowledge fields in the original proportions', () => {
    expect(knowledgeEntries).toHaveLength(43);
    expect(knowledgeEntries.filter((e) => e.category === 'chinese')).toHaveLength(20);
    expect(knowledgeEntries.filter((e) => e.category === 'western')).toHaveLength(12);
    expect(knowledgeEntries.filter((e) => e.category === 'foundations')).toHaveLength(11);
  });
  it('has resolvable real-source identifiers for every entry', () => {
    const ids = new Set(sources.map((s) => s.id));
    expect(ids.size).toBe(sources.length);
    for (const e of knowledgeEntries) {
      expect(e.sourceIds.length, e.id).toBeGreaterThan(0);
      for (const id of e.sourceIds) expect(ids.has(id), `${e.id}: ${id}`).toBe(true);
      expect(e.body.length, e.id).toBeGreaterThanOrEqual(2);
    }
    for (const s of sources) expect(new URL(s.url).protocol, s.id).toBe('https:');
  });
  it('has unique IDs and a matching knowledge entry for each real tool', () => {
    expect(new Set(knowledgeEntries.map((e) => e.id)).size).toBe(43);
    expect(new Set(toolDefinitions.map((t) => t.id)).size).toBe(toolDefinitions.length);
    for (const tool of toolDefinitions)
      expect(
        knowledgeEntries.some((e) => e.id === tool.entry),
        tool.id,
      ).toBe(true);
  });
});
