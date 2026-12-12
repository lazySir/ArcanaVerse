import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ResultReading, { isSavedReading } from './ResultReading';

const saved = {
  version: 'saved-rules-1',
  toolId: 'iching',
  title: '保存时的解读标题',
  summary: '这份解读保留保存时的文字。',
  items: [
    {
      id: 'original',
      title: '保存时的观察',
      explanation: '用保存时的规则解释原始结果。',
      evidence: ['原始卦象数据'],
      sourceIds: ['original-source'],
    },
  ],
  nextSteps: ['记录一次实际观察。'],
  boundary: '传统象征解释。',
  sources: [
    {
      id: 'original-source',
      title: '保存时的来源',
      url: 'https://ctext.org/book-of-changes',
      scope: '卦辞与爻辞',
    },
  ],
};

describe('saved result readings', () => {
  it('renders the saved interpretation and version even if raw data is unavailable', () => {
    const html = renderToStaticMarkup(
      createElement(ResultReading, { toolId: 'iching', data: null, savedReading: saved }),
    );
    expect(html).toContain('保存时的解读标题');
    expect(html).toContain('saved-rules-1');
    expect(html).toContain('保存时的来源');
    expect(isSavedReading(saved, 'iching')).toBe(true);
  });

  it('rejects mismatched tools, broken evidence, unknown references and unsafe source links', () => {
    expect(isSavedReading(saved, 'bazi')).toBe(false);
    expect(isSavedReading({ ...saved, items: [{ ...saved.items[0], evidence: [null] }] }, 'iching')).toBe(
      false,
    );
    expect(
      isSavedReading({ ...saved, items: [{ ...saved.items[0], sourceIds: ['missing-source'] }] }, 'iching'),
    ).toBe(false);
    expect(
      isSavedReading({ ...saved, sources: [{ ...saved.sources[0], url: 'javascript:alert(1)' }] }, 'iching'),
    ).toBe(false);
  });

  it('does not silently replace an invalid saved interpretation with current rules', () => {
    const html = renderToStaticMarkup(
      createElement(ResultReading, { toolId: 'iching', data: {}, savedReading: { version: 'broken' } }),
    );
    expect(html).toContain('保存的解读快照无法读取');
    expect(html).toContain('未按当前规则重新计算');
    expect(html).not.toContain('先读懂这次结果');
  });

  it('renders the exact saved conclusion and keeps its original interpretation below it', () => {
    const reading = {
      ...saved,
      conclusion: {
        verdict: '保存时的结论：先把手头的事情收好。',
        suitable: ['整理旧事', '联系熟人'],
        avoid: ['冲动答应', '赶着定论'],
      },
    };
    const html = renderToStaticMarkup(
      createElement(ResultReading, { toolId: 'iching', data: null, savedReading: reading }),
    );
    expect(isSavedReading(reading, 'iching')).toBe(true);
    expect(html).toContain('先说结论');
    expect(html).toContain('aria-label="本次宜忌"');
    expect(html).toContain('保存时的结论：先把手头的事情收好。');
    for (const text of [...reading.conclusion.suitable, ...reading.conclusion.avoid]) {
      expect(html).toContain(text);
    }
    expect(html).toContain(saved.title);
    expect(html).toContain(saved.summary);
    expect(html).toContain(saved.items[0].explanation);
    expect(html).toContain(saved.nextSteps[0]);
    expect(html.indexOf(reading.conclusion.verdict)).toBeLessThan(html.indexOf(saved.title));
  });

  it('keeps older snapshots without adding a conclusion from the current rules', () => {
    const html = renderToStaticMarkup(
      createElement(ResultReading, { toolId: 'iching', data: null, savedReading: saved }),
    );
    expect(isSavedReading(saved, 'iching')).toBe(true);
    expect(html).toContain('先读懂这次结果');
    expect(html).not.toContain('先说结论');
    expect(html).not.toContain('本次宜忌');
  });

  it('rejects malformed optional conclusions instead of rendering or replacing them', () => {
    const conclusion = { verdict: '先收尾再行动。', suitable: ['收尾'], avoid: ['冲动'] };
    const invalidConclusions: unknown[] = [
      null,
      undefined,
      '先收尾',
      [],
      {},
      { ...conclusion, verdict: '' },
      { ...conclusion, verdict: '  ' },
      { ...conclusion, verdict: 1 },
      { ...conclusion, suitable: [] },
      { ...conclusion, suitable: [''] },
      { ...conclusion, suitable: ['  '] },
      { ...conclusion, suitable: [null] },
      { ...conclusion, suitable: '收尾' },
      { ...conclusion, avoid: [] },
      { ...conclusion, avoid: [''] },
      { ...conclusion, avoid: [true] },
    ];
    for (const invalid of invalidConclusions) {
      const reading = { ...saved, conclusion: invalid };
      expect(isSavedReading(reading, 'iching')).toBe(false);
      const html = renderToStaticMarkup(
        createElement(ResultReading, { toolId: 'iching', data: {}, savedReading: reading }),
      );
      expect(html).toContain('保存的解读快照无法读取');
      expect(html).not.toContain('先说结论');
    }
  });
});
