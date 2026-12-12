import { describe, expect, it } from 'vitest';
import { arrangeQimen, calculateQimen } from './qimen';

describe('时家转盘：原典排布实例', () => {
  it('matches 遁甲演义冬至例: 阳二局丙午时, 心符离九, 开使艮八', () => {
    // Original worked example (its historical date uses 超接, not modern 拆补):
    // https://www.shidianguji.com/zh/book/SK1616/chapter/1l9lopi0x6hpf
    const r = arrangeQimen('yang', 2, '丙午');
    expect(r.xun).toEqual({ head: '甲辰', hiddenStem: '壬', offset: 2 });
    expect(r.palaces.map((p) => p.earthStem)).toEqual(['乙', '戊', '己', '庚', '辛', '壬', '癸', '丁', '丙']);
    expect(r.chiefStar).toEqual({ name: '天心', originalPalace: 6, palace: 9 });
    expect(r.chiefDoor).toEqual({ name: '开门', originalPalace: 6, rawPalace: 8, palace: 8 });
    expect(r.palaces.find((p) => p.number === 9)).toMatchObject({
      stars: ['天心'],
      heavenStems: ['壬'],
      deity: '值符',
    });
    expect(r.palaces.find((p) => p.number === 8)?.door).toBe('开门');
    expect(r.palaces.find((p) => p.number === 2)).toMatchObject({
      stars: ['天蓬'],
      heavenStems: ['乙'],
      door: '杜门',
    });
    expect(r.palaces.find((p) => p.number === 7)).toMatchObject({
      stars: ['天任'],
      heavenStems: ['丁'],
      door: '景门',
    });
    expect(r.palaces.find((p) => p.number === 8)).toMatchObject({ stars: ['天英'], heavenStems: ['丙'] });
  });

  it('matches 遁甲演义夏至例: 阴三局丙申时, 英符中五寄坤, 景使兑七', () => {
    // https://www.shidianguji.com/zh/book/SK1616/chapter/1l9lopi0x6ucj
    const r = arrangeQimen('yin', 3, '丙申');
    expect(r.xun).toEqual({ head: '甲午', hiddenStem: '辛', offset: 2 });
    expect(r.palaces.map((p) => p.earthStem)).toEqual(['庚', '己', '戊', '乙', '丙', '丁', '癸', '壬', '辛']);
    expect(r.chiefStar).toEqual({ name: '天英', originalPalace: 9, palace: 2 });
    expect(r.chiefDoor).toEqual({ name: '景门', originalPalace: 9, rawPalace: 7, palace: 7 });
    expect(r.palaces.find((p) => p.number === 9)?.deity).toBe('腾蛇');
    expect(r.palaces.find((p) => p.number === 2)?.heavenStems).toEqual(['辛']);
    expect(r.palaces.find((p) => p.number === 7)).toMatchObject({
      stars: ['天芮', '天禽'],
      heavenStems: ['己', '丙'],
    });
    expect(r.palaces.find((p) => p.number === 1)).toMatchObject({ stars: ['天心'], heavenStems: ['丁'] });
    expect(r.palaces.find((p) => p.number === 9)).toMatchObject({ stars: ['天辅'], heavenStems: ['乙'] });
  });

  it('keeps the original middle-palace starting point when flying the chief door', () => {
    const r = arrangeQimen('yang', 5, '乙丑');
    expect(r.chiefStar).toEqual({ name: '天禽', originalPalace: 5, palace: 4 });
    expect(r.chiefDoor).toEqual({ name: '死门', originalPalace: 5, rawPalace: 6, palace: 6 });
    expect(r.palaces.find((p) => p.number === 4)).toMatchObject({
      stars: ['天芮', '天禽'],
      heavenStems: ['丁', '戊'],
    });
    expect(r.palaces.find((p) => p.number === 5)).toMatchObject({
      earthStem: '戊',
      stars: [],
      heavenStems: [],
      door: null,
      deity: null,
    });
  });

  it('counts through middle five before hosting a chief door there', () => {
    const r = arrangeQimen('yang', 1, '戊辰');
    expect(r.chiefDoor).toEqual({ name: '休门', originalPalace: 1, rawPalace: 5, palace: 2 });
  });

  it('uses the hidden stem for a Jia hour and preserves all nine star/sky stems', () => {
    const r = arrangeQimen('yang', 1, '甲子');
    expect(r.chiefStar).toMatchObject({ name: '天蓬', palace: 1 });
    expect(r.chiefDoor).toMatchObject({ name: '休门', palace: 1 });
    expect(r.palaces.find((p) => p.number === 2)).toMatchObject({
      stars: ['天芮', '天禽'],
      heavenStems: ['己', '壬'],
    });
    expect(r.palaces.flatMap((p) => p.stars)).toHaveLength(9);
    expect(new Set(r.palaces.flatMap((p) => p.heavenStems)).size).toBe(9);
  });

  it('preserves unique layers throughout all eighteen bureaus and sixty hours', () => {
    const stems = [...'甲乙丙丁戊己庚辛壬癸'];
    const branches = [...'子丑寅卯辰巳午未申酉戌亥'];
    for (const dun of ['yang', 'yin'] as const)
      for (let ju = 1; ju <= 9; ju++)
        for (let h = 0; h < 60; h++) {
          const r = arrangeQimen(dun, ju, stems[h % 10] + branches[h % 12]);
          expect(new Set(r.palaces.map((p) => p.earthStem)).size).toBe(9);
          expect(new Set(r.palaces.flatMap((p) => p.heavenStems)).size).toBe(9);
          expect(new Set(r.palaces.flatMap((p) => p.stars)).size).toBe(9);
          expect(new Set(r.palaces.flatMap((p) => (p.door ? [p.door] : []))).size).toBe(8);
          expect(new Set(r.palaces.flatMap((p) => (p.deity ? [p.deity] : []))).size).toBe(8);
          expect(r.palaces.find((p) => p.stars.includes('天芮'))?.stars).toEqual(['天芮', '天禽']);
        }
  });

  it('rejects impossible hours, missing manual bureaus and invalid directions', () => {
    expect(() => arrangeQimen('yang', 0, '甲子')).toThrow();
    expect(() => arrangeQimen('yin', 1.5, '甲子')).toThrow();
    expect(() => arrangeQimen('yang', 9, '甲丑')).toThrow();
    expect(() => arrangeQimen('invalid' as 'yang', 1, '甲子')).toThrow();
    expect(() =>
      calculateQimen({ date: '2026-12-03', time: '12:00', dayBoundary: 'midnight', juMode: 'manual' }),
    ).toThrow();
  });
});

describe('拆补日期定局：北京时间与换日边界', () => {
  it('switches bureau at the solar-term instant even within the same double hour', () => {
    // lunar-typescript 1.8.7: 夏至 2024-06-21 04:51:00 UTC+08.
    // 丙辰日符头甲寅 = 中元; 芒种中元阳三, 夏至中元阴三.
    const input = { date: '2024-06-21', dayBoundary: 'midnight', juMode: 'chaibu' } as const;
    const before = calculateQimen({ ...input, time: '04:50:59' });
    const after = calculateQimen({ ...input, time: '04:51:00' });
    expect(before.solarTerm.name).toBe('芒种');
    expect(after.solarTerm).toMatchObject({ name: '夏至', at: '2024-06-21 04:51:00' });
    expect(before.pillars.day).toBe('丙辰');
    expect(before.pillars.hour).toBe('庚寅');
    expect(after.pillars.hour).toBe(before.pillars.hour);
    expect(before.juDerivation).toMatchObject({
      fuTou: '甲寅',
      yuan: '中元',
      automaticDun: 'yang',
      automaticJu: 3,
    });
    expect(before.dun).toBe('yang');
    expect(after.dun).toBe('yin');
    expect(after.ju).toBe(3);
  });

  it('changes both day and hour stems at the selected 23:00 or 00:00 day boundary', () => {
    const input = { date: '2026-12-05', time: '23:00', juMode: 'chaibu' } as const;
    const midnight = calculateQimen({ ...input, dayBoundary: 'midnight' });
    const early = calculateQimen({ ...input, dayBoundary: 'zi-hour' });
    expect(midnight.pillars).toMatchObject({ day: '癸丑', hour: '壬子' });
    expect(midnight.juDerivation).toMatchObject({ fuTou: '己酉', yuan: '上元' });
    expect(midnight.ju).toBe(5);
    expect(early.pillars).toMatchObject({ day: '甲寅', hour: '甲子' });
    expect(early.juDerivation).toMatchObject({ fuTou: '甲寅', yuan: '中元' });
    expect(early.ju).toBe(8);
    const next = calculateQimen({ ...input, date: '2026-12-06', time: '00:00', dayBoundary: 'midnight' });
    expect(next.pillars.day).toBe(early.pillars.day);
    expect(next.pillars.hour).toBe(early.pillars.hour);
  });

  it('retains the actual current term across the year boundary and exposes manual override', () => {
    const auto = calculateQimen({
      date: '2026-01-01',
      time: '12:00',
      dayBoundary: 'midnight',
      juMode: 'chaibu',
    });
    expect(auto.solarTerm.name).toBe('冬至');
    expect(auto.dun).toBe('yang');
    const manual = calculateQimen({
      date: '2026-01-01',
      time: '12:00',
      dayBoundary: 'midnight',
      juMode: 'manual',
      dun: 'yin',
      ju: 9,
    });
    expect(manual.dun).toBe('yin');
    expect(manual.ju).toBe(9);
    expect(manual.juDerivation.automaticDun).toBe('yang');
    expect(manual.provenance.engines['lunar-typescript']).toBe('1.8.7');
    expect(manual.provenance.sourceUrls.length).toBeGreaterThan(3);
    expect(manual.provenance.timeZone).toBe('UTC+08:00');
  });

  it('rejects normalized invalid dates and times rather than silently changing them', () => {
    const valid = { date: '2024-02-29', time: '12:00', dayBoundary: 'midnight', juMode: 'chaibu' } as const;
    expect(() => calculateQimen(valid)).not.toThrow();
    for (const date of ['1900-01-01', '2100-01-01', '2023-02-29', '2024-04-31', '2024-13-01', '2024-1-01'])
      expect(() => calculateQimen({ ...valid, date })).toThrow();
    for (const time of ['24:00', '12:60', '0:00', '12:00:60', '12:00junk'])
      expect(() => calculateQimen({ ...valid, time })).toThrow();
    expect(() => calculateQimen({ ...valid, dayBoundary: 'unknown' as 'midnight' })).toThrow();
    expect(() => calculateQimen({ ...valid, juMode: 'unknown' as 'chaibu' })).toThrow();
  });
});
