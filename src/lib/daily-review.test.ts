import { describe, expect, it } from 'vitest';
import { baziDaily, tarotDaily } from '../engine/method-daily';
import { TAROT_DECK } from '../engine/western';
import type { DayEntry } from './daily';
import { weeklyReview } from './daily-review';

const day = (date: string, patch: Partial<DayEntry> = {}): DayEntry => ({
  date,
  cardId: '',
  action: '',
  reflection: '',
  updatedAt: date + 'T12:00:00.000Z',
  ...patch,
});

describe('local weekly review', () => {
  it('summarizes only saved entries in the selected week through the current day', () => {
    const entries = [
      day('2026-12-07', {
        action: '完成一项计划',
        reading: {
          version: 'v1',
          birthDate: '2000-01-01',
          dayMaster: '甲',
          god: '比肩',
          title: '主题一',
          focus: 'work',
        },
      }),
      day('2026-12-09', {
        action: '核实安排',
        reflection: '已经确认',
        reading: {
          version: 'v1',
          birthDate: '2000-01-01',
          dayMaster: '甲',
          god: '比肩',
          title: '主题二',
          focus: 'relationships',
        },
      }),
      day('2026-12-06', { action: '上周行动', reflection: '上周回顾' }),
      day('2026-12-13', { action: '未来行动' }),
    ];

    expect(weeklyReview(entries, '2026-12-12', '2026-12-12')).toMatchObject({
      startDate: '2026-12-07',
      endDate: '2026-12-12',
      daysInPeriod: 6,
      recordedDays: 2,
      plannedActions: 2,
      writtenReflections: 1,
      focusCounts: [
        { focus: 'work', count: 1 },
        { focus: 'relationships', count: 1 },
      ],
    });
    expect(weeklyReview(entries, '2026-12-12', '2026-12-12').entries.map((entry) => entry.date)).toEqual([
      '2026-12-09',
      '2026-12-07',
    ]);
  });

  it('covers all seven days for a completed week and offers a grounded first reflection prompt', () => {
    const review = weeklyReview([day('2026-11-30', { action: '第一步' })], '2026-12-02', '2026-12-12');
    expect(review).toMatchObject({ startDate: '2026-11-30', endDate: '2026-12-06', daysInPeriod: 7 });
    expect(review.prompt).toContain('实际结果');
    expect(weeklyReview([], '2026-12-12', '2026-12-12').prompt).toContain('真实小事');
  });

  it('counts the current tarot focus including study and never falls back to an obsolete focus', () => {
    const legacyReading = {
      version: 'v1',
      birthDate: '2000-01-01',
      dayMaster: '甲',
      god: '比肩',
      title: '旧版主题',
      focus: 'money',
    };
    const entries = [
      day('2026-12-10', {
        reading: legacyReading,
        methodReading: tarotDaily('2026-12-10', {
          question: '今天学习上留意什么？',
          focus: 'study',
          cards: [{ ...TAROT_DECK[0], reversed: false }],
        }),
      }),
      day('2026-12-11', {
        reading: legacyReading,
        methodReading: baziDaily('2026-12-11', {
          date: '2000-01-07',
          time: '04:00',
          gender: 'male',
        }),
      }),
      day('2026-12-12', { reading: { ...legacyReading, focus: 'relationships' } }),
    ];
    expect(weeklyReview(entries, '2026-12-12', '2026-12-12').focusCounts).toEqual([
      { focus: 'relationships', count: 1 },
      { focus: 'study', count: 1 },
    ]);
  });
});
