/** The complete user-visible message, never a chart object, profile, or previous chat. */
export function makePrompt(summary: string, question: string) {
  return `请用中文简洁地解释下面的阅读摘要，区分计算、象征解释和可核实的行动。不要补算盘面、预测结果、推断他人意愿或编造出处。资料不足时说明限制。\n\n阅读摘要\n${summary.trim()}\n\n我的问题\n${question.trim()}`;
}
export async function requestLocalAI(
  model: string,
  prompt: string,
  signal: AbortSignal,
  fetcher: typeof fetch = fetch,
): Promise<string> {
  if (!/^[a-z0-9][\w.-]{0,79}(:[a-z0-9][\w.-]{0,63})?$/i.test(model) || /cloud/i.test(model))
    throw new Error('请填写已安装的本地模型名称，可带版本标签。');
  async function post(path: 'show' | 'chat', data: object) {
    signal.throwIfAborted();
    const response = await fetcher(`http://127.0.0.1:11434/api/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      body: JSON.stringify(data),
      signal,
    });
    if (!response.ok)
      throw new Error(
        path === 'show' ? '无法核对本地模型，请检查名称和安装情况。' : '本机服务未完成回答，请稍后再试。',
      );
    return response.json();
  }
  const meta = await post('show', { model });
  if (
    !meta?.model_info?.['general.architecture'] ||
    meta.remote_model ||
    meta.remote_host ||
    meta.details?.remote_model ||
    meta.details?.remote_host
  )
    throw new Error('无法确认是本地模型，未发送摘要和问题。');
  const result = await post('chat', { model, stream: false, messages: [{ role: 'user', content: prompt }] });
  const answer = result?.message?.content;
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('没有收到可显示的回答。');
  return answer.trim();
}
