import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildActionReview } from './action-review';
import { DAILY_DRAFT_KEY, DAILY_ENTRIES_KEY, emptyDay } from './daily';
import { createDecision, DECISION_DRAFT_KEY, DECISION_KEY } from './decisions';
import { FEEDBACK_KEY, readActionData, readingKeyFor, type Feedback } from './month-review';
import { STORAGE_KEY } from './storage';

const today = '2026-12-15';
const note = (id: string, reviewDate = today) => ({
  ...createDecision(),
  id,
  title: `问题 ${id}`,
  reviewDate,
  nextAction: '先联系场地',
});
const day = (date = today) => ({ ...emptyDay(date), action: '跑步十分钟' });
const feedback = (date: string, patch: Partial<Feedback> = {}): Feedback => ({
  target: `day:${date}`,
  updatedAt: '2026-12-15T02:00:00.000Z',
  actionDone: false,
  rating: null,
  followUp: '完成了',
  readingKey: readingKeyFor(day(date)),
  ...patch,
});
afterEach(() => vi.unstubAllGlobals());

describe('cross-month action review', () => {
  it('orders open items by calendar date, ignores completed notes and never moves undated notes into due', () => {
    const decisions = [
      note('later', '2027-01-01'),
      note('today'),
      note('old', '2025-12-31'),
      note('no-date', ''),
      { ...note('done'), status: 'reviewed' as const },
    ];
    const days = [day('2026-12-16'), day('2026-12-01')];
    const result = buildActionReview({ decisions, days, feedback: [] }, today);
    expect(result.due.map((item) => item.date)).toEqual(['2025-12-31', '2026-12-01', today]);
    expect(result.upcoming.map((item) => item.date)).toEqual(['2026-12-16', '2027-01-01']);
    expect(result.undated.map((item) => item.title)).toEqual(['问题 no-date']);
    expect(result.due[1].href).toBe('#/today?date=2026-12-01&review=1');
  });
  it('requires a real action, excludes written reflections and only honors feedback for the current reading', () => {
    const days = [
      { ...day('2026-12-01'), action: '  ' },
      { ...day('2026-12-02'), reflection: '做过了' },
      day('2026-12-03'),
      day('2026-12-04'),
      { ...day('2026-12-05'), reflection: '\n' },
    ];
    const responses = [
      feedback('2026-12-03'),
      feedback('2026-12-04', { readingKey: '0'.repeat(16), actionDone: true }),
      feedback('2026-12-05', { actionDone: true, followUp: '' }),
    ];
    expect(buildActionReview({ days, decisions: [], feedback: responses }, today).due).toMatchObject([
      { date: '2026-12-04', done: false },
      { date: '2026-12-05', done: true },
    ]);
  });
  it('keeps private text out of URLs and searches just titles, actions and dates', () => {
    const source = {
      decisions: [{ ...note('a&b# 1'), title: '选 Plan B', facts: '私人事实' }],
      days: [day('2026-12-06')],
      feedback: [],
    };
    const find = (q: string) => buildActionReview(source, today, q).due;
    expect(find('  plan b ')[0].href).toBe('#/decisions?note=a%26b%23%201&review=1');
    expect(find('联系场地')).toHaveLength(1);
    expect(find('私人事实')).toHaveLength(0);
    expect(find('12-06')).toHaveLength(1);
  });
  it('only reads saved entries, decisions and feedback, even when other collections are damaged', () => {
    const values: Record<string, string> = {
      [STORAGE_KEY]: 'bad',
      [DAILY_DRAFT_KEY]: 'bad',
      [DECISION_DRAFT_KEY]: 'bad',
    };
    const getItem = vi.fn((key: string) => values[key] ?? null);
    vi.stubGlobal('localStorage', { getItem });
    expect(readActionData()).toEqual({ status: 'ok', data: { decisions: [], days: [], feedback: [] } });
    expect(getItem.mock.calls.map(([key]) => key).sort()).toEqual(
      [DECISION_KEY, DAILY_ENTRIES_KEY, FEEDBACK_KEY].sort(),
    );
  });
  it.each([DAILY_ENTRIES_KEY, DECISION_KEY, FEEDBACK_KEY])(
    'distinguishes unreadable %s from an empty list',
    (key) => {
      vi.stubGlobal('localStorage', { getItem: (k: string) => (k === key ? 'bad' : null) });
      expect(readActionData()).toMatchObject({ status: 'invalid', key });
      vi.stubGlobal('localStorage', {
        getItem: (k: string) => {
          if (k === key) throw Error();
          return null;
        },
      });
      expect(readActionData()).toEqual({ status: 'unavailable', key });
    },
  );
});
