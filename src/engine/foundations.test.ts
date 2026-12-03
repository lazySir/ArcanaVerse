import { describe, it, expect } from 'vitest';
import {
  cycleEntry,
  elementRelation,
  branchRelations,
  traditionalHour,
  annualCorrespondence,
  TRIGRAMS,
} from './foundations';
describe('foundation correspondences', () => {
  it('uses actual sexagenary pairs and repeats after sixty entries', () => {
    expect(cycleEntry(0)).toMatchObject({ ganzhi: '甲子', nayin: '海中金' });
    expect(cycleEntry(59)).toMatchObject({ ganzhi: '癸亥', nayin: '大海水' });
    expect(cycleEntry(60).ganzhi).toBe('甲子');
  });
  it('keeps generating and controlling directions distinct', () => {
    expect(elementRelation('木', '火')).toBe('我生');
    expect(elementRelation('木', '水')).toBe('生我');
    expect(elementRelation('木', '土')).toBe('我克');
    expect(elementRelation('木', '金')).toBe('克我');
  });
  it('separates traditional branch relations from compatibility scores', () => {
    expect(branchRelations('子', '午')).toContain('六冲');
    expect(branchRelations('子', '丑')).toContain('六合');
    expect(branchRelations('辰', '辰')).toContain('自刑');
    expect(branchRelations('寅', '申')).toContain('六冲');
  });
  it('maps double-hour boundary 23:00 to Zi', () => {
    expect(traditionalHour(22)).toBe('亥');
    expect(traditionalHour(23)).toBe('子');
    expect(traditionalHour(0)).toBe('子');
    expect(traditionalHour(1)).toBe('丑');
    expect(() => traditionalHour(24)).toThrow();
  });
  it('keeps the two trigram arrangements as permutations', () => {
    expect(TRIGRAMS).toHaveLength(8);
    expect(new Set(TRIGRAMS.map((t) => t.earlier))).toHaveProperty('size', 8);
    expect(new Set(TRIGRAMS.map((t) => t.later))).toHaveProperty('size', 8);
  });
  it('returns historical annual correspondence, not a diagnosis', () => {
    expect(annualCorrespondence('甲', '子')).toMatchObject({
      movement: '土',
      polarity: '太过',
      heaven: '少阴君火',
      earth: '阳明燥金',
    });
    expect(annualCorrespondence('乙', '丑').polarity).toBe('不及');
  });
});
