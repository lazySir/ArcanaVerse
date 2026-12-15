import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CalendarDays, CheckCheck, FilePenLine, Search, X } from 'lucide-react';
import { dateInDailyZone } from '../engine/daily';
import { buildActionReview, type ActionItem } from '../lib/action-review';
import { DAILY_ENTRIES_KEY } from '../lib/daily';
import { DECISION_KEY } from '../lib/decisions';
import { FEEDBACK_KEY, readActionData } from '../lib/month-review';
import './action-review.css';

const sources = new Map([
  [DAILY_ENTRIES_KEY, '每日记录'],
  [DECISION_KEY, '决策手记'],
  [FEEDBACK_KEY, '反馈'],
]);
const sections = [
  ['due', '待回顾', '今天及以前', '今天没有待回顾的行动'],
  ['upcoming', '已排期', '明天起', '还没有安排以后的行动'],
  ['undated', '未定日期', '未排期手记', '没有未定日期的手记'],
] as const;
type Section = (typeof sections)[number][0];

function ReviewRow({ item, today }: { item: ActionItem; today: string }) {
  const decision = item.kind === 'decision';
  const Icon = decision ? FilePenLine : BookOpen;
  const action = !item.date ? '定日期' : decision ? '看手记' : '写回顾';
  return (
    <li>
      <a href={item.href}>
        <span className="ar-when">
          <span>
            <Icon size={15} aria-hidden="true" />
            {decision ? '决策手记' : '每日行动'}
          </span>
          {item.date ? (
            <time dateTime={item.date} className={item.date === today ? 'ar-today' : undefined}>
              {item.date === today ? '今天' : item.date}
            </time>
          ) : (
            '未定日期'
          )}
        </span>
        <span className="ar-summary">
          <strong>{item.title}</strong>
          {item.detail.trim() && <span>{item.detail}</span>}
          {item.done && (
            <span className="ar-done">
              <CheckCheck size={15} aria-hidden="true" />
              已勾选完成，待补回顾
            </span>
          )}
        </span>
        <span className="ar-open">
          {action}
          <ArrowRight size={16} aria-hidden="true" />
        </span>
      </a>
    </li>
  );
}

export default function ActionReview() {
  const [state, setState] = useState(readActionData);
  const [today, setToday] = useState(() => dateInDailyZone());
  const [selected, select] = useState<Section>('due');
  const [query, setQuery] = useState('');
  const groups = useMemo(
    () => (state.status === 'ok' ? buildActionReview(state.data, today, query) : null),
    [state, today, query],
  );
  useEffect(() => {
    const tick = () => setToday(dateInDailyZone());
    function refresh(event: Event) {
      if (event instanceof StorageEvent && event.key !== null && !sources.has(event.key)) return;
      tick();
      setState(readActionData());
    }
    const timer = window.setInterval(tick, 30_000);
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('arcanaverse:restored', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('arcanaverse:restored', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  const [, label, , empty] = sections.find(([id]) => id === selected)!;
  const items = groups?.[selected];
  const next = groups?.upcoming[0];
  return (
    <section className="action-review" aria-labelledby="ar-title">
      <header className="ar-head">
        <div>
          <span className="eyebrow">ACTION REVIEW</span>
          <h2 id="ar-title">行动回顾</h2>
        </div>
        <time dateTime={today}>
          <CalendarDays size={16} aria-hidden="true" />
          {today} · 东八区
        </time>
      </header>
      {state.status !== 'ok' ? (
        <div className="space-box">
          <p role="alert">
            {sources.get(state.key)}
            {state.status === 'invalid' ? '格式有误' : '暂时无法读取'}
            。为避免遗漏，暂不显示清单。原始内容未改动。
          </p>
          <div className="space-actions">
            <button
              type="button"
              className="button secondary compact"
              onClick={() => setState(readActionData())}
            >
              重新读取
            </button>
            <a className="text-link" href="#/space/backup">
              去备份与恢复
            </a>
          </div>
        </div>
      ) : (
        groups &&
        items && (
          <>
            <div className="ar-groups" role="group" aria-label="按回顾日期筛选">
              {sections.map(([key, name, hint]) => (
                <button type="button" key={key} aria-pressed={selected === key} onClick={() => select(key)}>
                  <span>{name}</span>
                  <strong>{groups[key].length}</strong>
                  <small>{hint}</small>
                </button>
              ))}
            </div>
            <div className="ar-tools">
              <p aria-live="polite">
                {query.trim()
                  ? `匹配 ${items.length} 条${label}记录`
                  : !items.length
                    ? '清单已更新'
                    : selected === 'due'
                      ? '从最早的一件开始'
                      : selected === 'upcoming'
                        ? '按日期从近到远排列'
                        : '打开手记即可安排日期'}
              </p>
              <div className="ar-search">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="搜索标题、行动或日期"
                  placeholder="搜索标题、行动或日期"
                  value={query}
                  maxLength={160}
                  autoComplete="off"
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button type="button" aria-label="清除搜索" onClick={() => setQuery('')}>
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            {items.length ? (
              <ul className="ar-list" aria-label={label}>
                {items.map((item) => (
                  <ReviewRow key={item.href} item={item} today={today} />
                ))}
              </ul>
            ) : (
              <div className="ar-empty">
                <h3>{query.trim() ? '这一组没有匹配的记录' : empty}</h3>
                {query.trim() ? (
                  <button type="button" className="text-link" onClick={() => setQuery('')}>
                    清空关键词
                  </button>
                ) : selected === 'due' && next ? (
                  <button className="text-link" type="button" onClick={() => select('upcoming')}>
                    下一次回顾在 {next.date} <ArrowRight size={15} />
                  </button>
                ) : (
                  <>
                    <p>给手记选个复盘日期，或在每日记录中写下准备做的一件事。</p>
                    <div className="ar-create">
                      <a className="button secondary compact" href="#/decisions">
                        写决策手记
                      </a>
                      <a className="text-link" href="#/today">
                        记录今天的行动 <ArrowRight size={15} />
                      </a>
                    </div>
                  </>
                )}
              </div>
            )}
            <details className="ar-guide">
              <summary>哪些内容会出现在这里？</summary>
              <p>
                这里只汇总本机已保存的手记和每日行动，草稿不计入。搜索只在当前页面生效，切换分组时会保留关键词。
              </p>
              <p>
                手记按复盘日期排列，保存为「已复盘」后移出。每日行动按记录日期排列，保存回顾或为同一次测算写下后续反馈后移出。只勾选完成的行动仍可补写回顾。
              </p>
            </details>
          </>
        )
      )}
    </section>
  );
}
