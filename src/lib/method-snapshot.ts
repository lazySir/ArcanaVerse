import { validDailyDate } from './daily-date';
import type { MethodDailyReading } from '../engine/method-daily';
import type { Reading } from '../engine/interpretation';
import { getTarotSpread } from '../engine/tarot-spreads';
import { TAROT_DECK } from '../engine/western';

const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown, limit = 2400): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
const texts = (value: unknown, max = 32, limit = 2400): value is string[] =>
  Array.isArray(value) && value.length <= max && value.every((item) => text(item, limit));

function boundedTree(value: unknown): boolean {
  const pending: { value: unknown; depth: number }[] = [{ value, depth: 0 }];
  let nodes = 0;
  while (pending.length > 0) {
    const item = pending.pop()!;
    if (++nodes > 12_000 || item.depth > 32) return false;
    if (item.value !== null && typeof item.value === 'object') {
      for (const child of Object.values(item.value)) pending.push({ value: child, depth: item.depth + 1 });
    }
  }
  return true;
}

function tarotMetadata(raw: Record<string, unknown>, count: number): boolean {
  const hasMetadata = ['spreadId', 'spread', 'drawMode', 'allowReversed', 'options'].some(
    (key) => raw[key] !== undefined,
  );
  if (!hasMetadata) return [1, 3].includes(count);
  const spread = getTarotSpread(raw.spreadId, count);
  const snapshot = raw.spread;
  if (
    !spread ||
    !text(raw.spreadId, 40) ||
    !['random', 'manual'].includes(raw.drawMode as string) ||
    typeof raw.allowReversed !== 'boolean' ||
    !object(snapshot) ||
    snapshot.id !== spread.id ||
    !text(snapshot.label, 80) ||
    !text(snapshot.description, 1000) ||
    !Array.isArray(snapshot.positions) ||
    snapshot.positions.length !== count ||
    !snapshot.positions.every(
      (position) => object(position) && text(position.label, 80) && text(position.prompt, 1000),
    )
  )
    return false;
  if (spread.id === 'two-path')
    return object(raw.options) && text(raw.options.a, 80) && text(raw.options.b, 80);
  return raw.options === undefined;
}

/** Validate fields used by the result renderer, without recalculating old symbols. */
function renderableRaw(raw: Record<string, unknown>, method: string, date: string): boolean {
  if (method === 'bazi') {
    const input = raw.input;
    return (
      object(input) &&
      validDailyDate(input.date) &&
      (input.calendarInput === undefined
        ? input.date <= date
        : object(input.calendarInput) &&
          validDailyDate(input.calendarInput.date) &&
          input.calendarInput.date <= date &&
          text(input.calendarInput.time, 5) &&
          /^([01]\d|2[0-3]):[0-5]\d$/.test(input.calendarInput.time)) &&
      text(input.time, 5) &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(input.time) &&
      (input.gender === undefined || ['male', 'female'].includes(input.gender as string)) &&
      [1, 2].includes(input.daySect as number) &&
      raw.targetDate === date &&
      Array.isArray(raw.pillars) &&
      raw.pillars.length === 4 &&
      raw.pillars.every((pillar) => object(pillar) && text(pillar.name, 20) && text(pillar.ganzhi, 20)) &&
      object(raw.dailyCalendar) &&
      raw.dailyCalendar.date === date &&
      text(raw.dailyCalendar.dayGanzhi, 20)
    );
  }
  if (method === 'tarot') {
    return (
      raw.date === date &&
      text(raw.question, 500) &&
      ['work', 'relationships', 'money', 'study'].includes(raw.focus as string) &&
      Array.isArray(raw.cards) &&
      tarotMetadata(raw, raw.cards.length) &&
      new Set(raw.cards.map((card) => (object(card) ? card.id : null))).size === raw.cards.length &&
      raw.cards.every(
        (card) =>
          object(card) &&
          ['id', 'name', 'symbol', 'keyword'].every((key) => text(card[key], 300)) &&
          TAROT_DECK.some((known) => known.id === card.id) &&
          typeof card.reversed === 'boolean' &&
          (raw.allowReversed !== false || card.reversed === false),
      )
    );
  }
  const seeds = raw.seeds;
  return (
    raw.date === date &&
    text(raw.question, 500) &&
    object(raw.original) &&
    text(raw.original.name, 100) &&
    object(raw.changed) &&
    text(raw.changed.name, 100) &&
    Array.isArray(raw.moving) &&
    raw.moving.length === 1 &&
    raw.moving.every((line) => Number.isInteger(line) && line >= 1 && line <= 6) &&
    object(seeds) &&
    ['upper', 'lower'].every(
      (key) =>
        Number.isSafeInteger(seeds[key]) &&
        (seeds[key] as number) >= 1 &&
        (seeds[key] as number) <= 1_000_000_000,
    )
  );
}

function sourceUrl(value: unknown): boolean {
  if (value === '#/sources') return true;
  if (!text(value, 2000)) return false;
  try {
    return ['https:', 'http:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function savedReading(value: unknown, method: string): value is Reading {
  if (
    !object(value) ||
    value.toolId !== method ||
    !text(value.version, 200) ||
    !text(value.title, 300) ||
    !text(value.summary) ||
    !text(value.boundary, 6000) ||
    !texts(value.nextSteps) ||
    !Array.isArray(value.items) ||
    value.items.length > 64 ||
    !Array.isArray(value.sources) ||
    value.sources.length > 32
  )
    return false;
  if (
    value.conclusion !== undefined &&
    (!object(value.conclusion) ||
      !text(value.conclusion.verdict) ||
      !texts(value.conclusion.suitable, 12, 500) ||
      value.conclusion.suitable.length === 0 ||
      !texts(value.conclusion.avoid, 12, 500) ||
      value.conclusion.avoid.length === 0)
  )
    return false;
  if (
    !value.sources.every(
      (source) =>
        object(source) &&
        text(source.id, 200) &&
        text(source.title, 300) &&
        sourceUrl(source.url) &&
        text(source.scope),
    )
  )
    return false;
  const sourceIds = new Set(value.sources.map((source) => (source as { id: string }).id));
  return value.items.every(
    (item) =>
      object(item) &&
      text(item.id, 200) &&
      text(item.title, 300) &&
      text(item.explanation, 6000) &&
      texts(item.evidence) &&
      texts(item.sourceIds) &&
      item.sourceIds.every((id) => sourceIds.has(id)),
  );
}

/** Read the saved result without running today's rules over an older result. */
export function parseMethodSnapshot(value: unknown): MethodDailyReading | null {
  if (
    !object(value) ||
    !['bazi', 'tarot', 'meihua'].includes(value.method as string) ||
    !text(value.version, 200) ||
    !validDailyDate(value.date) ||
    !text(value.title, 300) ||
    !text(value.verdict) ||
    !texts(value.suitable, 12, 500) ||
    value.suitable.length === 0 ||
    !texts(value.avoid, 12, 500) ||
    value.avoid.length === 0 ||
    !texts(value.evidence) ||
    value.evidence.length === 0 ||
    !text(value.boundary, 6000) ||
    !text(value.contextLabel, 1200) ||
    !object(value.raw) ||
    !savedReading(value.reading, value.method as string)
  )
    return null;
  try {
    const serialized = JSON.stringify(value);
    if (serialized.length > 100_000) return null;
    // Clone the original snapshot so later form edits cannot alter a saved result.
    const clone = JSON.parse(serialized) as MethodDailyReading;
    if (!boundedTree(clone) || !renderableRaw(clone.raw, clone.method, clone.date)) return null;
    return {
      version: clone.version,
      method: clone.method,
      date: clone.date,
      title: clone.title,
      verdict: clone.verdict,
      suitable: clone.suitable,
      avoid: clone.avoid,
      evidence: clone.evidence,
      boundary: clone.boundary,
      contextLabel: clone.contextLabel,
      raw: clone.raw,
      reading: clone.reading,
    };
  } catch {
    return null;
  }
}
