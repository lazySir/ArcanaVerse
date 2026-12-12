import { describe, expect, it } from 'vitest';
import { knowledgeEntries } from './knowledge';
import { toolDefinitions } from './tools';
import {
  filterTools,
  modeLabels,
  parseToolFilters,
  purposeOptions,
  serializeToolFilters,
  toolGuidance,
} from './tool-guidance';

describe('purpose and input based tool selection', () => {
  it('covers every real tool with a readable outcome, limitations and a resolvable source', () => {
    expect(Object.keys(toolGuidance).sort()).toEqual(toolDefinitions.map((tool) => tool.id).sort());
    const purposes = purposeOptions.map((purpose) => purpose.id);
    for (const tool of toolDefinitions) {
      const guide = toolGuidance[tool.id];
      expect(modeLabels[guide.mode], tool.id).toBeTruthy();
      expect(guide.purposes.length, tool.id).toBeGreaterThan(0);
      for (const purpose of guide.purposes) expect(purposes).toContain(purpose);
      for (const field of ['inputs', 'outcome', 'use', 'boundary'] as const)
        expect(guide[field].length, tool.id + '.' + field).toBeGreaterThan(10);
      expect(
        knowledgeEntries.some((entry) => entry.id === tool.entry),
        tool.id,
      ).toBe(true);
    }
  });
  it('combines purpose, available inputs and search rather than silently dropping a condition', () => {
    const filtered = filterTools({ purpose: 'compare', withoutBirthData: true, query: '天体' });
    expect(filtered.map((tool) => tool.id)).toEqual(['astrology']);
    expect(filterTools({ purpose: 'reflection', query: '三牌' }).map((tool) => tool.id)).toEqual(['tarot']);
    expect(filterTools({ query: '  NUMEROLOGY  ' }).map((tool) => tool.id)).toEqual(['numerology', 'name']);
  });
  it('keeps time lookup independent from birth data and excludes tools requiring personal inputs', () => {
    const ids = filterTools({ withoutBirthData: true }).map((tool) => tool.id);
    expect(ids).toEqual(
      expect.arrayContaining(['calendar', 'time', 'iching', 'qimen', 'tarot', 'foundations', 'fengshui']),
    );
    for (const id of ['bazi', 'ziwei', 'natal', 'transit', 'synastry', 'composite', 'vedic', 'numerology'])
      expect(ids).not.toContain(id);
  });
  it('can return no matches and reset to the full catalogue without assigning a preference score', () => {
    expect(filterTools({ query: 'a tool that does not exist' })).toEqual([]);
    expect(filterTools()).toEqual(toolDefinitions);
    expect(toolGuidance.composite.boundary).toContain('不输出关系成败分数');
    expect(toolGuidance.iching.boundary).toContain('不提供事件概率');
  });
  it('round-trips shareable filter conditions including reserved characters and Chinese text', () => {
    const filters = { purpose: 'compare' as const, withoutBirthData: true, query: '日期 & 节气' };
    expect(parseToolFilters(serializeToolFilters(filters))).toEqual(filters);
    expect(serializeToolFilters({ purpose: 'all', withoutBirthData: false, query: '' })).toBe('');
  });
  it('handles unknown URL values and bounds search input without fabricating a matching purpose', () => {
    expect(parseToolFilters('purpose=unknown&noBirth=true&q=UTC')).toEqual({
      purpose: 'all',
      withoutBirthData: false,
      query: 'UTC',
    });
    expect(parseToolFilters('q=' + 'a'.repeat(1000)).query).toHaveLength(200);
  });
});
