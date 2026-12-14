import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { DayEntry } from '../lib/daily';
import type { SavedRecord } from '../lib/storage';
import { knowledgeEntries } from '../data/knowledge';
import { analyzeHexagram } from './divination';
import { explainResult, type Reading } from './interpretation';
import { tarotDaily } from './method-daily';
import { TAROT_DECK } from './western';
import {
  comparisonChoices,
  compareReadings,
  dailyExercise,
  guideAnswer,
  guideQuestions,
  isSavedReading,
} from './reading-guide';

const cast = (first: number) =>
  explainResult('iching', analyzeHexagram([first, 7, 7, 7, 7, 7], '2026-12-12'))!;
const current = cast(9);
const historical: Reading = {
  version: 'earlier-rules',
  toolId: 'iching',
  title: '原来保存的标题',
  summary: '当时的摘要',
  items: [{ id: 'main', title: '旧观察', explanation: '旧解释', evidence: ['旧依据'], sourceIds: ['book'] }],
  sources: [{ id: 'book', title: '旧版书目', url: '#/sources', scope: '当时的说明' }],
  nextSteps: ['旧版行动'],
  boundary: '仅限本次记录的范围。',
};
function record(id: string, reading: unknown, tool = 'iching'): SavedRecord {
  return {
    id,
    tool,
    title: '私人记录标题',
    createdAt: '2026-12-01T10:00:00Z',
    data: { reading, question: '私人问题', notes: '私人笔记' },
  };
}

describe('structured reading follow-ups', () => {
  it('offers distinct follow-ups and grounds why in the selected observation and its own sources', () => {
    expect(guideQuestions.map((q) => q.id)).toEqual([
      'why',
      'simple',
      'work',
      'relationships',
      'time',
      'compare',
    ]);
    const why = guideAnswer(current, 'why');
    expect(why.item?.id).toBe('main');
    expect(why.item?.evidence).toContain('乾：元亨。利貞。');
    expect(why.sources.map((source) => source.id)).toEqual(['zhouyi-1']);
    const moving = guideAnswer(current, 'why', 0);
    expect(moving.item?.id).toBe('moving');
    expect(moving.item?.evidence[0]).toContain('潛龍勿用');
    expect(guideAnswer(current, 'why', 99)).toEqual(why);
    expect(guideAnswer(historical, 'why').sources).toEqual(historical.sources);
  });

  it('reduces the actual conclusion to a single action and adapts it separately to work and conversation', () => {
    const simple = guideAnswer(current, 'simple');
    expect(simple.lead).toBe(current.conclusion!.verdict);
    expect(simple.steps).toEqual([current.conclusion!.suitable[0]]);
    const work = guideAnswer(current, 'work');
    const conversation = guideAnswer(current, 'relationships');
    expect(work.steps.join('')).toContain('完成');
    expect(conversation.steps.join('')).toContain('对方');
    for (const answer of [work, conversation]) {
      expect(answer.lead).toContain(current.conclusion!.suitable[0]);
      expect(answer.lead).not.toEqual(guideAnswer(cast(8), answer === work ? 'work' : 'relationships').lead);
    }
    expect(guideAnswer(historical, 'simple')).toMatchObject({
      lead: historical.summary,
      steps: ['旧版行动'],
    });
    const sparse = { ...historical, items: [], nextSteps: [], sources: [] };
    for (const { id } of guideQuestions) {
      if (id !== 'compare') expect(guideAnswer(sparse, id).lead.trim()).not.toBe('');
    }
  });

  it('keeps the saved time boundary, including for a manual tarot spread, without inventing a date', () => {
    const tarot = explainResult('tarot', {
      cards: TAROT_DECK.slice(0, 3),
      spreadId: 'action',
      drawMode: 'manual',
      focus: 'work',
    })!;
    expect(guideAnswer(tarot, 'why').item?.id).toBe('card-2');
    const timing = guideAnswer(tarot, 'time');
    expect(timing.lead).toContain('牌位');
    expect(timing.steps).toContain(tarot.boundary);
    expect(guideAnswer(historical, 'time').steps).toContain(historical.boundary);
    expect(guideAnswer(current, 'time').lead).toContain('爻位');
    expect(
      guideAnswer(
        { ...historical, toolId: 'bazi', items: [{ ...historical.items[0], id: 'daily-comparison' }] },
        'time',
      ).lead,
    ).toContain('当日');
  });
});

describe('explicit saved comparisons', () => {
  it('only accepts valid snapshots for this tool and never reads raw inputs to fill gaps', () => {
    const unsafe = { ...historical, sources: [{ ...historical.sources[0], url: 'javascript:void(0)' }] };
    const badReference = { ...historical, sources: [] };
    expect(isSavedReading(unsafe, 'iching')).toBe(false);
    const choices = comparisonChoices(
      current.toolId,
      [
        record('valid', historical),
        record('legacy', undefined),
        record('invalid', unsafe),
        record('broken', badReference),
        record('wrong', historical, 'tarot'),
        record('mismatch', { ...historical, toolId: 'tarot' }),
      ],
      [],
    );
    expect(choices).toHaveLength(1);
    expect(choices[0].reading).toBe(historical);
    expect(JSON.stringify(choices)).not.toContain('私人');
    expect(compareReadings(current, undefined)).toBeNull();
    expect(compareReadings(current, { ...historical, toolId: 'tarot' })).toBeNull();
  });

  it('preserves daily snapshots, disambiguates keys across collections and ignores days without readings', () => {
    const date = '2026-12-12';
    const daily = tarotDaily(date, {
      question: '私人问题',
      focus: 'work',
      cards: [{ ...TAROT_DECK[0], reversed: true }],
    });
    const entry: DayEntry = {
      date,
      action: '私人行动',
      reflection: '私人笔记',
      cardId: '',
      updatedAt: date + 'T02:00:00Z',
      methodReading: daily,
    };
    const choices = comparisonChoices(
      'tarot',
      [record(date, daily.reading, 'tarot')],
      [entry, { ...entry, methodReading: undefined }],
    );
    expect(choices).toHaveLength(2);
    expect(new Set(choices.map(({ id }) => id)).size).toBe(2);
    expect(choices[0].label).toContain(date);
    expect(choices[0].reading).toBe(daily.reading);
    expect(JSON.stringify(choices)).not.toContain('私人');
    expect(comparisonChoices('iching', [], [entry])).toEqual([]);
  });

  it('compares literal text, evidence and versions without altering or reinterpreting either snapshot', () => {
    const before = JSON.stringify([current, historical]);
    const diff = compareReadings(current, historical)!;
    expect(diff.versionChanged).toBe(true);
    expect(diff.previous).toMatchObject({ takeaway: historical.summary, action: '旧版行动' });
    expect(diff.current.takeaway).toBe(current.conclusion!.verdict);
    expect(diff.previous.evidence).toContain('旧依据');
    expect(diff.current.evidence).toContain('乾：元亨。利貞。');
    expect(diff.shared).toEqual([]);
    const same = compareReadings(current, structuredClone(current))!;
    expect(same.shared).toContain('乾：元亨。利貞。');
    expect(same.previous.evidence).toEqual([]);
    expect(same.versionChanged).toBe(false);
    expect(JSON.stringify([current, historical])).toBe(before);
  });
});

describe('daily learning', () => {
  it('rotates reproducibly across the five linked subjects, including month boundaries', () => {
    const days = Array.from({ length: 10 }, (_, i) =>
      new Date(Date.UTC(2026, 11, 28 + i)).toISOString().slice(0, 10),
    );
    const exercises = days.map(dailyExercise);
    expect(exercises).toEqual(days.map(dailyExercise));
    expect(new Set(exercises.map((e) => e.question)).size).toBe(10);
    expect(new Set(exercises.map((e) => e.topic))).toEqual(
      new Set(['bazi', 'ziwei', 'tarot', 'iching', 'astrology']),
    );
    for (const exercise of exercises) {
      expect(knowledgeEntries.some((entry) => entry.id === exercise.topic)).toBe(true);
      expect(new Set(exercise.choices).size).toBe(3);
      expect(exercise.choices).toContain(exercise.answer);
      expect(exercise.explanation.length).toBeGreaterThan(10);
    }
    expect(() => dailyExercise('2026-02-29')).toThrow();
  });
});

vi.mock('../components/ReportActions', () => ({
  ReportActions: ({ reading }: { reading: Reading }) =>
    createElement('button', null, `导出 ${reading.version}`),
}));

describe('reading and learning controls', () => {
  it('shows evidence by default and lets daily pages supply either control independently', async () => {
    const { default: ResultReading } = await import('../components/ResultReading');
    const render = (flags: { hideGuide?: boolean; hideActions?: boolean }) =>
      renderToStaticMarkup(
        createElement(ResultReading, { toolId: 'iching', savedReading: historical, data: null, ...flags }),
      );
    const full = render({});
    expect(full).toContain('旧依据');
    expect(full).toContain('aria-label="解读详略"');
    expect(full).toContain('专业');
    expect(full).toContain('精简');
    for (const question of guideQuestions) expect(full).toContain(question.label);
    expect(full).toContain('导出 earlier-rules');
    expect(render({ hideGuide: true })).not.toContain(guideQuestions[0].label);
    expect(render({ hideGuide: true })).toContain('导出 earlier-rules');
    expect(render({ hideActions: true })).not.toContain('导出 earlier-rules');
    expect(render({ hideActions: true })).toContain(guideQuestions[0].label);
    expect(render({ hideActions: true, hideGuide: true })).toContain('旧依据');
  });

  it('can mount the named guide without opening any local collections', async () => {
    const { ReadingGuide } = await import('../components/ReadingGuide');
    const read = vi.fn();
    vi.stubGlobal('localStorage', { getItem: read });
    try {
      const html = renderToStaticMarkup(createElement(ReadingGuide, { reading: historical }));
      expect(html).toContain('追问');
      expect(html).toContain('#/space/learn');
      expect(html).not.toContain('旧依据');
      expect(read).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('mounts below the parent heading and uses the existing library, workshop and bibliography', async () => {
    const { default: LearningRoom } = await import('../components/LearningRoom');
    const html = renderToStaticMarkup(createElement(LearningRoom));
    expect(html).not.toContain('<h1');
    for (const name of ['十神', '紫微', '塔罗', '周易', '占星', '每日一题']) expect(html).toContain(name);
    expect(html).toContain('#/library/bazi');
    expect(html).toContain('#/workshop/bazi');
    expect(html).toContain('《三命通会》');
    expect(html).toContain('比肩');
    expect(html).not.toContain('正确答案');
  });
});
