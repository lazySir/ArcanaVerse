import { afterEach, describe, expect, it, vi } from 'vitest';
import { tarotDaily } from '../engine/method-daily';
import { TAROT_DECK } from '../engine/western';
import { DAILY_ENTRIES_KEY, emptyDay, type DayEntry } from './daily';
import { STORAGE_KEY, type SavedRecord } from './storage';
import { FEEDBACK_KEY, parseFeedback, readFeedbackFor, saveFeedback, type Feedback } from './month-review';

const date = '2026-12-08';
const stamp = '2026-12-08T09:00:00.000Z';
const record = (id: string, tool = 'tarot', data: unknown = {}, createdAt = stamp): SavedRecord => ({
  id,
  title: `探索 ${id}`,
  createdAt,
  tool,
  data,
});
const day = (patch: Partial<DayEntry> = {}): DayEntry => ({
  ...emptyDay(date),
  methodReading: tarotDaily(date, {
    question: '怎样开始读书？',
    focus: 'study',
    cards: [{ ...TAROT_DECK[0], reversed: true }],
  }),
  ...patch,
});
const draft = { rating: 'uncertain', followUp: '先核实一下', actionDone: false } as const;
const feedback: Feedback = { ...draft, target: 'record:r:1', updatedAt: stamp };

function storage(data: Record<string, string> = {}) {
  const values = new Map(Object.entries(data));
  const getItem = vi.fn((key: string) => values.get(key) ?? null);
  const setItem = vi.fn((key: string, raw: string) => {
    values.set(key, raw);
  });
  vi.stubGlobal('localStorage', { getItem, setItem });
  return { values, getItem, setItem };
}
afterEach(() => vi.unstubAllGlobals());

describe('feedback backup contract', () => {
  it('accepts a missing store, all four ratings and independent written or action-only feedback', () => {
    expect(parseFeedback(null)).toEqual([]);
    const items = ['helpful', 'partial', 'unhelpful', 'uncertain', null].map((rating, i) => ({
      ...feedback,
      rating,
      target: `record:r${i}`,
      followUp: '字'.repeat(2000),
    }));
    items.push({ ...feedback, target: 'record:action', rating: null, followUp: '', actionDone: true });
    expect(parseFeedback(JSON.stringify(items))).toEqual(items);
  });

  it('rejects the whole array on duplicates, unsafe targets, invalid dates, unknown fields and empty edits', () => {
    for (const raw of ['', '{oops', 'null', '{}', '[null]', JSON.stringify([feedback, feedback])])
      expect(() => parseFeedback(raw)).toThrow();
    for (const patch of [
      { target: 'record:' },
      { target: 'record:bad/id' },
      { target: `record:${'a'.repeat(201)}` },
      { target: 'draft:abc' },
      { target: 'day:2026-02-29', readingKey: '0'.repeat(16) },
      { target: `day:${date}` },
      { target: `day:${date}`, readingKey: 'bad' },
      { readingKey: '0'.repeat(16) },
      { updatedAt: '2026-02-30T00:00:00.000Z' },
      { updatedAt: 'now' },
      { rating: undefined },
      { rating: 'constructor' },
      { actionDone: 1 },
      { followUp: 4 },
      { followUp: '字'.repeat(2001) },
      { rating: null, followUp: '  ' },
      { extra: true },
    ]) {
      const raw = JSON.stringify([
        { ...feedback, target: 'record:good' },
        { ...feedback, ...patch },
      ]);
      expect(() => parseFeedback(raw), JSON.stringify(patch)).toThrow();
    }
  });

  it('bounds count and serialized length independently without silently evicting older items', () => {
    const full = Array.from({ length: 500 }, (_, i) => ({ ...feedback, target: `record:${i}` }));
    expect(parseFeedback(JSON.stringify(full))).toHaveLength(500);
    expect(() => parseFeedback(JSON.stringify([...full, feedback]))).toThrow();
    expect(() => parseFeedback(' '.repeat(1_200_000) + '[]')).toThrow();
    const { setItem } = storage({
      [STORAGE_KEY]: JSON.stringify([record('r:1')]),
      [FEEDBACK_KEY]: JSON.stringify(full),
    });
    expect(() => saveFeedback(feedback.target, draft, undefined)).toThrow();
    expect(() => saveFeedback('record:0', { ...draft, followUp: 'x'.repeat(2001) }, full[0])).toThrow();
    expect(setItem).not.toHaveBeenCalled();
  });
});

describe('guarded local feedback edits', () => {
  it('merges other targets, checks the edited version and removes exactly one item', () => {
    const other = { ...feedback, target: 'record:other' };
    const { values } = storage({
      [STORAGE_KEY]: JSON.stringify([record('r:1')]),
      [FEEDBACK_KEY]: JSON.stringify([other]),
    });
    const saved = saveFeedback(feedback.target, draft, undefined);
    expect(readFeedbackFor(feedback.target)).toMatchObject({ status: 'ok', saved });
    const change = saveFeedback(feedback.target, { ...draft, actionDone: true }, saved);
    expect(() => saveFeedback(feedback.target, null, saved)).toThrow();
    expect(() => saveFeedback(feedback.target, draft, undefined)).toThrow();
    expect(parseFeedback(values.get(FEEDBACK_KEY)!)).toContainEqual(change);
    values.delete(STORAGE_KEY);
    expect(() => saveFeedback(feedback.target, draft, change)).toThrow();
    saveFeedback(feedback.target, null, change);
    expect(parseFeedback(values.get(FEEDBACK_KEY)!)).toEqual([other]);
  });

  it('preserves the original raw store on read failure, late corruption, and quota failure', () => {
    const { values, getItem, setItem } = storage({ [STORAGE_KEY]: JSON.stringify([record('r:1')]) });
    expect(readFeedbackFor(feedback.target)).toMatchObject({ status: 'ok' });
    values.set(FEEDBACK_KEY, '{invalid');
    expect(readFeedbackFor(feedback.target)).toMatchObject({
      status: 'invalid',
      raw: '{invalid',
      key: FEEDBACK_KEY,
    });
    expect(() => saveFeedback(feedback.target, draft, undefined)).toThrow();
    expect(() => saveFeedback(feedback.target, null, feedback)).toThrow();
    getItem.mockImplementationOnce(() => {
      throw new Error('blocked');
    });
    expect(readFeedbackFor(feedback.target).status).toBe('unavailable');
    getItem.mockImplementationOnce(() => {
      throw new Error('blocked');
    });
    expect(() => saveFeedback(feedback.target, draft, undefined)).toThrow();
    expect(setItem).not.toHaveBeenCalled();
    values.set(FEEDBACK_KEY, '[]');
    setItem.mockImplementationOnce(() => {
      throw new Error('quota');
    });
    expect(() => saveFeedback(feedback.target, draft, undefined)).toThrow();
    expect(values.get(FEEDBACK_KEY)).toBe('[]');
  });

  it('binds to the saved daily reading, keeps journal edits, and refuses a stale or missing snapshot', () => {
    const target = `day:${date}`;
    const entry = day();
    const { values } = storage({ [DAILY_ENTRIES_KEY]: JSON.stringify([entry]) });
    const editor = readFeedbackFor(target);
    if (editor.status !== 'ok') throw new Error('Expected a saved daily record');
    const saved = saveFeedback(target, draft, undefined, editor.readingKey);
    expect(saved?.readingKey).toMatch(/^[a-f0-9]{16}$/);
    expect(parseFeedback(values.get(FEEDBACK_KEY)!)).toEqual([saved]);
    values.set(
      DAILY_ENTRIES_KEY,
      JSON.stringify([{ ...entry, action: '借书', reflection: '读过了', updatedAt: stamp }]),
    );
    expect(readFeedbackFor(target)).toMatchObject({ readingKey: editor.readingKey, saved });
    const replaced = day({
      methodReading: tarotDaily(date, {
        question: '怎样开始读书？',
        focus: 'study',
        cards: [{ ...TAROT_DECK[0], reversed: false }],
      }),
    });
    values.set(DAILY_ENTRIES_KEY, JSON.stringify([replaced]));
    const changed = readFeedbackFor(target);
    if (changed.status !== 'ok') throw new Error('Expected a replacement');
    expect(changed.readingKey).not.toBe(editor.readingKey);
    expect(() => saveFeedback(target, draft, saved, editor.readingKey)).toThrow();
    expect(() => saveFeedback(target, draft, saved, changed.readingKey)).toThrow();
    expect(parseFeedback(values.get(FEEDBACK_KEY)!)).toEqual([saved]);
    saveFeedback(target, null, saved);
    values.delete(DAILY_ENTRIES_KEY);
    expect(() => saveFeedback(target, draft, undefined, changed.readingKey)).toThrow();
  });
});
import { analyzeHexagram } from '../engine/divination';
import { baziDaily, meihuaDaily } from '../engine/method-daily';
import { DAILY_DRAFT_KEY } from './daily';
import { createDecision, DECISION_DRAFT_KEY, DECISION_KEY } from './decisions';
import { monthlyReview, readReviewData, type ReviewData } from './month-review';

const month = '2026-12';
function review(patch: Partial<ReviewData> = {}) {
  return monthlyReview({ records: [], days: [], decisions: [], feedback: [], ...patch }, month, '2026-12-14');
}

describe('month journal from saved sources', () => {
  it('uses the Shanghai save date and selected journal day, through today, irrespective of later edits', () => {
    const records = [
      record('r:1', 'dice', { focus: 'work' }, '2026-11-30T16:00:00Z'),
      record('before', 'bazi', {}, '2026-11-30T15:59:59Z'),
      record('late', 'bazi', {}, '2026-12-14T16:00:00Z'),
      record('latest', 'calendar', {}, '2026-12-14T23:59:59+08:00'),
    ];
    const days = [emptyDay('2026-12-15'), emptyDay(date), emptyDay('2026-11-30')];
    const result = review({
      records,
      days,
      feedback: [{ ...feedback, updatedAt: '2027-01-02T00:00:00.000Z' }],
    });
    expect(result.items.map((item) => [item.date, item.href])).toEqual([
      ['2026-12-14', '#/records?record=latest'],
      [date, `#/today?date=${date}`],
      ['2026-12-01', '#/records?record=r%3A1'],
    ]);
    expect(result).toMatchObject({
      recordCount: 2,
      dayCount: 1,
      feedbackCount: 1,
      ratings: { uncertain: 1 },
    });
    expect(result.focuses).toMatchObject([{ id: 'work', count: 1 }]);
    expect(records[0].id).toBe('r:1');
    const data = { records: [], days: [emptyDay('2024-02-29')], decisions: [], feedback: [] };
    expect(monthlyReview(data, '2024-02', date).dayCount).toBe(1);
    for (const invalid of ['2024-2', '2024-13', '2024-00', '1900-12', '2024-02-01'])
      expect(() => monthlyReview(data, invalid, date)).toThrow();
    expect(() => monthlyReview(data, month, '2026-02-30')).toThrow();
  });

  it('counts actual multi-card readings and each original hexagram once, without parsing titles or text', () => {
    const cards = TAROT_DECK.slice(0, 5).map((card, i) => ({ ...card, reversed: i === 1 || i === 3 }));
    const hex = analyzeHexagram([9, 7, 7, 7, 7, 7], date);
    const readings = review({
      records: [
        record('tarot', 'tarot', { cards, spreadId: 'two-path', focus: 'study', question: '收支和工作' }),
        record('cast1', 'iching', { ...hex, focus: 'money' }),
        record('cast2', 'liuyao', { ...hex, focus: 'work' }),
        record('other', 'other', { cards, original: hex.original, question: '学习', focus: 'constructor' }),
      ],
      days: [
        day(),
        day({
          date: '2026-12-09',
          methodReading: meihuaDaily('2026-12-09', {
            upperSeed: 1,
            lowerSeed: 1,
            question: '今天怎么安排？',
          }),
        }),
      ],
    });
    expect(readings.tools).toMatchObject([{ id: 'tarot', count: 2 }, {}, {}, {}, {}]);
    expect(readings.focuses).toMatchObject([{ id: 'study', count: 2 }, {}, {}]);
    expect(readings).toMatchObject({ upright: 3, reversed: 3, skipped: 0 });
    expect(readings.cards).toHaveLength(5);
    expect(readings.cards[0]).toMatchObject({
      id: cards[0].id,
      label: cards[0].name,
      count: 2,
      upright: 1,
      reversed: 1,
    });
    expect(readings.hexagrams).toMatchObject([{ label: '乾', count: 3 }]);
  });

  it('excludes ambiguous draws and invalid casts without losing the saved records', () => {
    const card = { ...TAROT_DECK[0], reversed: false };
    const records = [
      { cards: [TAROT_DECK[0]] },
      { cards: [{ ...card, reversed: 'false' }] },
      { cards: [{ id: 'constructor', reversed: true }] },
      { cards: [card, card, card] },
      { cards: [card], spreadId: 'action' },
      { cards: [null] },
      { cards: Array(100).fill(card) },
      null,
    ].map((data, i) => record(String(i), 'tarot', data));
    records.push(
      record('bad', 'meihua', { original: { name: '自造', number: -1 } }),
      record('conflict', 'iching', { original: { number: 2, name: '坤' }, cast: [7, 7, 7, 7, 7, 7] }),
    );
    expect(review({ records })).toMatchObject({
      cards: [],
      hexagrams: [],
      skipped: records.length,
      recordCount: records.length,
      upright: 0,
      reversed: 0,
    });
  });

  it('honors the current method over old fields, and recognizes the explicitly upright legacy daily card', () => {
    const legacy = {
      version: 'v1',
      birthDate: '2000-01-01',
      dayMaster: '甲',
      god: '比肩',
      title: '主题',
      focus: 'money',
    };
    const days = [
      day({ reading: legacy, cardId: TAROT_DECK[1].id }),
      day({
        date: '2026-12-09',
        reading: legacy,
        methodReading: baziDaily('2026-12-09', { date: '2000-01-07', time: '04:00' }),
      }),
      { ...emptyDay('2026-12-10'), reading: legacy, cardId: TAROT_DECK[2].id },
    ];
    const result = review({ days });
    expect(result).toMatchObject({ dayCount: 3, upright: 1, reversed: 1 });
    expect(result.cards.map((item) => item.id).sort()).toEqual(['major-0', 'major-2']);
    expect(result.focuses.map((item) => [item.id, item.count]).sort()).toEqual([
      ['money', 1],
      ['study', 1],
    ]);
  });

  it('keeps follow-up, checked action, daily plan and decision review as independent facts', () => {
    const days = [
      day({ action: '去图书馆' }),
      { ...emptyDay('2026-12-09'), action: ' 写邮件 ', reflection: '已寄出' },
    ];
    storage({ [DAILY_ENTRIES_KEY]: JSON.stringify(days) });
    const target = `day:${date}`;
    const editor = readFeedbackFor(target);
    if (editor.status !== 'ok') throw new Error('Missing day');
    const checked = saveFeedback(
      target,
      { rating: null, followUp: '  ', actionDone: true },
      undefined,
      editor.readingKey,
    )!;
    const note = {
      ...createDecision(),
      title: '去哪儿',
      createdAt: '2026-11-01T00:00:00Z',
      reviewDate: '2026-12-09',
    };
    const result = review({
      days,
      records: [record('r:1', 'calendar'), record('r:2', 'calendar')],
      feedback: [feedback, checked, { ...feedback, target: 'record:deleted' }],
      decisions: [
        note,
        { ...note, id: 'done', status: 'reviewed' },
        { ...note, id: 'other', reviewDate: '2027-01-01' },
        { ...note, id: 'new', reviewDate: '', createdAt: '2026-11-30T16:00:00Z' },
      ],
    });
    expect(result).toMatchObject({
      feedbackCount: 2,
      completedActions: 1,
      plannedActions: 2,
      reviewedDecisions: 1,
    });
    expect(result.pendingDecisions.map((item) => item.id)).toEqual([note.id, 'new']);
    expect(
      result.items
        .filter((item) => item.needsFollowUp)
        .map((item) => item.target)
        .sort(),
    ).toEqual([target, 'record:r:2']);
    expect(result.items.filter((item) => item.pendingAction).map((item) => item.date)).toEqual([
      '2026-12-09',
    ]);
    expect(result.detached.map((item) => item.target)).toEqual(['record:deleted']);
    const changed = review({ days: [emptyDay(date)], feedback: [checked] });
    expect(changed).toMatchObject({ feedbackCount: 0, completedActions: 0, detached: [checked] });
  });

  it('reads no draft keys and reports raw damage or denied access instead of invented zeros', () => {
    const note = { ...createDecision(), title: '决定', createdAt: stamp };
    const { values, getItem } = storage({
      [DAILY_DRAFT_KEY]: JSON.stringify([day()]),
      [DECISION_DRAFT_KEY]: JSON.stringify(note),
      [DAILY_ENTRIES_KEY]: JSON.stringify([emptyDay(date)]),
    });
    expect(readReviewData()).toMatchObject({
      status: 'ok',
      data: { days: [{ date }], decisions: [], feedback: [] },
    });
    expect(getItem).not.toHaveBeenCalledWith(DAILY_DRAFT_KEY);
    expect(getItem).not.toHaveBeenCalledWith(DECISION_DRAFT_KEY);
    for (const [key, raw] of [
      [DAILY_ENTRIES_KEY, ''],
      [DECISION_KEY, JSON.stringify([note, {}])],
      [DECISION_KEY, JSON.stringify([note, note])],
      [FEEDBACK_KEY, '[1]'],
      [STORAGE_KEY, '{bad'],
    ]) {
      values.set(key, raw);
      expect(readReviewData()).toEqual({ status: 'invalid', key, raw });
      values.delete(key);
    }
    getItem.mockImplementationOnce(() => {
      throw new Error('blocked');
    });
    expect(readReviewData().status).toBe('unavailable');
  });
});
