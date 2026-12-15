import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Download,
  ExternalLink,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { dateInDailyZone } from '../engine/daily';
import { downloadJson } from '../lib/storage';
import {
  RATINGS,
  monthlyReview,
  readReviewData,
  type Feedback,
  type FeedbackState,
  type JournalItem,
} from '../lib/month-review';
import './month-review.css';

const monthOf = (date: string) => date.slice(0, 7);
const monthLabel = (value: string) => {
  const [year, month] = value.split('-');
  return `${year}年${Number(month)}月`;
};
const formatDate = (value: string) => value.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1年$2月$3日');

function exportProblem(
  state: Extract<FeedbackState | ReturnType<typeof readReviewData>, { status: 'invalid' }>,
) {
  downloadJson(`ArcanaVerse-${state.key}-raw.json`, { key: state.key, raw: state.raw });
}

function ReviewProblem({ state, retry }: { state: ReturnType<typeof readReviewData>; retry: () => void }) {
  if (state.status === 'ok') return null;
  return (
    <section className="month-review-alert" role="alert">
      <div className="month-review-alert-icon">
        <AlertTriangle size={18} />
      </div>
      <div>
        <strong>本月数据暂时没有完整读出</strong>
        <p>
          {state.status === 'invalid'
            ? '为了不把损坏数据误报成零，已暂停统计与写入。请先导出原始内容留存。'
            : '浏览器暂时不允许读取本机存储。统计不会用空数据代替，恢复权限后再试。'}
        </p>
        <div className="month-review-alert-actions">
          {state.status === 'invalid' && (
            <button className="button secondary compact" onClick={() => exportProblem(state)}>
              <Download size={15} /> 导出原始数据
            </button>
          )}
          <button className="button secondary compact" onClick={retry}>
            <RefreshCw size={15} /> 重新读取
          </button>
        </div>
      </div>
    </section>
  );
}

function FrequencyList({
  title,
  items,
  empty = '本月还没有明确记录。',
}: {
  title: string;
  items: { id: string; label: string; count: number }[];
  empty?: string;
}) {
  const max = Math.max(...items.map((item) => item.count), 1);
  return (
    <section className="month-review-panel">
      <div className="month-review-panel-heading">
        <h3>{title}</h3>
        <span>频次</span>
      </div>
      {items.length ? (
        <ul className="month-review-frequency" aria-label={`${title}频次`}>
          {items.map((item) => (
            <li key={item.id}>
              <div className="month-review-frequency-label">
                <span>{item.label}</span>
                <strong>{item.count}</strong>
              </div>
              <span className="month-review-bar">
                <i style={{ width: `${Math.max(8, (item.count / max) * 100)}%` }} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="month-review-empty">{empty}</p>
      )}
    </section>
  );
}

function CardFrequency({
  items,
}: {
  items: { id: string; label: string; count: number; upright: number; reversed: number }[];
}) {
  const max = Math.max(...items.map((item) => item.count), 1);
  return (
    <section className="month-review-panel month-review-card-panel">
      <div className="month-review-panel-heading">
        <h3>塔罗牌面频次</h3>
        <span>实际牌面</span>
      </div>
      {items.length ? (
        <ul className="month-review-frequency month-review-card-frequency">
          {items.map((item) => (
            <li key={item.id}>
              <div className="month-review-frequency-label">
                <span>{item.label}</span>
                <strong>
                  {item.count}次{' '}
                  <small>
                    正 {item.upright} · 逆 {item.reversed}
                  </small>
                </strong>
              </div>
              <span className="month-review-bar">
                <i style={{ width: `${Math.max(8, (item.count / max) * 100)}%` }} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="month-review-empty">保存的牌面里还没有可核对的塔罗牌。</p>
      )}
    </section>
  );
}

function ReviewItem({ item }: { item: JournalItem }) {
  return (
    <li className="month-review-item">
      <div className="month-review-item-main">
        <div className="month-review-item-date">
          {formatDate(item.date)} · {item.source}
        </div>
        <strong>{item.title}</strong>
        <div className="month-review-item-status">
          {item.feedback && <ReadableFeedbackSummary item={item.feedback} />}
          {item.needsFollowUp && <span className="month-review-pill warning">待补实际回访</span>}
          {item.pendingAction && <span className="month-review-pill">行动未勾选</span>}
          {!item.needsFollowUp && !item.pendingAction && (
            <span className="month-review-pill done">
              <Check size={12} /> 已有回看
            </span>
          )}
        </div>
      </div>
      <a className="month-review-item-link" href={item.href} aria-label={`回到${item.title}`}>
        回到原记录 <ChevronRight size={15} />
      </a>
    </li>
  );
}

function ReadableFeedbackSummary({ item }: { item: Feedback }) {
  return (
    <span className="month-review-feedback-summary">
      {item.rating ? RATINGS[item.rating] : '已记录行动'}
      {item.followUp.trim() ? ' · 有文字回访' : ''}
    </span>
  );
}

function loadReview(): ReturnType<typeof readReviewData> {
  return readReviewData();
}

export default function MonthReview() {
  const today = dateInDailyZone();
  const [state, setState] = useState(loadReview);
  const [month, setMonth] = useState(() => monthOf(today));
  const review = useMemo(
    () => (state.status === 'ok' ? monthlyReview(state.data, month, today) : null),
    [month, state, today],
  );
  useEffect(() => {
    const refresh = () => setState(loadReview());
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return (
    <div className="month-review">
      <header className="month-review-heading">
        <div>
          <span className="eyebrow">A QUIET LOOK BACK</span>
          <h2>本月回看</h2>
          <p>
            只整理你已经保存的内容。查看其他月份的待办，可前往
            <a className="text-link" href="#/space/actions">
              行动回顾
            </a>
            。
          </p>
        </div>
        <label className="month-review-picker">
          <span>选择月份 · 东八区</span>
          <input
            type="month"
            min="1901-01"
            value={month}
            max={monthOf(today)}
            onChange={({ target }) => {
              if (target.value && target.validity.valid) setMonth(target.value);
            }}
          />
        </label>
      </header>
      <ReviewProblem state={state} retry={() => setState(loadReview())} />
      {review && (
        <>
          <section className="month-review-overview" aria-label={`${monthLabel(month)}概览`}>
            <div>
              <strong>{review.recordCount + review.dayCount}</strong>
              <span>已保存内容</span>
              <small>
                {review.recordCount} 条探索 · {review.dayCount} 天日志
              </small>
            </div>
            <div>
              <strong>{review.feedbackCount}</strong>
              <span>已留反馈</span>
              <small>未回访 {review.items.filter((item) => item.needsFollowUp).length} 条</small>
            </div>
            <div>
              <strong>{review.completedActions}</strong>
              <span>已勾选行动</span>
              <small>另有 {review.plannedActions} 条日志写有行动计划</small>
            </div>
            <div>
              <strong>
                {review.reviewedDecisions}
                <em>/{review.reviewedDecisions + review.pendingDecisions.length}</em>
              </strong>
              <span>已复盘决定</span>
              <small>决定状态来自决策手记</small>
            </div>
          </section>
          <section className="month-review-section" aria-labelledby="month-review-frequency-heading">
            <div className="month-review-section-heading">
              <div>
                <span className="eyebrow">COUNT WHAT WAS ACTUALLY SAVED</span>
                <h3 id="month-review-frequency-heading">本月使用频次</h3>
              </div>
              <span className="month-review-note">仅统计已保存内容</span>
            </div>
            <div className="month-review-grid">
              <FrequencyList
                title="反馈分布"
                items={Object.entries(review.ratings)
                  .filter(([, count]) => count > 0)
                  .map(([id, count]) => ({ id, count, label: RATINGS[id as keyof typeof RATINGS] }))}
              />
              <FrequencyList title="使用工具" items={review.tools} />
              <FrequencyList title="选择的关注角度" items={review.focuses} />
              <section className="month-review-panel month-review-orientation">
                <div className="month-review-panel-heading">
                  <h3>塔罗正逆位</h3>
                  <span>{review.upright + review.reversed} 张</span>
                </div>
                <div className="month-review-orientation-counts">
                  <strong>
                    {review.upright}
                    <small>正位</small>
                  </strong>
                  <strong>
                    {review.reversed}
                    <small>逆位</small>
                  </strong>
                </div>
                <div
                  className="month-review-stacked-bar"
                  aria-label={`正位${review.upright}张，逆位${review.reversed}张`}
                >
                  <i
                    style={{
                      width: `${review.upright + review.reversed ? (review.upright / (review.upright + review.reversed)) * 100 : 0}%`,
                    }}
                  />
                  <b
                    style={{
                      width: `${review.upright + review.reversed ? (review.reversed / (review.upright + review.reversed)) * 100 : 0}%`,
                    }}
                  />
                </div>
                <p className="month-review-empty">仅按保存快照中的实际正逆位计数。</p>
              </section>
              <CardFrequency items={review.cards} />
              <FrequencyList
                title="本卦 / 原卦"
                items={review.hexagrams}
                empty="本月没有能核对原卦的已保存记录。"
              />
              <section className="month-review-panel month-review-boundary">
                <div className="month-review-panel-heading">
                  <h3>统计边界</h3>
                  <span>按保存内容统计</span>
                </div>
                <p>有 {review.skipped} 条保存内容没有足够的结构化牌面或卦面字段，因此没有被推算或猜测。</p>
                <p>月份按保存时间或日志日期归档；日界线使用 Asia/Shanghai。</p>
              </section>
            </div>
          </section>
          <section className="month-review-section" aria-labelledby="month-review-followup-heading">
            <div className="month-review-section-heading">
              <div>
                <span className="eyebrow">RETURN TO THE SOURCE</span>
                <h3 id="month-review-followup-heading">回看原记录</h3>
              </div>
              <span className="month-review-note">链接只回到原记录</span>
            </div>
            {review.items.length ? (
              <ul className="month-review-items">
                {review.items.map((item) => (
                  <ReviewItem key={item.target} item={item} />
                ))}
              </ul>
            ) : (
              <div className="month-review-empty-card">
                <Sparkles size={18} />
                <p>{monthLabel(month)}还没有已保存的探索或每日日志。</p>
                <a className="text-link" href="#/today">
                  去今天开始 <ExternalLink size={14} />
                </a>
              </div>
            )}
            {review.items.some((item) => item.feedback) && (
              <p className="month-review-feedback-footnote">反馈不会改变上面的牌面或卦面统计。</p>
            )}
          </section>
          <section
            className="month-review-section month-review-decisions"
            aria-labelledby="month-review-decisions-heading"
          >
            <div className="month-review-section-heading">
              <div>
                <span className="eyebrow">DECISIONS, NOT PREDICTIONS</span>
                <h3 id="month-review-decisions-heading">未完事项</h3>
              </div>
              <a className="text-link" href="#/decisions">
                打开决策手记 <ChevronRight size={14} />
              </a>
            </div>
            {review.pendingDecisions.length ? (
              <ul className="month-review-items month-review-decision-list">
                {review.pendingDecisions.map((note) => (
                  <li className="month-review-item" key={note.id}>
                    <div className="month-review-item-main">
                      <div className="month-review-item-date">
                        {note.reviewDate ? `复盘日 ${formatDate(note.reviewDate)}` : '尚未安排复盘日'}
                      </div>
                      <strong>{note.title || '未命名决定'}</strong>
                      <span className="month-review-decision-action">
                        {note.nextAction || '尚未写下下一步'}
                      </span>
                    </div>
                    <a
                      className="month-review-item-link"
                      href={`#/decisions?note=${encodeURIComponent(note.id)}`}
                    >
                      打开手记 <ChevronRight size={15} />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="month-review-empty-card">
                <Check size={18} />
                <p>本月没有标记为待复盘的决定。</p>
              </div>
            )}
          </section>
          {review.detached.length > 0 && (
            <section className="month-review-detached" role="status">
              <strong>有 {review.detached.length} 条反馈暂时找不到原内容</strong>
              <p>它们没有被放入本月统计，也不会被重新归给相似的新记录。请在原记录恢复后再处理。</p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
