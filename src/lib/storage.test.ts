import { describe, it, expect } from 'vitest';
import { parseRecords, createRecord } from './storage';
describe('portable local records', () => {
  it('rejects malformed and oversized record formats', () => {
    expect(parseRecords('{bad')).toEqual([]);
    expect(parseRecords('{"x":2}')).toEqual([]);
    expect(parseRecords('[{"id":"x","title":4}]')).toEqual([]);
  });
  it('round trips complete results and retains rule metadata', () => {
    const record = createRecord('八字', 'bazi', { pillars: ['甲辰', '丙寅'], rule: 'midnight' });
    expect(parseRecords(JSON.stringify([record]))).toEqual([record]);
  });
  it('does not accept prototype-like fields as records', () => {
    expect(parseRecords('[null,3,"hello",{"__proto__":{}}]')).toEqual([]);
  });
});
