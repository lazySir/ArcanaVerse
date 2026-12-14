import { describe, it, expect, vi } from 'vitest';
import { makePrompt, requestLocalAI } from './local-ai';
const abort = new AbortController();
const preview = makePrompt('先核对条件。', '如何开始？');
const json = (value: unknown) =>
  new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } });
describe('explicit local explanation', () => {
  it('sends only a model name for verification, then exactly the reviewed prompt to loopback', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(json({ model_info: { 'general.architecture': 'local' } }))
      .mockResolvedValueOnce(json({ message: { content: '先确认日期。' } }));
    expect(await requestLocalAI('example:7b', preview, abort.signal, fetcher)).toEqual('先确认日期。');
    const [[check, metadata], [url, opts]] = fetcher.mock.calls;
    expect(check).toBe('http://127.0.0.1:11434/api/show');
    expect(JSON.parse(metadata.body)).toEqual({ model: 'example:7b' });
    expect(url).toBe('http://127.0.0.1:11434/api/chat');
    expect(opts).toMatchObject({
      method: 'POST',
      redirect: 'error',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    });
    expect(JSON.parse(opts.body)).toEqual({
      model: 'example:7b',
      stream: false,
      messages: [{ role: 'user', content: preview }],
    });
  });
  it('refuses remote or unverifiable models before disclosing the question', async () => {
    const fetcher = vi.fn();
    for (const name of ['demo:cloud', 'demo-cloud', 'https://example.org', ''])
      await expect(requestLocalAI(name, preview, abort.signal, fetcher)).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
    for (const metadata of [
      { remote_host: 'host', model_info: { a: 1 } },
      { remote_model: 'other' },
      {},
      null,
    ]) {
      fetcher.mockResolvedValueOnce(json(metadata));
      await expect(requestLocalAI('demo', preview, abort.signal, fetcher)).rejects.toThrow();
    }
    expect(fetcher.mock.calls.every(([url]) => url.endsWith('/show'))).toBe(true);
  });
});
