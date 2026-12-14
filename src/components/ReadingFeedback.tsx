import { useEffect, useId, useState } from 'react';
import { AlertTriangle, Check, Download, RotateCcw, Save, Trash2 } from 'lucide-react';
import { downloadJson } from '../lib/storage';
import {
  RATINGS,
  readFeedbackFor,
  saveFeedback,
  type Feedback,
  type FeedbackDraft,
  type FeedbackState,
} from '../lib/month-review';
import './month-review.css';

type Props = { target: string };
const emptyDraft: FeedbackDraft = { rating: null, followUp: '', actionDone: false };
const drafts = new Map<string, { value: FeedbackDraft; readingKey?: string }>();
function guardDrafts(event: BeforeUnloadEvent) {
  if (!drafts.size) return;
  event.preventDefault();
  event.returnValue = '';
}
if (typeof window !== 'undefined') window.addEventListener('beforeunload', guardDrafts);
const hot = (import.meta as ImportMeta & { hot?: { dispose(callback: () => void): void } }).hot;
hot?.dispose(() => typeof window !== 'undefined' && window.removeEventListener('beforeunload', guardDrafts));

function draftFrom(saved?: Feedback): FeedbackDraft {
  return saved
    ? { rating: saved.rating, followUp: saved.followUp, actionDone: saved.actionDone }
    : { ...emptyDraft };
}
function read(target: string): FeedbackState {
  return readFeedbackFor(target);
}
function sameDraft(left: FeedbackDraft, right?: Feedback): boolean {
  return (
    Boolean(right) &&
    left.rating === right!.rating &&
    left.followUp === right!.followUp &&
    left.actionDone === right!.actionDone
  );
}
function feedbackProblem(state: FeedbackState) {
  if (state.status === 'invalid')
    return '反馈原数据无法完整读取，已暂停修改。先导出原始数据，避免覆盖恢复线索。';
  if (state.status === 'unavailable') return '浏览器暂时不允许读取本机反馈，当前编辑只留在页面内。';
  if (state.status === 'missing') return '原内容已经不在本机的已保存集合中，反馈不会归给新的相似内容。';
  return '';
}

export default function ReadingFeedback({ target }: Props) {
  const [state, setState] = useState(() => read(target));
  const [draft, setDraft] = useState<FeedbackDraft>(
    () => drafts.get(target)?.value || draftFrom(state.status === 'ok' ? state.saved : undefined),
  );
  const [message, setMessage] = useState('');
  const ratingId = useId();
  useEffect(() => {
    const next = read(target);
    setState(next);
    setDraft(drafts.get(target)?.value || draftFrom(next.status === 'ok' ? next.saved : undefined));
    setMessage('');
  }, [target]);
  const saved = state.status === 'ok' ? state.saved : undefined;
  const readingKey = state.status === 'ok' ? state.readingKey : undefined;
  const stale = Boolean(saved && readingKey && saved.readingKey !== readingKey);
  const pending = drafts.get(target);
  const staleDraft =
    state.status === 'ok' && pending && pending.readingKey !== readingKey ? pending.value : null;
  const hasDraft = Boolean(draft.rating || draft.followUp.trim() || draft.actionDone);
  const savedAsCurrent = !stale && !staleDraft && sameDraft(draft, saved);
  const problem = feedbackProblem(state);
  const disabled = state.status !== 'ok' || stale;

  function update(next: Partial<FeedbackDraft>) {
    const value = { ...draft, ...next };
    setDraft(value);
    if (sameDraft(value, saved) || (!saved && !value.rating && !value.actionDone && !value.followUp))
      drafts.delete(target);
    else drafts.set(target, { value, readingKey });
    setMessage('');
  }
  function refresh() {
    const next = read(target);
    setState(next);
    const nextSaved = next.status === 'ok' ? next.saved : undefined;
    const nextDraft = drafts.get(target)?.value || draftFrom(nextSaved);
    setDraft(nextDraft);
    setMessage('已重新读取。未保存草稿仍留在当前页面。');
  }
  function save() {
    if (!hasDraft || staleDraft || state.status !== 'ok') return;
    try {
      const next = saveFeedback(target, draft, saved, readingKey);
      drafts.delete(target);
      setState({ status: 'ok', saved: next, readingKey });
      setMessage('已保存到本机反馈。');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '反馈未能保存，当前草稿仍保留。');
    }
  }
  function remove() {
    if (!saved || state.status !== 'ok') return;
    try {
      saveFeedback(target, null, saved, readingKey);
      drafts.delete(target);
      setDraft({ ...emptyDraft });
      setState({ status: 'ok', readingKey });
      setMessage('已移除这条反馈；原记录没有改变。');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '反馈未能移除，原内容仍保留。');
    }
  }
  function exportRaw() {
    if (state.status === 'invalid')
      downloadJson('ArcanaVerse-feedback-raw.json', { key: state.key, raw: state.raw });
  }

  return (
    <section className={`reading-feedback${stale ? ' is-stale' : ''}`} aria-label="保存后的实际反馈">
      <div className="reading-feedback-heading">
        <div>
          <span className="eyebrow">AFTER THE READING</span>
          <h3>实际回看</h3>
        </div>
        {savedAsCurrent && (
          <span className="reading-feedback-saved">
            <Check size={13} /> 已保存
          </span>
        )}
      </div>
      <p className="reading-feedback-intro">
        这不是重新评分预测，只记录你后来实际感受到的帮助、变化与下一步。
      </p>
      {staleDraft && (
        <div className="reading-feedback-stale">
          <p role="status">上一次测算的反馈草稿仍在本页，无法直接保存到新测算。需要保留时，请先复制内容。</p>
          <details>
            <summary>查看旧草稿</summary>
            <p>
              {staleDraft.rating ? RATINGS[staleDraft.rating] : '未选择评价'} ·{' '}
              {staleDraft.actionDone ? '已尝试行动' : '未勾选行动'}
            </p>
            <p className="reading-feedback-old-text">{staleDraft.followUp}</p>
          </details>
          <button
            type="button"
            className="button secondary compact"
            onClick={() => {
              drafts.delete(target);
              setDraft(draftFrom(saved));
              setMessage('已放弃旧草稿。');
            }}
          >
            放弃旧草稿
          </button>
        </div>
      )}
      {stale && !staleDraft && (
        <div className="reading-feedback-stale" role="status">
          <AlertTriangle size={16} />
          <span>这一天的测算已经被替换。旧反馈暂不显示，也不会自动归给新的测算；可先移除旧反馈。</span>
        </div>
      )}
      {problem && (
        <div className="reading-feedback-problem" role="alert">
          <AlertTriangle size={15} />
          <span>{problem}</span>
          {state.status === 'invalid' && (
            <button className="text-link small" onClick={exportRaw}>
              <Download size={14} /> 导出原始数据
            </button>
          )}
          {state.status !== 'missing' && (
            <button className="text-link small" onClick={refresh}>
              <RotateCcw size={14} /> 重新读取
            </button>
          )}
        </div>
      )}
      {stale && !staleDraft && (
        <button className="button secondary compact" onClick={remove}>
          移除旧反馈
        </button>
      )}
      {!problem && !stale && !staleDraft ? (
        <>
          <fieldset className="reading-feedback-ratings" disabled={disabled}>
            <legend>这次实际对我：</legend>
            <div className="reading-feedback-rating-grid">
              {(Object.keys(RATINGS) as (keyof typeof RATINGS)[]).map((key) => (
                <label
                  className={`reading-feedback-rating${draft.rating === key ? ' selected' : ''}`}
                  key={key}
                >
                  <input
                    id={`${ratingId}-${key}`}
                    type="radio"
                    name={`${ratingId}-rating`}
                    checked={draft.rating === key}
                    onChange={() => update({ rating: key })}
                  />
                  <span>{RATINGS[key]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="reading-feedback-field" htmlFor={`${ratingId}-followup`}>
            <span>
              后来发生了什么？<small>可写事实、结果或仍待核实之处</small>
            </span>
            <textarea
              id={`${ratingId}-followup`}
              maxLength={2000}
              rows={3}
              value={draft.followUp}
              disabled={disabled}
              placeholder="例如：我按提醒先确认了时间，结果发现还缺一项资料。"
              onChange={(event) => update({ followUp: event.target.value })}
            />
          </label>
          <label className="reading-feedback-check">
            <input
              type="checkbox"
              checked={draft.actionDone}
              disabled={disabled}
              onChange={(event) => update({ actionDone: event.target.checked })}
            />
            <span>
              <strong>我已经完成或尝试了这条行动</strong>
              <small>只代表你勾选过，不代表结果一定符合预期。</small>
            </span>
          </label>
          <div className="reading-feedback-actions">
            <button
              className="button primary compact"
              disabled={disabled || !hasDraft || savedAsCurrent}
              onClick={save}
            >
              <Save size={15} /> 保存反馈
            </button>
            {saved && (
              <button className="button secondary compact" onClick={remove}>
                <Trash2 size={15} /> 移除反馈
              </button>
            )}
            <span className="reading-feedback-state" aria-live="polite">
              {message ||
                (hasDraft && !savedAsCurrent
                  ? '当前是未保存草稿'
                  : savedAsCurrent
                    ? '只保留在本机'
                    : '尚未填写')}
            </span>
          </div>
        </>
      ) : null}
    </section>
  );
}
