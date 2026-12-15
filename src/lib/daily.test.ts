import { describe, expect, it } from 'vitest';
import { baziDaily, meihuaDaily, tarotDaily } from '../engine/method-daily';
import { TAROT_DECK } from '../engine/western';
import { emptyDay, parseDailyEntries, parseDayEntry, upsertDay, parseDailyDrafts, dayVersion } from './daily';
import { parseMethodSnapshot } from './method-snapshot';

const date = '2026-12-12';
const tarot = () =>
  tarotDaily(date, {
    question: '今天沟通时可以留意什么？',
    focus: 'relationships',
    cards: [{ ...TAROT_DECK[0], reversed: false }],
  });

describe('method daily snapshots', () => {
  it('restores declared five-card layouts, input source, options and original position labels', () => {
    const result = tarotDaily(date, {
      question: '今天如何安排两种做法？',
      focus: 'work',
      spreadId: 'two-path',
      drawMode: 'manual',
      allowReversed: false,
      optionA: '写一份计划',
      optionB: '找同事讨论',
      cards: TAROT_DECK.slice(0, 5).map((card) => ({ ...card, reversed: false })),
    });
    const spread = result.raw.spread as { positions: { label: string; prompt: string }[] };
    spread.positions[0].label = '保存时的旧版牌位名称';
    result.version = 'historical-tarot-layout';
    const restored = parseDailyEntries(JSON.stringify([{ ...emptyDay(date), methodReading: result }]));
    expect(restored[0].methodReading).toEqual(result);
    expect(restored[0].methodReading!.raw.options).toEqual({ a: '写一份计划', b: '找同事讨论' });
  });

  it('keeps metadata-free legacy tarot snapshots and rejects conflicting or incomplete new metadata', () => {
    const result = tarot();
    const legacy = structuredClone(result);
    for (const key of ['spreadId', 'spread', 'drawMode', 'allowReversed']) delete legacy.raw[key];
    expect(parseMethodSnapshot(legacy)).toEqual(legacy);
    for (const raw of [
      { ...result.raw, spreadId: 'unknown' },
      { ...result.raw, spreadId: 'action' },
      { ...result.raw, drawMode: 'inferred' },
      { ...result.raw, allowReversed: 'false' },
      { ...result.raw, spread: undefined },
      { ...result.raw, spread: { id: 'single', label: 'test', description: 'test', positions: [] } },
      { ...result.raw, options: { a: 'a', b: 'b' } },
    ])
      expect(parseMethodSnapshot({ ...result, raw })).toBeNull();
    const three = tarotDaily(date, {
      question: '今天如何？',
      focus: 'work',
      spreadId: 'action',
      cards: TAROT_DECK.slice(0, 3).map((card) => ({ ...card, reversed: false })),
    });
    const cards = three.raw.cards as { id: string; reversed: boolean }[];
    cards[1].id = cards[0].id;
    expect(parseMethodSnapshot(three)).toBeNull();
    const reversed = tarot();
    reversed.raw.allowReversed = false;
    (reversed.raw.cards as { reversed: boolean }[])[0].reversed = true;
    expect(parseMethodSnapshot(reversed)).toBeNull();
  });
  it('round trips each method with its actual inputs and original result', () => {
    const results = [
      baziDaily(date, { date: '2000-01-07', time: '08:30' }),
      tarot(),
      meihuaDaily(date, { question: '今天如何推进工作？', upperSeed: 7, lowerSeed: 12 }),
    ];
    for (const methodReading of results) {
      const entry = { ...emptyDay(date), methodReading };
      const restored = parseDailyEntries(JSON.stringify([entry]));
      expect(restored[0].methodReading).toEqual(methodReading);
    }
  });

  it('retains gender in historical bazi snapshots without adding it to new ones', () => {
    const current = baziDaily(date, { date: '2000-01-07', time: '08:30' });
    expect(current.raw.input).not.toHaveProperty('gender');
    const historical = structuredClone(current);
    historical.version = 'method-daily-2026.12.12-v2';
    historical.raw.input = { ...(historical.raw.input as object), gender: 'female' };
    historical.contextLabel = '2000-01-07 08:30 · 女 · 00:00换日 · 东八区';
    const raw = JSON.stringify([{ ...emptyDay(date), methodReading: historical }]);
    expect(parseDailyEntries(raw)[0].methodReading).toEqual(historical);
    historical.raw.input = { ...(historical.raw.input as object), gender: 'invalid' };
    expect(parseMethodSnapshot(historical)).toBeNull();
  });

  it('keeps legacy entries and readings without adding a new result', () => {
    const entry = {
      ...emptyDay(date),
      reading: {
        version: 'old-version',
        birthDate: '2000-01-07',
        dayMaster: '甲',
        god: '比肩',
        title: '保存时的旧主题',
        focus: 'work',
      },
    };
    expect(parseDayEntry(entry)).toEqual(entry);
    expect(parseDayEntry(emptyDay(date))?.methodReading).toBeUndefined();
  });

  it('rejects malformed or cross-date snapshots without replacing their raw storage', () => {
    const methodReading = tarot();
    expect(parseDayEntry({ ...emptyDay('2026-12-11'), methodReading })).toBeNull();
    expect(parseDayEntry({ ...emptyDay(date), methodReading: { ...methodReading, avoid: [] } })).toBeNull();
    const raw = JSON.stringify([{ ...emptyDay(date), methodReading: { ...methodReading, reading: null } }]);
    expect(() => parseDailyEntries(raw)).toThrow('原数据已保留');
    expect(raw).toContain('"reading":null');
  });

  it('preserves the snapshot version and copies arrays so later edits do not mutate it', () => {
    const result = tarot();
    result.version = 'historical-rule-version';
    const saved = parseMethodSnapshot(result)!;
    expect(saved.version).toBe('historical-rule-version');
    result.suitable[0] = '后来编辑的输入';
    result.reading.title = '后来编辑的解释';
    expect(saved.suitable[0]).not.toBe(result.suitable[0]);
    expect(saved.reading.title).not.toBe(result.reading.title);
  });

  it('rejects unsafe saved source links, unknown methods, and oversized payloads', () => {
    const result = tarot();
    result.reading.sources[0].url = 'javascript:alert(1)';
    expect(parseMethodSnapshot(result)).toBeNull();
    expect(parseMethodSnapshot({ ...tarot(), method: 'unknown' })).toBeNull();
    expect(parseMethodSnapshot({ ...tarot(), raw: { text: 'x'.repeat(100_001) } })).toBeNull();
  });

  it('stops before writing a collection that its reader would reject for size', () => {
    const result = tarot();
    result.raw.extra = 'x'.repeat(90_000);
    const entries = Array.from({ length: 6 }, (_, index) => {
      const day = '2026-12-' + String(index + 1).padStart(2, '0');
      return { ...emptyDay(day), methodReading: { ...result, date: day, raw: { ...result.raw, date: day } } };
    });
    expect(() => upsertDay(entries.slice(0, 5), entries[5])).toThrow('容量上限');
  });
  it('rejects malformed fields used by the renderer and deeply nested data', () => {
    const result = tarot();
    expect(parseMethodSnapshot({ ...result, raw: { ...result.raw, cards: [null] } })).toBeNull();
    expect(parseMethodSnapshot({ ...result, date: '2026-02-31' })).toBeNull();
    let nested: Record<string, unknown> = {};
    for (let depth = 0; depth < 40; depth++) nested = { child: nested };
    expect(parseMethodSnapshot({ ...result, raw: { ...result.raw, extra: nested } })).toBeNull();
    const bazi = baziDaily(date, { date: '2000-01-07', time: '08:30' });
    expect(
      parseMethodSnapshot({ ...bazi, raw: { ...bazi.raw, pillars: [{ name: { toString: null } }] } }),
    ).toBeNull();
    const meihua = meihuaDaily(date, { question: '今天的安排？', upperSeed: 7, lowerSeed: 12 });
    expect(
      parseMethodSnapshot({ ...meihua, raw: { ...meihua.raw, moving: [{ toString: null }] } }),
    ).toBeNull();
  });
});

it('distinguishes missing daily storage from a truncated string', () => {
  expect(parseDailyEntries(null)).toEqual([]);
  expect(() => parseDailyEntries('')).toThrow('原数据已保留');
});

it('round-trips the daily draft base separately from saved content and older drafts', () => {
  const day = { ...emptyDay(date), action: '确认行程', methodReading: undefined };
  const digest = dayVersion(day);
  expect(digest).toMatch(/^[0-9a-f]{16}$/);
  expect(dayVersion(parseDailyEntries(JSON.stringify([day]))[0])).toBe(digest);
  expect(dayVersion({ ...day, reflection: '已经联系' })).not.toBe(digest);
  expect(parseDailyDrafts(JSON.stringify([day]))[0]).not.toHaveProperty('baseVersion');
  const raw = JSON.stringify([{ ...day, baseVersion: digest }]);
  expect(parseDailyDrafts(raw)[0].baseVersion).toBe(digest);
  expect(parseDailyEntries(raw)[0]).not.toHaveProperty('baseVersion');
  expect(() => parseDailyDrafts(JSON.stringify([{ ...day, baseVersion: 'bad' }]))).toThrow();
});
