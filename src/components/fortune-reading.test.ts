import { Children, createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { FortuneReading as FortuneReadingData } from '../engine/fortune';
import FortuneReading from './FortuneReading';

const reading: FortuneReadingData = {
  version: 'fortune-test-v1',
  date: '2026-12-12',
  birthDate: '1994-06-02',
  headline: '先把手头的事收好，机会会跟着清楚起来。',
  verdict: '眼下适合把旧事收尾，留意熟人带来的消息。',
  suitable: ['整理待办', '主动联系熟人'],
  avoid: ['临时加码', '冲动花费'],
  domains: {
    work: '先处理搁置的工作。',
    relationships: '留一点时间给熟人。',
    money: '付款前确认实际需要。',
  },
  upcoming: [
    {
      date: '2026-12-14',
      title: '旧消息可能有回音',
      detail: '查看之前未跟进的对话。',
      god: '正印',
      evidence: '测试流日依据。',
    },
  ],
  evidence: ['测试今日依据。'],
  periodEnd: '2026-12-18',
};

function findButton(node: ReactNode): ReactElement<{ onClick: () => void }> | undefined {
  if (!isValidElement<{ children?: ReactNode }>(node)) return undefined;
  if (node.type === 'button') return node as ReactElement<{ onClick: () => void }>;
  return Children.toArray(node.props.children)
    .map(findButton)
    .find((button) => button !== undefined);
}

describe('fortune reading presentation', () => {
  it('shows direct conclusions, both sides of the daily advice and dated upcoming reminders', () => {
    const html = renderToStaticMarkup(createElement(FortuneReading, { reading }));
    expect(html).toContain(reading.headline);
    expect(html).toContain(reading.verdict);
    for (const text of [...reading.suitable, ...reading.avoid, ...Object.values(reading.domains)]) {
      expect(html).toContain(text);
    }
    expect(html).toContain('aria-label="今日宜忌"');
    expect(html).toContain('aria-label="近期事项提醒"');
    expect(html).toContain('12月12日 — 12月18日');
    expect(html).toContain('dateTime="2026-12-14"');
    expect(html).toContain('旧消息可能有回音');
    expect(html).toContain('查看之前未跟进的对话。');
  });

  it('keeps evidence in a closed disclosure and hides the unused recording action', () => {
    const html = renderToStaticMarkup(createElement(FortuneReading, { reading }));
    expect(html).toContain('<details class="fortune-evidence">');
    expect(html).toContain('<summary>看这几句从哪里来</summary>');
    expect(html).toContain('测试今日依据。');
    expect(html).toContain('测试流日依据。');
    expect(html).toContain('fortune-test-v1');
    expect(html).not.toContain('把今天的宜记下来');
    expect(html).not.toContain('<button');
  });

  it('passes all suitable actions to the recording callback in display order', () => {
    const onUseAction = vi.fn();
    const view = FortuneReading({ reading, onUseAction });
    const button = findButton(view);
    expect(button).toBeDefined();
    button!.props.onClick();
    expect(onUseAction).toHaveBeenCalledExactlyOnceWith('整理待办；主动联系熟人');
    expect(renderToStaticMarkup(view)).toContain('type="button"');
  });
});
