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
});
