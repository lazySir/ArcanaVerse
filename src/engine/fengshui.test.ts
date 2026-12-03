import { describe, expect, it } from 'vitest';
import { eightMansions, flyStars } from './fengshui';

describe('沈氏玄空三元下卦与替卦', () => {
  it('reproduces the original second-period Qian sitting / Xun facing worked case', () => {
    const r = flyStars(2, 135);
    expect(r.mountain).toMatchObject({ center: 3, sourceMountain: '卯', forward: false });
    expect(r.facing).toMatchObject({ center: 1, sourceMountain: '子', forward: false });
    expect(r.cells.find((c) => c.direction === '西北')?.mountain).toBe(2);
    expect(r.cells.find((c) => c.direction === '东南')?.facing).toBe(2);
  });
  it('borrows period-nine Wu yin when five-yellow reaches the Zi mountain', () => {
    const r = flyStars(9, 180);
    expect(r.mountain).toMatchObject({ center: 5, sourceMountain: '午', forward: false, borrowed: true });
    expect(r.facing).toMatchObject({ center: 4, sourceMountain: '巽', forward: true });
    expect(r.cells.map((c) => c.mountain)).toEqual([6, 1, 8, 7, 5, 3, 2, 9, 4]);
    expect(r.cells.map((c) => c.facing)).toEqual([3, 8, 1, 2, 4, 6, 7, 9, 5]);
  });
  it('matches period-eight Zi-Wu replacement example: Xun replaces 4 by 6; Mao replaces 3 by 2', () => {
    const r = flyStars(8, 182, 'replacement');
    expect(r.mountain).toMatchObject({ originalCenter: 4, center: 6, sourceMountain: '巽', forward: true });
    expect(r.facing).toMatchObject({ originalCenter: 3, center: 2, sourceMountain: '卯', forward: false });
    expect(r.cells.every((c) => c.mountain + c.facing === 8 || c.mountain + c.facing === 17)).toBe(true);
  });
  it('derives yin-yang from the arriving star same yuan, rather than from the measured mountain', () => {
    const r = flyStars(2, 120);
    expect(r.yuan).toBe('地元');
    expect(r.mountain.sourceMountain).toBe('甲');
    expect(r.mountain.forward).toBe(true);
    expect(r.facing.sourceMountain).toBe('壬');
  });
  it('preserves permutations in all 216 basic charts', () => {
    for (let p = 1; p <= 9; p++)
      for (let a = 0; a < 360; a += 15) {
        const r = flyStars(p, a);
        expect(r.cells.map((c) => c.mountain).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        expect(r.cells.map((c) => c.facing).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      }
  });
  it('rejects invalid periods and bearings', () => {
    expect(() => flyStars(10, 0)).toThrow();
    expect(() => flyStars(9, Infinity)).toThrow();
  });
});

describe('大游年八方关系', () => {
  it('matches the Qian original rhyme in clockwise compass order', () => {
    expect(eightMansions(6).map((c) => c.relation)).toEqual([
      '六煞',
      '天医',
      '五鬼',
      '祸害',
      '绝命',
      '延年',
      '生气',
      '伏位',
    ]);
  });
  it('matches Kan and Xun published rhymes including own palace Fu Wei', () => {
    expect(eightMansions(1).map((c) => c.relation)).toEqual([
      '伏位',
      '五鬼',
      '天医',
      '生气',
      '延年',
      '绝命',
      '祸害',
      '六煞',
    ]);
    expect(eightMansions(4).find((c) => c.direction === '南')?.relation).toBe('天医');
    expect(eightMansions(4).find((c) => c.direction === '北')?.relation).toBe('生气');
  });
  it('has all eight relations for each usable gua and rejects central five', () => {
    for (const n of [1, 2, 3, 4, 6, 7, 8, 9])
      expect(new Set(eightMansions(n).map((c) => c.relation)).size).toBe(8);
    expect(() => eightMansions(5)).toThrow();
  });
});
