import { describe, expect, it, vi } from 'vitest';
import {
  readHexagram,
  analyzeHexagram,
  coinCast,
  meihua,
  meihuaTime,
  getCompass,
  flyingPeriod,
  mingGua,
  nameGrids,
  dateOfficers,
} from './divination';

describe('六十四卦：从初爻至上爻的真实卦序', () => {
  it('covers all binary patterns exactly once', () => {
    const ids = Array.from(
      { length: 64 },
      (_, mask) => readHexagram(Array.from({ length: 6 }, (_, bit) => (mask >> bit) & 1)).number,
    );
    expect([...ids].sort((a, b) => a - b)).toEqual(Array.from({ length: 64 }, (_, i) => i + 1));
  });
  it.each([
    [[1, 1, 1, 1, 1, 1], 1, '乾'],
    [[0, 0, 0, 0, 0, 0], 2, '坤'],
    [[1, 0, 0, 0, 1, 0], 3, '屯'],
    [[0, 1, 0, 1, 0, 1], 64, '未济'],
    [[1, 0, 1, 0, 1, 0], 63, '既济'],
    [[0, 0, 0, 1, 1, 1], 12, '否'],
  ])('maps %s to king Wen %s', (lines, number, name) => {
    expect(readHexagram(lines as number[])).toMatchObject({ number, name });
  });
  it('transforms only old yin/yang and builds the 2–4 / 3–5 mutual', () => {
    const result = analyzeHexagram([9, 7, 7, 7, 7, 7], '2026-12-03');
    expect(result.original.number).toBe(1);
    expect(result.changed.number).toBe(44);
    expect(result.mutual.number).toBe(1);
    expect(result.moving).toEqual([1]);
    expect(result.rows[0]).toMatchObject({ branch: '子', stem: '甲', relative: '子孙' });
    expect(result.rows[5]).toMatchObject({ branch: '戌', stem: '壬', isWorld: true });
    expect(result.rows[2].isResponse).toBe(true);
  });
  it('changes every moving line and recognises Kun palace', () => {
    const result = analyzeHexagram([6, 6, 6, 6, 6, 6], '2026-12-03');
    expect(result.changed.number).toBe(1);
    expect(result.palace).toMatchObject({ name: '坤', element: '土', stage: '本宫' });
    expect(result.rows[0]).toMatchObject({ stem: '乙', branch: '未', relative: '兄弟' });
  });
  it('finds Qian wandering/returning souls with their different world lines', () => {
    expect(analyzeHexagram([8, 8, 8, 7, 8, 7]).palace).toMatchObject({
      name: '乾',
      stage: '游魂',
      worldLine: 4,
    });
    expect(analyzeHexagram([7, 7, 7, 7, 8, 7]).palace).toMatchObject({
      name: '乾',
      stage: '归魂',
      worldLine: 3,
    });
  });
  it('constructs Zhun mutual as Bo, not by visual top-to-bottom order', () => {
    expect(analyzeHexagram([7, 8, 8, 8, 7, 8]).mutual.number).toBe(23);
  });
  it('assigns all 64 hexagrams to eight distinct palaces without omissions', () => {
    const counts: Record<string, number> = {};
    for (let mask = 0; mask < 64; mask++) {
      const result = analyzeHexagram(Array.from({ length: 6 }, (_, bit) => ((mask >> bit) & 1 ? 7 : 8)));
      counts[result.palace.name] = (counts[result.palace.name] ?? 0) + 1;
      expect(result.rows.filter((row) => row.isWorld)).toHaveLength(1);
      expect(result.rows.filter((row) => row.isResponse)).toHaveLength(1);
    }
    expect(counts).toEqual({ 坤: 8, 震: 8, 坎: 8, 兑: 8, 艮: 8, 离: 8, 巽: 8, 乾: 8 });
  });
  it('rejects malformed line arrays and impossible cast values', () => {
    expect(() => readHexagram([1, 0])).toThrow();
    expect(() => readHexagram([1, 1, 1, 1, 1, 2])).toThrow();
    expect(() => analyzeHexagram([5, 7, 7, 7, 7, 7])).toThrow();
    expect(() => analyzeHexagram([7, 7, 7, 7, 7, 7], '2026-02-30')).toThrow();
  });
  it('uses the actual local day when no cast date is supplied', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2030, 0, 2, 12, 0));
      expect(analyzeHexagram([7, 7, 7, 7, 7, 7]).date).toBe('2030-01-02');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('三钱法与梅花', () => {
  it('preserves the binomial three-coin outcomes 6/7/8/9', () => {
    const input = new Uint8Array([0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
    expect(coinCast(input)).toEqual([6, 7, 8, 9, 6, 9]);
    expect(() => coinCast(new Uint8Array(6))).toThrow();
  });
  it('takes a zero remainder as 8/6 and keeps upper/lower order', () => {
    const result = meihua(8, 1, 6);
    expect(result.original.number).toBe(11);
    expect(result.moving).toEqual([6]);
    expect(result.changed.number).toBe(26);
    expect(result.body.name).toBe('乾');
    expect(result.use.name).toBe('坤');
  });
  it('uses the seed sum when moving input is omitted', () => {
    expect(meihua(1, 8).moving).toEqual([3]);
    expect(meihua(1, 8).original.number).toBe(12);
    expect(() => meihua(-1, 8)).toThrow();
    expect(() => meihua(1.5, 8)).toThrow();
    expect(() => meihua(1, Number.MAX_SAFE_INTEGER)).toThrow();
  });
  it('reproduces the original plum-blossom example: Chen year twelfth month seventeenth day Shen hour', () => {
    const r = meihuaTime(5, 12, 17, 9);
    expect(r.original.number).toBe(49);
    expect(r.moving).toEqual([1]);
    expect(r.changed.number).toBe(31);
    expect(r.body.name).toBe('兑');
    expect(r.use.name).toBe('离');
    expect(() => meihuaTime(13, 1, 1, 1)).toThrow();
    expect(() => meihuaTime(1, 13, 1, 1)).toThrow();
    expect(() => meihuaTime(1, 1, 31, 1)).toThrow();
  });
});

describe('罗盘、命卦与洛书', () => {
  it.each([
    [0, '北', '子'],
    [7.499, '北', '子'],
    [7.5, '北', '癸'],
    [22.5, '东北', '丑'],
    [90, '东', '卯'],
    [180, '南', '午'],
    [270, '西', '酉'],
    [352.5, '北', '子'],
    [360, '北', '子'],
    [-15, '北', '壬'],
  ])('maps %s° with half-open sector boundaries', (angle, direction, mountain) => {
    expect(getCompass(angle)).toMatchObject({ direction, mountain });
  });
  it('rejects nonfinite angles', () => {
    expect(() => getCompass(NaN)).toThrow();
  });
  it('returns the period-nine forward base chart in south-up orientation', () => {
    expect(flyingPeriod(9).map((x) => x.star)).toEqual([8, 4, 6, 7, 9, 2, 3, 5, 1]);
    expect(flyingPeriod(5).map((x) => x.star)).toEqual([4, 9, 2, 3, 5, 7, 8, 1, 6]);
    expect(() => flyingPeriod(0)).toThrow();
  });
  it('handles traditional year boundary and central-five substitution', () => {
    expect(mingGua(1990, 'male', false)).toMatchObject({
      number: 1,
      name: '坎',
      group: '东四命',
      effectiveYear: 1990,
    });
    expect(mingGua(1990, 'female', false).number).toBe(8);
    expect(mingGua(2004, 'male', false).number).toBe(2);
    expect(mingGua(2004, 'female', false).number).toBe(1);
    expect(mingGua(1990, 'male', true).effectiveYear).toBe(1989);
    expect(() => mingGua(0, 'male', false)).toThrow();
  });
  it('matches the documented middle/lower/upper Yuan Jiazi starting palaces', () => {
    expect([mingGua(1924, 'male', false).number, mingGua(1924, 'female', false).number]).toEqual([4, 2]);
    expect([mingGua(1984, 'male', false).number, mingGua(1984, 'female', false).number]).toEqual([7, 8]);
    expect([mingGua(2044, 'male', false).raw, mingGua(2044, 'female', false).raw]).toEqual([1, 5]);
  });
});

describe('可复核姓名笔画与建除', () => {
  it('calculates single surname and double given name without character guessing', () => {
    const result = nameGrids([7], [8, 10]);
    expect(result.values).toEqual({ heaven: 8, person: 15, earth: 18, outer: 11, total: 25 });
    expect(result.talents.map((x) => x.element)).toEqual(['金', '土', '金']);
  });
  it('handles compound surname and single given name virtual-one rules', () => {
    expect(nameGrids([8, 15], [3]).values).toEqual({ heaven: 23, person: 18, earth: 4, outer: 9, total: 26 });
    expect(nameGrids([7], [8]).values).toEqual({ heaven: 8, person: 15, earth: 9, outer: 2, total: 15 });
    expect(() => nameGrids([0], [8])).toThrow();
    expect(() => nameGrids([8], [])).toThrow();
    expect(() => nameGrids([8, 9, 10], [8])).toThrow();
  });
  it('matches Kumazaki original printed page121 Hara Takashi diagram', () => {
    expect(nameGrids([10], [13]).values).toEqual({ heaven: 11, person: 23, earth: 14, outer: 2, total: 23 });
  });
  it('returns Jian for a day sharing the solar-month branch and changes next day', () => {
    const rows = dateOfficers('2026-12-01', 12);
    expect(rows).toHaveLength(12);
    for (const row of rows) {
      if (row.dayBranch === row.monthBranch) expect(row.officer).toBe('建');
      expect(['建', '除', '满', '平', '定', '执', '破', '危', '成', '收', '开', '闭']).toContain(row.officer);
    }
    expect(rows[0].date).toBe('2026-12-01');
    expect(rows[11].date).toBe('2026-12-12');
    expect(() => dateOfficers('2026-02-30', 1)).toThrow();
    expect(() => dateOfficers('2026-12-01', 0)).toThrow();
  });
});
