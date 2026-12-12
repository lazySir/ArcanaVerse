import { describe, expect, it } from 'vitest';
import { parseRecordImport, planRecordImport } from './record-transfer';
import type { SavedRecord } from './storage';

function record(id: string, createdAt = '2026-12-12T08:00:00.000Z'): SavedRecord {
  return {
    id,
    title: '工作选择 · 乾为天',
    tool: 'iching',
    createdAt,
    data: {
      question: '接下来先核实什么？',
      cast: [9, 7, 7, 7, 7, 7],
      reading: { version: 'saved-reading-v1', title: '保存时的解读' },
      provenance: { ruleVersion: 'saved-rule-v1', sourceUrls: ['https://example.org/source'] },
    },
  };
}

describe('record backup import', () => {
  it('restores a single exported record without changing its saved interpretation or rules', () => {
    const saved = record('single-record');
    expect(parseRecordImport(JSON.stringify(saved))).toEqual([saved]);
  });

  it('restores every record from the existing version 1 export envelope', () => {
    const records = [record('first'), record('second', '2026-12-11T08:00:00Z')];
    expect(
      parseRecordImport(JSON.stringify({ version: 1, exportedAt: '2026-12-12T09:00:00Z', records })),
    ).toEqual(records);
  });

  it('validates the raw local record array, including an empty store, without dropping bad entries', () => {
    expect(parseRecordImport('[]')).toEqual([]);
    const saved = record('local-array');
    expect(parseRecordImport(JSON.stringify([saved]))).toEqual([saved]);
    expect(() => parseRecordImport(JSON.stringify([saved, { ...saved, createdAt: 'bad' }]))).toThrow(Error);
  });

  it('rejects the whole backup when even one record is damaged', () => {
    const saved = record('valid');
    for (const broken of [
      null,
      [],
      5,
      { ...saved, id: ' ' },
      { ...saved, id: '<script>' },
      { ...saved, createdAt: '2026-02-30T08:00:00Z' },
      { ...saved, createdAt: 'today' },
      { ...saved, tool: '' },
      { ...saved, title: 9 },
      { id: 'missing-data', title: '旧记录', tool: 'bazi', createdAt: saved.createdAt },
    ]) {
      expect(() => parseRecordImport(JSON.stringify({ version: 1, records: [saved, broken] }))).toThrow(
        Error,
      );
    }
  });

  it('rejects unknown versions and non-backup payloads instead of silently importing a subset', () => {
    for (const value of [
      '',
      '{bad',
      'null',
      '{}',
      JSON.stringify({ version: 2, records: [record('one')] }),
      JSON.stringify({ records: [record('one')] }),
    ]) {
      expect(() => parseRecordImport(value)).toThrow(Error);
    }
  });

  it('rejects files over the size or record limit before they can be written', () => {
    expect(() => parseRecordImport(' '.repeat(8_000_001))).toThrow(/过大|上限/);
    const records = Array.from({ length: 201 }, (_, index) => record(`record-${index}`));
    expect(() => parseRecordImport(JSON.stringify({ version: 1, records }))).toThrow(/200/);
  });

  it('rejects numeric overflow instead of converting a saved value into null on the next export', () => {
    const text = JSON.stringify(record('overflow')).replace('[9,7,7,7,7,7]', '[1e999,7,7,7,7,7]');
    expect(() => parseRecordImport(text)).toThrow(Error);
  });
});

describe('non-destructive record import planning', () => {
  it('adds new records in descending date order and leaves both input lists untouched', () => {
    const older = record('older', '2026-12-10T08:00:00Z');
    const newest = record('newest', '2026-12-12T08:00:00Z');
    const middle = record('middle', '2026-12-11T08:00:00Z');
    const current = [older];
    const incoming = [middle, newest];
    const plan = planRecordImport(current, incoming);
    expect(plan).toEqual({ records: [newest, middle, older], added: 2, duplicates: 0, conflicts: 0 });
    expect(current).toEqual([older]);
    expect(incoming).toEqual([middle, newest]);
  });

  it('recognizes identical records despite JSON object key order', () => {
    const saved = record('same');
    const reordered = {
      ...saved,
      data: {
        provenance: (saved.data as Record<string, unknown>).provenance,
        reading: (saved.data as Record<string, unknown>).reading,
        cast: [9, 7, 7, 7, 7, 7],
        question: '接下来先核实什么？',
      },
    };
    expect(planRecordImport([saved], [reordered])).toEqual({
      records: [saved],
      added: 0,
      duplicates: 1,
      conflicts: 0,
    });
  });

  it('keeps the local snapshot when the same ID has different contents', () => {
    const local = record('conflict');
    const imported = { ...local, data: { reading: { version: 'new-rule', title: '另一份解读' } } };
    expect(planRecordImport([local], [imported])).toEqual({
      records: [local],
      added: 0,
      duplicates: 0,
      conflicts: 1,
    });
  });

  it('handles repeated IDs inside an import without creating duplicate records', () => {
    const first = record('repeated');
    const conflicting = { ...first, title: '同 ID 的不同版本' };
    expect(planRecordImport([], [first, first, conflicting])).toEqual({
      records: [first],
      added: 1,
      duplicates: 1,
      conflicts: 1,
    });
  });

  it('rejects a merge beyond 200 instead of evicting existing records', () => {
    const current = Array.from({ length: 200 }, (_, index) => record(`local-${index}`));
    expect(() => planRecordImport(current, [record('new-one')])).toThrow(/200/);
    expect(current).toHaveLength(200);
    expect(planRecordImport(current, [current[0]]).records).toHaveLength(200);
  });

  it('preserves local-first order when saved timestamps are equal', () => {
    const first = record('first');
    const second = record('second');
    const third = record('third');
    expect(planRecordImport([first, second], [third]).records.map((item) => item.id)).toEqual([
      'first',
      'second',
      'third',
    ]);
  });

  it('refuses a merge larger than the existing storage reader can reopen', () => {
    const local = { ...record('large-local'), data: '本'.repeat(4_000_000) };
    const imported = { ...record('large-import'), data: '机'.repeat(4_000_000) };
    expect(() => planRecordImport([local], [imported])).toThrow(/过大|上限/);
  });
});
