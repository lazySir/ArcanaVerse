import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { SnapshotView } from './SnapshotView';

describe('saved snapshot rendering', () => {
  it('preserves a literal name even when it is also a rule token', () => {
    const html = renderToStaticMarkup(
      createElement(SnapshotView, { data: { inputName: 'yang', normalizedName: 'YANG', dun: 'yang' } }),
    );
    expect(html).toContain('>yang</span>');
    expect(html).toContain('>YANG</span>');
    expect(html).toContain('>阳遁</span>');
    const reserved = renderToStaticMarkup(
      createElement(SnapshotView, { data: { inputName: 'constructor', mode: 'toString' } }),
    );
    expect(reserved).toContain('>constructor</span>');
    expect(reserved).toContain('>toString</span>');
  });

  it('preserves free text while translating named rule fields', () => {
    const html = renderToStaticMarkup(
      createElement(SnapshotView, {
        data: { question: 'none', note: 'manual', mode: 'manual', kind: 'expression', system: 'equal' },
      }),
    );
    expect(html).toContain('>none</span>');
    expect(html).toContain('>manual</span>');
    expect(html).toContain('>手动指定</span>');
    expect(html).toContain('>姓名命运数字</span>');
    expect(html).toContain('>等宫制</span>');
  });
});
