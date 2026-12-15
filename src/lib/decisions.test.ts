import { describe, expect, it } from 'vitest';
import {
  createDecision,
  decisionChecklist,
  decisionVersion,
  parseDecisionDraft,
  decisionStoreNeedsRecovery,
  parseDecision,
  parseDecisions,
  validReviewDate,
} from './decisions';

describe('local decision notes', () => {
  it('keeps an exploration reference separate from facts and copies no interpretation', () => {
    const note = createDecision('iching', {
      id: 'record-1',
      title: '卦象观察',
      tool: 'iching',
      createdAt: '2026-12-12T00:00:00Z',
      data: { prediction: '不能导入为事实' },
    });
    expect(note.linkedRecord).toEqual({ id: 'record-1', title: '卦象观察', tool: 'iching' });
    expect(note.facts).toBe('');
    expect(note.options).toHaveLength(2);
    expect(JSON.stringify(note)).not.toContain('prediction');
  });
  it('allows incomplete named notes and restores empty-title drafts only as drafts', () => {
    const note = createDecision();
    expect(parseDecision(note)).toBeUndefined();
    expect(parseDecision(note, true)).toEqual(note);
    note.title = '是否试行新通勤方案？';
    expect(parseDecisions(JSON.stringify([note]))).toEqual([note]);
  });
  it('rejects malformed, oversized and impossible stored values', () => {
    const note = { ...createDecision(), title: '通勤' };
    for (const changed of [
      { status: 'approved' },
      { options: [] },
      { options: [{ name: 'A', costs: '', benefits: '' }] },
      { facts: 2 },
      { reviewDate: '2026-02-30' },
      { createdAt: 'not a date' },
      { linkedRecord: { id: 'r', title: 1, tool: 'x' } },
      { title: 'x'.repeat(161) },
    ]) {
      expect(parseDecision({ ...note, ...changed })).toBeUndefined();
    }
    expect(parseDecisions('{bad')).toEqual([]);
    expect(parseDecisions(JSON.stringify({ notes: [note] }))).toEqual([]);
    expect(parseDecisions('[null,7,"constructor",{}]')).toEqual([]);
    expect(parseDecisions('x'.repeat(4_000_001))).toEqual([]);
  });
  it('normalizes records to owned fields and caps the collection', () => {
    const note = { ...createDecision(), title: '通勤', extra: 'ignored' };
    const parsed = parseDecisions(
      JSON.stringify(Array.from({ length: 120 }, (_, index) => ({ ...note, id: String(index) }))),
    );
    expect(parsed).toHaveLength(100);
    expect(parsed[0]).not.toHaveProperty('extra');
  });
  it('checks content completeness without evaluating which option is better', () => {
    const note = createDecision();
    expect(decisionChecklist(note).every((item) => !item.done)).toBe(true);
    Object.assign(note, {
      title: '通勤',
      facts: '实测记录',
      unknowns: '雨天耗时',
      priorities: '稳定',
      nextAction: '周一实测',
      reviewDate: '2026-12-20',
      options: [
        { name: 'A', benefits: '可核对的收益', costs: '代价' },
        { name: 'B', benefits: '另一收益', costs: '另一代价' },
      ],
    });
    expect(decisionChecklist(note).every((item) => item.done)).toBe(true);
    expect(decisionChecklist(note).some((item) => 'score' in item)).toBe(false);
  });
  it('validates real calendar review dates including leap days', () => {
    expect(validReviewDate('')).toBe(true);
    expect(validReviewDate('2028-02-29')).toBe(true);
    expect(validReviewDate('2027-02-29')).toBe(false);
    expect(validReviewDate('2026-2-3')).toBe(false);
  });
  it('identifies partial or malformed stores before replacement, preserving a recovery copy', () => {
    const note = { ...createDecision(), title: '通勤' };
    expect(decisionStoreNeedsRecovery(null)).toBe(false);
    expect(decisionStoreNeedsRecovery('[]')).toBe(false);
    expect(decisionStoreNeedsRecovery(JSON.stringify([note]))).toBe(false);
    expect(decisionStoreNeedsRecovery(JSON.stringify([note, { title: 'damaged' }]))).toBe(true);
    expect(decisionStoreNeedsRecovery('{broken')).toBe(true);
  });
});

it('treats duplicate decision IDs as damage even when both versions have valid fields', () => {
  const note = { ...createDecision(), title: '比较两条路线' };
  expect(decisionStoreNeedsRecovery(JSON.stringify([note, { ...note, title: '第二份内容' }]))).toBe(true);
});
it('retains valid full-length record references through a decision round trip', () => {
  const record = {
    id: 'a'.repeat(200),
    title: '历史记录',
    tool: 'tarot',
    createdAt: '2026-12-14T00:00:00Z',
    data: {},
  };
  const note = { ...createDecision(record.tool, record), title: '回看旧记录' };
  expect(parseDecision(note)?.linkedRecord?.id).toBe(record.id);
});

it('keeps an edit tied to the saved content even with identical timestamps and reordered keys', () => {
  const note = { ...createDecision(), title: '选哪一条路线？' };
  const version = decisionVersion(note);
  const { title, ...rest } = note;
  expect(decisionVersion({ title, ...rest })).toBe(version);
  expect(decisionVersion({ ...note, status: 'reviewed' })).not.toBe(version);
  expect(parseDecisionDraft(JSON.stringify(note)).baseVersion).toBeUndefined();
  expect(parseDecisionDraft(JSON.stringify({ ...note, baseVersion: version }))).toEqual({
    note,
    baseVersion: version,
  });
  expect(() => parseDecisionDraft(JSON.stringify({ ...note, baseVersion: 'bad' }))).toThrow();
});
