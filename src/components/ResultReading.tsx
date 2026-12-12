import { ArrowUpRight, BookOpenText, Check, Compass, Sparkles } from 'lucide-react';
import { explainResult } from '../engine/interpretation';
import './result-reading.css';

type Reading = NonNullable<ReturnType<typeof explainResult>>;

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isText);
}

function isSourceUrl(value: unknown): value is string {
  if (!isText(value)) return false;
  if (value === '#/sources') return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Saved interpretations keep their original rules and must be safe to render after import. */
export function isSavedReading(value: unknown, toolId: string): value is Reading {
  if (
    !isObject(value) ||
    value.toolId !== toolId ||
    !isText(value.version) ||
    !isText(value.title) ||
    !isText(value.summary) ||
    !isText(value.boundary) ||
    !isTextList(value.nextSteps) ||
    !Array.isArray(value.items) ||
    !Array.isArray(value.sources)
  )
    return false;

  if (
    'conclusion' in value &&
    (!isObject(value.conclusion) ||
      !isText(value.conclusion.verdict) ||
      !isTextList(value.conclusion.suitable) ||
      value.conclusion.suitable.length === 0 ||
      !isTextList(value.conclusion.avoid) ||
      value.conclusion.avoid.length === 0)
  )
    return false;

  if (
    !value.sources.every(
      (source) =>
        isObject(source) &&
        isText(source.id) &&
        isText(source.title) &&
        isSourceUrl(source.url) &&
        isText(source.scope),
    )
  )
    return false;

  const sourceIds = new Set(value.sources.map((source) => (source as { id: string }).id));
  return value.items.every(
    (item) =>
      isObject(item) &&
      isText(item.id) &&
      isText(item.title) &&
      isText(item.explanation) &&
      isTextList(item.evidence) &&
      isTextList(item.sourceIds) &&
      item.sourceIds.every((id) => sourceIds.has(id)),
  );
}

export function withResultReading(toolId: string, data: unknown) {
  const reading = explainResult(toolId, data);
  if (!reading || !data || typeof data !== 'object' || Array.isArray(data)) return data;
  return { ...data, reading };
}

export default function ResultReading({
  toolId,
  data,
  savedReading,
}: {
  toolId: string;
  data: unknown;
  savedReading?: unknown;
}) {
  const question =
    isObject(data) && typeof data.question === 'string' ? data.question.trim().slice(0, 500) : '';
  if (savedReading !== undefined && !isSavedReading(savedReading, toolId)) {
    return (
      <p className="result-reading-error" role="note">
        保存的解读快照无法读取，原始结果仍保留。未按当前规则重新计算。
      </p>
    );
  }
  const reading =
    savedReading === undefined
      ? explainResult(toolId, data)
      : isSavedReading(savedReading, toolId)
        ? savedReading
        : null;
  if (!reading) return null;
  return (
    <section className="result-reading" aria-label="结果解读" data-tool={toolId}>
      <header className="rr-heading">
        <span className="rr-label">
          <Sparkles size={15} aria-hidden="true" />
          {reading.conclusion ? '先说结论' : '先读懂这次结果'}
        </span>
        {reading.conclusion && (
          <div className="rr-conclusion">
            <p className="rr-verdict">{reading.conclusion.verdict}</p>
            <div className="rr-dos" role="group" aria-label="本次宜忌">
              <div className="rr-do">
                <strong>宜</strong>
                <ul>
                  {reading.conclusion.suitable.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </div>
              <div className="rr-dont">
                <strong>忌</strong>
                <ul>
                  {reading.conclusion.avoid.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
        <h3>{reading.title}</h3>
        <p className="rr-summary">{reading.summary}</p>
        {question && (
          <p className="rr-question">
            <strong>你带来的问题</strong>
            <span>{question}</span>
            <small>下面的规则化提示根据盘面或牌面与所选关注角度生成；不会自动理解问题全文。</small>
          </p>
        )}
      </header>
      <div className="rr-insights">
        {reading.items.map((item) => (
          <article className="rr-insight" key={item.id}>
            <h4>{item.title}</h4>
            <p>{item.explanation}</p>
            <div className="rr-evidence">
              <span>为什么这样读</span>
              <ul>
                {item.evidence.map((evidence) => (
                  <li key={evidence}>{evidence}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
      {reading.nextSteps.length > 0 && (
        <div className="rr-next">
          <h4>
            <Compass size={17} aria-hidden="true" />
            可以怎样用在当下
          </h4>
          <ul>
            {reading.nextSteps.map((step) => (
              <li key={step}>
                <Check size={14} aria-hidden="true" />
                <span>{step}</span>
              </li>
            ))}
          </ul>
          <small>行动建议由本站编辑，用于尝试和观察，不是古典原文或事件预报。</small>
        </div>
      )}
      <details className="rr-sources">
        <summary>
          <BookOpenText size={16} aria-hidden="true" />
          解读依据与适用范围
        </summary>
        <p>{reading.boundary}</p>
        <div className="rr-source-list">
          {reading.sources.map((source) => (
            <a href={source.url} target="_blank" rel="noreferrer" key={source.id}>
              <span>
                {source.title}
                <ArrowUpRight size={12} aria-hidden="true" />
              </span>
              <small>{source.scope}</small>
            </a>
          ))}
        </div>
        <small className="rr-version">解读规则 {reading.version}</small>
      </details>
    </section>
  );
}
