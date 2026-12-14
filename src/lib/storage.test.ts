import { afterEach, describe, it, expect, vi } from 'vitest';
import {
  parseRecords,
  createRecord,
  readRecords,
  writeRecords,
  STORAGE_KEY,
  readBookmarks,
  setBookmark,
  BOOKMARK_KEY,
} from './storage';

afterEach(() => vi.unstubAllGlobals());

const saved = {
  id: 'saved-before',
  title: '原有探索',
  tool: 'tarot',
  createdAt: '2026-12-12T10:00:00Z',
  data: { cards: ['愚者'] },
};

describe('record storage integrity', () => {
  it.each([
    ['invalid JSON', '{damaged'],
    ['non-array JSON', '{"records":[]}'],
    ['partly invalid records', JSON.stringify([saved, { id: 'broken' }])],
    [
      'too many records',
      JSON.stringify(Array.from({ length: 201 }, (_, i) => ({ ...saved, id: `id-${i}` }))),
    ],
    ['oversized records', ' '.repeat(8_000_001)],
  ])('blocks writes without changing bytes when storage contains %s', (_label, raw) => {
    let stored = raw;
    const setItem = vi.fn((_key: string, value: string) => {
      stored = value;
    });
    vi.stubGlobal('localStorage', { getItem: () => stored, setItem });
    const result = readRecords();
    expect(result.status).toBe('invalid');
    expect(result.status === 'invalid' && result.raw === raw).toBe(true);
    expect(() => writeRecords([saved])).toThrow();
    expect(stored).toBe(raw);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('distinguishes missing records from unavailable storage and never writes after a read failure', () => {
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { getItem: () => null, setItem });
    expect(readRecords()).toMatchObject({ status: 'ok', records: [] });
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem,
    });
    expect(readRecords()).toEqual({ status: 'unavailable' });
    expect(() => writeRecords([saved])).toThrow();
    expect(setItem).not.toHaveBeenCalled();
  });

  it('refuses an oversized new collection instead of writing an unreadable store', () => {
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { getItem: () => '[]', setItem });
    expect(() => writeRecords([{ ...saved, data: 'x'.repeat(8_000_001) }])).toThrow();
    expect(setItem).not.toHaveBeenCalled();
  });

  it('writes a complete valid collection', () => {
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { getItem: () => '[]', setItem });
    writeRecords([saved]);
    expect(setItem).toHaveBeenCalledWith(STORAGE_KEY, JSON.stringify([saved]));
  });
});
describe('portable local records', () => {
  it('rejects malformed and oversized record formats', () => {
    expect(parseRecords('{bad').status).toBe('invalid');
    expect(parseRecords('{"x":2}').status).toBe('invalid');
    expect(parseRecords('[{"id":"x","title":4}]').status).toBe('invalid');
  });
  it('round trips complete results and retains rule metadata', () => {
    const record = createRecord('八字', 'bazi', { pillars: ['甲辰', '丙寅'], rule: 'midnight' });
    expect(parseRecords(JSON.stringify([record]))).toEqual({
      status: 'ok',
      records: [record],
      raw: JSON.stringify([record]),
    });
  });
  it('does not accept prototype-like fields as records', () => {
    expect(parseRecords('[null,3,"hello",{"__proto__":{}}]').status).toBe('invalid');
  });
});

describe('bookmark integrity', () => {
  it.each(['', '{broken', '["bazi",null]', '["ziwei","ziwei"]', '["invalid id"]', ' '.repeat(200001)])(
    'preserves a damaged collection (case %#)',
    (raw) => {
      const setItem = vi.fn();
      vi.stubGlobal('localStorage', { getItem: () => raw, setItem });
      expect(readBookmarks()).toEqual({ status: 'invalid', raw });
      expect(() => setBookmark('tarot', true)).toThrow();
      expect(setItem).not.toHaveBeenCalled();
    },
  );
  it('applies explicit add/remove intent to the latest list, including unknown historical IDs', () => {
    let raw: string | null = null;
    const setItem = vi.fn((key: string, value: string) => {
      expect(key).toBe(BOOKMARK_KEY);
      raw = value;
    });
    vi.stubGlobal('localStorage', { getItem: () => raw, setItem });
    expect(readBookmarks()).toEqual({ status: 'ok', bookmarks: [] });
    raw = '["old:entry","ziwei"]';
    expect(setBookmark('bazi', true)).toEqual(['old:entry', 'ziwei', 'bazi']);
    expect(setBookmark('bazi', true)).toEqual(['old:entry', 'ziwei', 'bazi']);
    expect(setBookmark('ziwei', false)).toEqual(['old:entry', 'bazi']);
    expect(setItem).toHaveBeenCalledTimes(2);
  });
  it('distinguishes blocked reads and refuses a change over the collection limit', () => {
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw Error('blocked');
      },
      setItem,
    });
    expect(readBookmarks()).toEqual({ status: 'unavailable' });
    expect(() => setBookmark('tarot', true)).toThrow();
    vi.stubGlobal('localStorage', {
      getItem: () => JSON.stringify(Array.from({ length: 1000 }, (_, i) => 'id' + i)),
      setItem,
    });
    expect(() => setBookmark('tarot', true)).toThrow();
    expect(setItem).not.toHaveBeenCalled();
  });
});
