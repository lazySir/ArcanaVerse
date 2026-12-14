import { useEffect, useRef, useState } from 'react';
import { makePrompt, requestLocalAI } from '../lib/local-ai';
import type { Reading } from '../engine/interpretation';
import './local-ask.css';

export default function LocalAsk({ reading }: { reading: Reading }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="local-ask">
      <button type="button" className="text-link" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? '关闭本机 AI 追问' : '本机 AI 追问（可选）'}
      </button>
      {open && (
        <LocalSession
          key={reading.version + '|' + reading.title + '|' + reading.summary}
          summary={reading.conclusion?.verdict || reading.summary}
        />
      )}
    </div>
  );
}
function LocalSession({ summary }: { summary: string }) {
  const [model, setModel] = useState(''),
    [question, setQuestion] = useState(''),
    [excerpt, setExcerpt] = useState(summary.slice(0, 1200));
  const [busy, setBusy] = useState(false),
    [reply, setReply] = useState(''),
    [error, setError] = useState('');
  const current = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      current.current?.abort();
      current.current = null;
    },
    [],
  );
  const prompt = makePrompt(excerpt, question);
  async function ask() {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    setBusy(true);
    setReply('');
    setError('');
    const timer = window.setTimeout(() => controller.abort('timeout'), 90000);
    try {
      const answer = await requestLocalAI(model.trim(), prompt, controller.signal);
      if (current.current === controller && !controller.signal.aborted) setReply(answer);
    } catch (err) {
      if (current.current !== controller) return;
      setError(
        controller.signal.aborted
          ? controller.signal.reason === 'timeout'
            ? '等待本机回答超时。'
            : '已停止等待本机回答。'
          : err instanceof TypeError || err instanceof SyntaxError
            ? '无法连接本机 Ollama，请确认服务正在运行、允许此站点访问，并检查浏览器的本地网络权限。'
            : (err as Error).message,
      );
    } finally {
      window.clearTimeout(timer);
      if (current.current === controller) {
        current.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <div
      className="local-session"
      onChange={() => {
        setReply('');
        setError('');
      }}
    >
      <p>
        需要本机运行
        Ollama，并安装本地模型。请先关闭云功能，确认本机服务可信。浏览器无法保证本机服务如何处理数据。
      </p>
      <p>
        点击确认后，先向 <code>127.0.0.1:11434</code>{' '}
        核对模型名，通过后再发送下方预览。回答仅在当前页面显示。可先删去隐私信息。
      </p>
      <label>
        本地模型名称
        <input
          autoComplete="off"
          maxLength={145}
          placeholder="填写已安装的模型名称"
          value={model}
          disabled={busy}
          onChange={(e) => setModel(e.target.value)}
        />
      </label>
      <label>
        阅读摘要（可删改）
        <textarea
          rows={3}
          maxLength={1200}
          value={excerpt}
          disabled={busy}
          onChange={(e) => setExcerpt(e.target.value)}
        />
      </label>
      <label>
        我的追问
        <textarea
          rows={2}
          maxLength={500}
          value={question}
          disabled={busy}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="哪些内容还需要自己核实？"
        />
      </label>
      <div className="local-preview">
        <strong>发送内容预览</strong>
        <p>{prompt}</p>
      </div>
      {busy ? (
        <button type="button" className="button secondary" onClick={() => current.current?.abort()}>
          取消等待
        </button>
      ) : (
        <button
          type="button"
          className="button secondary"
          onClick={ask}
          disabled={!question.trim() || !excerpt.trim() || !model.trim()}
        >
          确认发送给本机模型
        </button>
      )}
      {error && <p role="alert">{error} 原解读保持不变。</p>}
      {reply && (
        <div className="local-answer" role="status">
          <strong>AI 解释 · 可能出错，请核实</strong>
          <p>{reply}</p>
        </div>
      )}
    </div>
  );
}
