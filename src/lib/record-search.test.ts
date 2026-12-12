import { describe, expect, it } from 'vitest';
import type { SavedRecord } from './storage';
import { filterRecords, recordQuestion } from './record-search';

const records: SavedRecord[] = [
  {
    id: 'earlier',
    title: 'Project ORION',
    tool: 'tarot',
    createdAt: '2026-12-10T15:59:59.999Z',
    data: { question: '  如何安排项目下一步？  ', reading: { summary: '仅解释内容：海边旅行' } },
  },
  {
    id: 'midnight',
    title: 'Orion 的第一次探索',
    tool: 'tarot',
    createdAt: '2026-12-10T16:00:00.000Z',
    data: { question: '项目中的沟通如何改善？' },
  },
  {
    id: 'last-millisecond',
    title: '关系讨论',
    tool: 'iching',
    createdAt: '2026-12-11T15:59:59.999Z',
    data: { question: '先确认事实再行动', texts: { judgment: '仅原典内容：海边旅行' } },
  },
  {
    id: 'following-day',
    title: '周末计划',
    tool: 'tarot',
    createdAt: '2026-12-11T16:00:00.000Z',
    data: { question: '要去海边旅行吗？' },
  },
];

describe('saved exploration search', () => {
  it('combines title, tool title and original question terms without case sensitivity', () => {
    expect(filterRecords(records, { query: '  oRiOn   塔罗   沟通  ' }).map((record) => record.id)).toEqual([
      'midnight',
    ]);
  });

  it('does not search interpretation, classical text or nested questions', () => {
    const withNestedQuestion = [
      ...records,
      {
        id: 'nested',
        title: '另一次探索',
        tool: 'bazi',
        createdAt: '2026-12-12T02:00:00Z',
        data: { reading: { question: '海边旅行' } },
      },
    ];
    expect(filterRecords(withNestedQuestion, { query: '海边旅行' }).map((record) => record.id)).toEqual([
      'following-day',
    ]);
  });

  it('includes both edges of a selected East Eight date and filters exact tools', () => {
    expect(
      filterRecords(records, { fromDate: '2026-12-11', toDate: '2026-12-11', order: 'oldest' }).map(
        (record) => record.id,
      ),
    ).toEqual(['midnight', 'last-millisecond']);
    expect(
      filterRecords(records, {
        query: '项目',
        tool: 'tarot',
        fromDate: '2026-12-11',
        toDate: '2026-12-11',
      }).map((record) => record.id),
    ).toEqual(['midnight']);
  });

  it('supports open date ranges and yields no records for a reversed range', () => {
    expect(filterRecords(records, { fromDate: '2026-12-12' }).map((record) => record.id)).toEqual([
      'following-day',
    ]);
    expect(filterRecords(records, { toDate: '2026-12-10' }).map((record) => record.id)).toEqual(['earlier']);
    expect(filterRecords(records, { fromDate: '2026-12-12', toDate: '2026-12-10' })).toEqual([]);
  });

  it('sorts actual instants stably and leaves the input untouched', () => {
    const sameInstant = { ...records[0], id: 'same-instant', createdAt: '2026-12-10T23:59:59.999+08:00' };
    const input = Object.freeze([records[2], records[0], sameInstant, records[1]]);
    expect(filterRecords(input).map((record) => record.id)).toEqual([
      'last-millisecond',
      'midnight',
      'earlier',
      'same-instant',
    ]);
    expect(filterRecords(input, { order: 'oldest', tool: 'all' }).map((record) => record.id)).toEqual([
      'earlier',
      'same-instant',
      'midnight',
      'last-millisecond',
    ]);
    expect(input.map((record) => record.id)).toEqual([
      'last-millisecond',
      'earlier',
      'same-instant',
      'midnight',
    ]);
  });

  it('finds an unknown tool by its retained id', () => {
    const unknown = { ...records[0], id: 'legacy-tool', title: '旧记录', tool: 'CUSTOM-TOOL' };
    expect(filterRecords([unknown], { query: 'custom-tool', tool: 'CUSTOM-TOOL' })).toEqual([unknown]);
    expect(filterRecords([unknown], { tool: 'tarot' })).toEqual([]);
  });

  it('reads only a direct string question and trims it for display', () => {
    expect(recordQuestion(records[0])).toBe('如何安排项目下一步？');
    for (const data of [null, [], 8, { question: 8 }, { nested: { question: 'hidden' } }]) {
      expect(recordQuestion({ ...records[0], data })).toBe('');
    }
  });
});
