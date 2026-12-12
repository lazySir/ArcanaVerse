import { describe, expect, it } from 'vitest';
import { explainResult, tenGodGuidance, READING_VERSION } from './interpretation';
import { HEXAGRAM_NOTES, TEN_GOD_GUIDANCE, MAJOR_STAR_GUIDANCE } from '../data/interpretation-content';
import { analyzeHexagram, readHexagram, dateOfficers, nameGrids, meihua, mingGua } from './divination';
import { calculateBazi, calculateCalendar, calculateZiwei } from './chinese';
import { calculateTime } from './time';
import { flyStars, eightMansions } from './fengshui';
import { calculateQimen } from './qimen';
import { TAROT_DECK, MINERALS, SEFIROT, RUNES, planetaryChart, findAspects, lifePath } from './western';
import { expressionNumber } from './numerology';
import { cycleEntry, annualCorrespondence } from './foundations';
import { ZHOUYI } from '../data/zhouyi';
import { getTarotSpread } from './tarot-spreads';

describe('source-bound local readings', () => {
  it('gives all 64 real hexagrams distinct text-grounded themes', () => {
    expect(HEXAGRAM_NOTES).toHaveLength(64);
    const themes = new Set<string>();
    for (let bits = 0; bits < 64; bits++) {
      const lines = Array.from({ length: 6 }, (_, i) => (bits >> i) & 1);
      const hex = readHexagram(lines);
      const result = explainResult(
        'iching',
        analyzeHexagram(
          lines.map((v) => (v ? 7 : 8)),
          '2026-12-12',
        ),
      )!;
      expect(result).not.toBeNull();
      expect(result.items.flatMap((x) => x.evidence)).toContain(ZHOUYI[hex.number - 1].judgment);
      expect(result.sources.find((x) => x.id === `zhouyi-${hex.number}`)?.url).toBe(
        ZHOUYI[hex.number - 1].source,
      );
      expect(result.items.find((x) => x.id === 'still')).toBeDefined();
      themes.add(result.title);
    }
    expect(themes.size).toBe(64);
  });
  it('prioritizes the real moving line and preserves its exact source', () => {
    const reading = explainResult('iching', analyzeHexagram([9, 7, 7, 7, 7, 7], '2026-12-12'))!;
    expect(reading.items[0].id).toBe('moving');
    expect(reading.items[0].evidence).toEqual([`第1爻：${ZHOUYI[0].lines[0]}`]);
    expect(reading.items.find((x) => x.id === 'changed')?.title).toContain('姤');
  });
  it('shows multiple moving lines without silently selecting an undeclared school', () => {
    const reading = explainResult('iching', analyzeHexagram([9, 9, 7, 7, 7, 7], '2026-12-12'))!;
    expect(reading.items[0].evidence).toHaveLength(2);
    expect(reading.items[0].explanation).toContain('不替你');
    expect(reading.boundary).toContain('未声明');
  });
  it('does not trust a mismatched hexagram label or invalid cast', () => {
    const good = analyzeHexagram([7, 7, 7, 7, 7, 7]);
    expect(explainResult('iching', { ...good, original: { ...good.original, number: 2 } })).toBeNull();
    expect(explainResult('iching', { ...good, cast: [99, 7, 7, 7, 7, 7] })).toBeNull();
  });
  it('reads actual bazi counts and month ten-god without prescribing missing elements', () => {
    const chart = calculateBazi({ date: '2000-08-16', time: '04:00', gender: 'male' });
    const reading = explainResult('bazi', chart)!;
    expect(reading.items[0].evidence).toContain(`日主：${chart.dayMaster}`);
    const element = reading.items.find((x) => x.id === 'elements')!;
    for (const [key, value] of Object.entries(chart.elementCounts))
      expect(element.evidence).toContain(`${key}：${value}`);
    expect(element.explanation).toContain('不是旺衰');
    const god = reading.items.find((x) => x.id === 'ten-god');
    expect(god?.evidence).toContain(`月干十神：${chart.pillars[1].stemGod}`);
  });
  it('keeps optional bazi model conditional and separates it from counts', () => {
    const chart = calculateBazi({
      date: '2000-08-16',
      time: '04:00',
      gender: 'male',
      analysisMode: 'seasonal',
    });
    const reading = explainResult('bazi', chart)!;
    expect(reading.items.find((x) => x.id === 'model')?.explanation).toContain('教学模型');
  });
  it('never substitutes another pillar when month ten-god is missing', () => {
    const chart = calculateBazi({ date: '2000-08-16', time: '04:00', gender: 'male' });
    const noMonthGod = {
      ...chart,
      pillars: chart.pillars.map((p, i) => (i === 1 ? { ...p, stemGod: '' } : p)),
    };
    expect(explainResult('bazi', noMonthGod)?.items.some((i) => i.id === 'ten-god')).toBe(false);
    const noPillar = { ...chart, pillars: chart.pillars.map((p, i) => (i === 2 ? {} : p)) };
    expect(explainResult('bazi', noPillar)).toBeNull();
  });
  it('explains Ziwei transformations that are actually placed in the chart', () => {
    const chart = calculateZiwei({
      date: '2000-08-16',
      time: '04:00',
      gender: 'male',
      targetDate: '2026-12-12',
    });
    const reading = explainResult('ziwei', chart)!;
    const transformations = reading.items.find((i) => i.id === 'mutagens')!;
    for (const m of chart.mutagens)
      expect(transformations.evidence).toContain(
        `${m.star}化${m.transformation.replace('化', '')} → ${m.palace}`,
      );
    expect(transformations.evidence).toHaveLength(4);
    expect(transformations.explanation).toContain('化忌');
    expect(reading.sources.some((s) => s.url.endsWith('/learn/mutagen'))).toBe(true);
  });
  it('changes Ziwei themes with real life-palace stars, covers all fourteen, and never invents a life palace', () => {
    const chart = calculateZiwei({
      date: '2000-08-16',
      time: '04:00',
      gender: 'male',
      targetDate: '2026-12-12',
    });
    expect(Object.keys(MAJOR_STAR_GUIDANCE)).toHaveLength(14);
    const themes = new Set<string>();
    for (const name of Object.keys(MAJOR_STAR_GUIDANCE)) {
      const changed = {
        ...chart,
        palaces: chart.palaces.map((p) =>
          p.name === '命宫' || p.name === '命' ? { ...p, majorStars: [{ name }] } : p,
        ),
      };
      const reading = explainResult('ziwei', changed)!;
      const star = reading.items.find((i) => i.id === 'major-stars')!;
      expect(star.evidence).toContain(`命宫实际主星：${name}`);
      expect(reading.nextSteps).toContain(MAJOR_STAR_GUIDANCE[name].action);
      expect(reading.sources.some((s) => s.url.endsWith('/learn/major-star'))).toBe(true);
      themes.add(star.explanation);
    }
    expect(themes.size).toBe(14);
    expect(
      explainResult('ziwei', { ...chart, palaces: chart.palaces.map((p) => ({ ...p, name: '未识别' })) }),
    ).toBeNull();
    const empty = {
      ...chart,
      palaces: chart.palaces.map((p) =>
        p.name === '命宫' || p.name === '命' ? { ...p, majorStars: [] } : p,
      ),
    };
    expect(explainResult('ziwei', empty)?.items.some((i) => i.id === 'major-stars')).toBe(false);
  });
  it('sorts aspects by real orb and keeps transit and composite mode boundaries visible', () => {
    const display = planetaryChart(new Date('2026-12-12T04:00:00Z'));
    const aspects = findAspects(display.positions);
    const reading = explainResult('transit', { mode: 'transit', display, aspects })!;
    const first = [...aspects].sort((a, b) => a.orb - b.orb)[0];
    expect(reading.items.find((x) => x.id === 'aspect')?.title).toContain(first.name);
    expect(reading.summary).toContain('行运时刻');
    expect(explainResult('composite', { mode: 'composite', display, aspects })?.summary).toContain('数学盘');
  });
  it('changes tarot explanation with card identity and orientation', () => {
    const a = explainResult('tarot', { cards: [{ ...TAROT_DECK[0], reversed: false }] })!;
    const b = explainResult('tarot', { cards: [{ ...TAROT_DECK[12], reversed: true }] })!;
    expect(a.title).not.toBe(b.title);
    expect(b.items[0].explanation).toContain('转向内在');
    expect(b.items[0].evidence).toContain('朝向：逆位');
    expect(a.sources.find((x) => x.id === 'waite')?.scope).toContain('现代原创');
    expect(explainResult('tarot', { cards: [{ id: 'invented' }] })).toBeNull();
  });
  it('uses declared three-card positions rather than inventing future events', () => {
    const reading = explainResult('tarot', {
      cards: TAROT_DECK.slice(0, 3).map((c) => ({ ...c, reversed: false })),
    })!;
    expect(reading.summary).toContain('不自动代表过去、现在、未来');
    expect(reading.items.map((x) => x.evidence[1])).toEqual(['位置：观察', '位置：思考', '位置：行动']);
  });
  it('organizes the same reading by a user-selected life context without interpreting free text', () => {
    const cards = [{ ...TAROT_DECK[0], reversed: false }];
    const general = explainResult('tarot', { cards, question: '用户自由填写的内容' })!;
    const work = explainResult('tarot', {
      cards,
      question: '用户自由填写的内容',
      focus: 'work',
    })!;
    const relationships = explainResult('tarot', { cards, focus: 'relationships' })!;

    expect(general.items.some((entry) => entry.id === 'user-focus')).toBe(false);
    expect(work.items.find((entry) => entry.id === 'user-focus')?.evidence).toContain(
      '关注角度：工作与学习（由你选择）',
    );
    expect(work.nextSteps[0]).not.toBe(relationships.nextSteps[0]);
    expect(work.items[0].evidence).toEqual(general.items[0].evidence);
    expect(work.items[0].title).toBe(general.items[0].title);
    expect(work.items.find((entry) => entry.id === 'user-focus')?.explanation).toContain('不会自动解析');
    expect(explainResult('tarot', { cards, focus: 'not-a-focus' })).toEqual(general);
  });
  it('can share all ten-god themes with daily guidance without prototype lookup', () => {
    for (const god of Object.keys(TEN_GOD_GUIDANCE))
      expect(tenGodGuidance(god)?.action.length).toBeGreaterThan(10);
    expect(tenGodGuidance('toString')).toBeUndefined();
    expect(tenGodGuidance('不存在')).toBeUndefined();
  });
  it('covers every tool using real engine output shapes', () => {
    const chart = planetaryChart(new Date('2026-12-12T04:00:00Z'));
    const gua = mingGua(2000, 'male', false),
      facing = flyStars(9, 180),
      cycle = cycleEntry(0);
    const fixtures: Record<string, unknown> = {
      bazi: calculateBazi({ date: '2000-08-16', time: '04:00', gender: 'male' }),
      ziwei: calculateZiwei({ date: '2000-08-16', time: '04:00', gender: 'male', targetDate: '2026-12-12' }),
      calendar: calculateCalendar({ date: '2026-12-12', time: '12:00' }),
      time: calculateTime({ date: '2026-12-12', time: '12:00', timeZone: 'Asia/Shanghai', longitude: 116.4 }),
      foundations: {
        topic: 'elements',
        element: '木',
        trigram: '乾',
        cycle,
        annual: annualCorrespondence(cycle.stem, cycle.branch),
        branches: { a: '子', b: '午' },
      },
      iching: analyzeHexagram([7, 7, 7, 7, 7, 7]),
      liuyao: analyzeHexagram([9, 7, 7, 7, 7, 7]),
      meihua: meihua(7, 5),
      fengshui: {
        chart: facing,
        gua,
        person: eightMansions(gua.number),
        house: eightMansions(facing.houseGua),
      },
      'date-selection': { rows: dateOfficers('2026-12-12', 2) },
      name: nameGrids([7], [8, 9]),
      qimen: calculateQimen({ date: '2026-12-12', time: '12:00', dayBoundary: 'midnight', juMode: 'chaibu' }),
      ...Object.fromEntries(
        ['astrology', 'natal', 'transit', 'synastry', 'composite', 'vedic'].map((mode) => [
          mode,
          { mode, display: chart, aspects: findAspects(chart.positions) },
        ]),
      ),
      tarot: { cards: [{ ...TAROT_DECK[0], reversed: false }] },
      numerology: lifePath('2000-08-16'),
      dice: { planet: '太阳', sign: '白羊座', house: 1 },
      runes: { runes: [RUNES[0]] },
      kabbalah: { concept: SEFIROT[0] },
      crystals: { mineral: MINERALS[0] },
    };
    expect(Object.keys(fixtures)).toHaveLength(24);
    for (const [tool, data] of Object.entries(fixtures)) {
      const reading = explainResult(tool, data);
      expect(reading, tool).not.toBeNull();
      expect(reading!.version).toBe(READING_VERSION);
      expect(reading!.summary.length, tool).toBeGreaterThan(15);
      expect(reading!.items.length, tool).toBeGreaterThan(0);
      expect(reading!.nextSteps.length, tool).toBeGreaterThan(0);
      for (const i of reading!.items) {
        expect(i.evidence.length, tool).toBeGreaterThan(0);
        for (const s of i.sourceIds)
          expect(
            reading!.sources.map((x) => x.id),
            tool,
          ).toContain(s);
      }
      expect(explainResult(tool, JSON.parse(JSON.stringify(data))), `${tool} saved JSON`).toEqual(reading);
      expect(JSON.stringify(reading), tool).not.toMatch(/undefined|NaN/);
    }
    expect(explainResult('numerology', expressionNumber('Nicholas Evan Smith'))?.title).toContain('数字3');
  });
  it('never manufactures a reading from missing or malformed results', () => {
    for (const bad of [null, undefined, [], '乾', {}, { title: '你好' }])
      for (const tool of ['iching', 'bazi', 'ziwei', 'natal', 'tarot', 'time'])
        expect(explainResult(tool, bad)).toBeNull();
    expect(explainResult('unknown', { dayMaster: '甲' })).toBeNull();
    expect(explainResult('numerology', { value: NaN, steps: ['x'] })).toBeNull();
    expect(explainResult('foundations', { topic: 'elements' })).toBeNull();
  });
});

describe('plain-language conclusions and suitable/avoid guidance', () => {
  it('reads actual declared relationship positions without guessing another person’s thoughts', () => {
    const cards = TAROT_DECK.slice(0, 3).map((card) => ({ ...card, reversed: false }));
    const reading = explainResult('tarot', {
      cards,
      spreadId: 'relationship',
      drawMode: 'manual',
      allowReversed: true,
    })!;
    expect(reading.items.slice(0, 3).map((entry) => entry.evidence[1])).toEqual([
      '位置：我的表达',
      '位置：需要核实',
      '位置：沟通行动',
    ]);
    expect(reading.items[1].explanation).toContain('不代表对方的真实想法');
    expect(reading.summary).toContain('关系沟通');
    expect(reading.boundary).toContain('沟通行动');
  });

  it('combines both declared cautions and the common next step in a five-card comparison', () => {
    const cards = [0, 18, 19, 12, 1].map((index) => ({ ...TAROT_DECK[index], reversed: false }));
    const reading = explainResult('tarot', {
      cards,
      spreadId: 'two-path',
      options: { a: '先写方案', b: '先开讨论会' },
    })!;
    const advice = (index: number) => explainResult('tarot', { cards: [cards[index]] })!.conclusion!;
    expect(reading.conclusion?.verdict).toBe(advice(4).verdict);
    expect(reading.conclusion?.suitable).toEqual(advice(4).suitable);
    expect(reading.conclusion?.avoid).toEqual([...new Set([...advice(1).avoid, ...advice(3).avoid])]);
    expect(reading.items[0].evidence).toContain('方案A：先写方案');
    expect(reading.items[2].evidence).toContain('方案B：先开讨论会');
    expect(reading.boundary).toContain('不比较胜负');
    expect(reading.items.slice(0, 5).map((entry) => entry.title.split('：')[0])).toEqual(
      getTarotSpread('two-path')!.positions.map((position) => position.label),
    );
  });

  it('rejects unknown layouts, conflicting metadata and duplicate real cards', () => {
    const cards = TAROT_DECK.slice(0, 3).map((card) => ({ ...card, reversed: false }));
    expect(explainResult('tarot', { cards, spreadId: 'missing' })).toBeNull();
    expect(explainResult('tarot', { cards, spreadId: 'single' })).toBeNull();
    expect(explainResult('tarot', { cards: [cards[0], cards[0], cards[2]] })).toBeNull();
    expect(explainResult('tarot', { cards, drawMode: 'unknown' })).toBeNull();
    expect(
      explainResult('tarot', { cards: [{ ...cards[0], reversed: true }], allowReversed: false }),
    ).toBeNull();
    expect(
      explainResult('tarot', {
        cards: [...cards, ...TAROT_DECK.slice(3, 5)],
        spreadId: 'two-path',
        options: { a: '', b: 'B' },
      }),
    ).toBeNull();
  });
  it('gives every real hexagram its own conclusion while preserving classical evidence', () => {
    const conclusions = new Set<string>();
    for (let bits = 0; bits < 64; bits++) {
      const cast = Array.from({ length: 6 }, (_, i) => ((bits >> i) & 1 ? 7 : 8));
      const data = analyzeHexagram(cast, '2026-12-12');
      const reading = explainResult('iching', data)!;
      expect(reading.conclusion?.suitable.length).toBeGreaterThan(0);
      expect(reading.conclusion?.avoid.length).toBeGreaterThan(0);
      expect(reading.items.flatMap((entry) => entry.evidence)).toContain(
        ZHOUYI[data.original.number - 1].judgment,
      );
      conclusions.add(reading.conclusion!.verdict);
    }
    expect(conclusions.size).toBe(64);
    const moving = analyzeHexagram([9, 7, 7, 7, 7, 7], '2026-12-12');
    for (const tool of ['iching', 'liuyao', 'meihua']) {
      const reading = explainResult(tool, moving)!;
      expect(reading.conclusion?.suitable).toContain('主动沟通');
      expect(reading.conclusion?.avoid).toContain('逞强包揽');
      expect(reading.items.find((entry) => entry.id === 'changed')?.title).toContain('姤');
      expect(reading.conclusion?.verdict).not.toMatch(/\d+天|必然|灾|破财/);
    }
    expect(explainResult('iching', analyzeHexagram([8, 8, 8, 8, 8, 8]))?.conclusion?.suitable).toContain(
      '配合分工',
    );
  });

  it('uses canonical tarot identity and distinguishes upright and reversed guidance for all 78 cards', () => {
    const verdicts = new Set<string>();
    for (const card of TAROT_DECK) {
      const upright = explainResult('tarot', { cards: [{ id: card.id, reversed: false }] })!;
      const reversed = explainResult('tarot', { cards: [{ id: card.id, reversed: true }] })!;
      expect(upright.conclusion, card.id).toBeDefined();
      expect(reversed.conclusion, card.id).toBeDefined();
      expect(upright.conclusion?.verdict, card.id).not.toBe(reversed.conclusion?.verdict);
      expect(upright.conclusion?.suitable.length, card.id).toBeGreaterThan(0);
      expect(reversed.conclusion?.avoid.length, card.id).toBeGreaterThan(0);
      expect(reversed.items[0].evidence).toContain('朝向：逆位');
      expect(JSON.stringify([upright, reversed]), card.id).not.toMatch(/undefined|NaN/);
      verdicts.add(upright.conclusion!.verdict);
    }
    expect(verdicts.size).toBe(78);
    const sun = explainResult('tarot', {
      cards: [{ id: 'major-19', name: '伪造牌名', keyword: '必定发财' }],
    })!;
    expect(sun.conclusion?.suitable).toContain('坦诚沟通');
    expect(sun.conclusion?.avoid).toContain('过度承诺');
    expect(JSON.stringify(sun)).not.toMatch(/伪造牌名|必定发财/);
    const moon = explainResult('tarot', { cards: [{ id: 'major-18' }] })!;
    expect(moon.conclusion?.avoid).toContain('过度揣测');
    expect(explainResult('tarot', { cards: [{ id: 'major-1' }, { id: 'major-2' }] })).toBeNull();
  });

  it('draws three-card action from the action position and caution from the thought position', () => {
    const cards = [
      { id: 'major-0', reversed: false },
      { id: 'major-18', reversed: true },
      { id: 'major-19', reversed: false },
    ];
    const reading = explainResult('tarot', { cards, focus: 'relationships' })!;
    const thought = explainResult('tarot', { cards: [cards[1]] })!;
    const action = explainResult('tarot', { cards: [cards[2]] })!;
    expect(reading.conclusion?.verdict).toBe(action.conclusion?.verdict);
    expect(reading.conclusion?.suitable).toEqual(action.conclusion?.suitable);
    expect(reading.conclusion?.avoid).toEqual(thought.conclusion?.avoid);
    expect(reading.items.slice(0, 3).map((entry) => entry.evidence[1])).toEqual([
      '位置：观察',
      '位置：思考',
      '位置：行动',
    ]);
    expect(reading.items.some((entry) => entry.id === 'user-focus')).toBe(true);
    expect(reading.boundary).toContain('结论与宜项取行动位，忌项取思考位');
    expect(reading.summary).toContain('不自动代表过去、现在、未来');
    expect(
      explainResult('tarot', { cards: JSON.parse(JSON.stringify(cards)), focus: 'relationships' }),
    ).toEqual(reading);
  });

  it('keeps bazi conclusions tied to the real month ten-god and does not invent a current period', () => {
    const chart = calculateBazi({ date: '2000-08-16', time: '04:00', gender: 'male' });
    for (const god of Object.keys(TEN_GOD_GUIDANCE)) {
      const data = {
        ...chart,
        pillars: chart.pillars.map((pillar, i) => (i === 1 ? { ...pillar, stemGod: god } : pillar)),
      };
      const reading = explainResult('bazi', data)!;
      expect(reading.conclusion?.verdict).toContain('这张盘的做事提醒');
      expect(reading.conclusion?.verdict).not.toMatch(/近期|这阵子|这段时间|这几天/);
      expect(reading.conclusion?.suitable.length).toBeGreaterThan(0);
      expect(reading.items.find((entry) => entry.id === 'ten-god')?.evidence).toContain(`月干十神：${god}`);
    }
    for (const god of ['', 'toString', '不存在']) {
      const data = {
        ...chart,
        pillars: chart.pillars.map((pillar, i) => (i === 1 ? { ...pillar, stemGod: god } : pillar)),
      };
      expect(explainResult('bazi', data)).not.toHaveProperty('conclusion');
    }
  });

  it('omits conclusions on other tools and keeps each returned reading independent', () => {
    const dice = explainResult('dice', { planet: '太阳', sign: '白羊座', house: 1 });
    expect(dice).not.toHaveProperty('conclusion');
    const cards = [{ id: 'major-19', reversed: false }];
    const first = explainResult('tarot', { cards })!;
    const saved = JSON.parse(JSON.stringify(first));
    expect(saved.conclusion).toEqual(first.conclusion);
    first.conclusion!.suitable.push('临时改动');
    first.conclusion!.avoid.length = 0;
    expect(explainResult('tarot', { cards })?.conclusion).toEqual(saved.conclusion);
    expect(first.version).toBe('arcanaverse-reading-2026-12-12-tarot-spreads-v3');
  });
});
