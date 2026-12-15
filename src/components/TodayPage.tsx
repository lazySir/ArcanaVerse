import ReadingFeedback from './ReadingFeedback';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CalendarDays, Check, ChevronRight, Download, Sun, Trash2 } from 'lucide-react';
import { DAILY_VERSION, dailyInsight, dateInDailyZone } from '../engine/daily';
import { READING_FOCUSES } from '../engine/interpretation';
import type { MethodDailyReading } from '../engine/method-daily';
import { TAROT_DECK } from '../engine/western';
import { weeklyReview } from '../lib/daily-review';
import {
  DAILY_DRAFT_KEY,
  DAILY_ENTRIES_KEY,
  DAILY_PROFILE_KEY,
  emptyDay,
  dayVersion,
  parseDailyDrafts,
  type DailyDraft,
  parseDailyEntries,
  parseDailyProfile,
  upsertDay,
  validDailyDate,
} from '../lib/daily';
import type { DayEntry } from '../lib/daily';
import { sameSnapshot } from '../lib/record-transfer';
import { downloadJson } from '../lib/storage';
import { preferredScrollBehavior } from '../lib/motion';
import ResultReading from './ResultReading';
import DailyMethodForm, { DailyMethodResult } from './DailyMethodForm';
import './today.css';

let memoryDrafts: DailyDraft[] = [];
let memoryDraftsPersisted = true;
function protectUnstoredDaily(event: BeforeUnloadEvent) {
  if (memoryDraftsPersisted || memoryDrafts.length === 0) return;
  event.preventDefault();
  event.returnValue = '';
}
if (typeof window !== 'undefined') window.addEventListener('beforeunload', protectUnstoredDaily);
import.meta.hot?.dispose(() => window.removeEventListener('beforeunload', protectUnstoredDaily));

function loadLocal() {
  let birthDate: string | undefined;
  let entries: DayEntry[] = [],
    drafts: DailyDraft[] = [];
  const failures: string[] = [];
  for (const key of [DAILY_PROFILE_KEY, DAILY_ENTRIES_KEY, DAILY_DRAFT_KEY]) {
    try {
      const raw = localStorage.getItem(key);
      if (key === DAILY_PROFILE_KEY) {
        birthDate = parseDailyProfile(raw);
        if (birthDate && birthDate > dateInDailyZone()) birthDate = undefined;
        if (raw && !birthDate) failures.push('出生日期资料无法读取，请重新填写。');
      } else if (key === DAILY_ENTRIES_KEY) entries = parseDailyEntries(raw);
      else drafts = parseDailyDrafts(raw);
    } catch (error) {
      failures.push(error instanceof Error ? error.message : '本机数据读取失败，请导出当前内容留存。');
    }
  }
  drafts = [
    ...memoryDrafts,
    ...drafts.filter((item) => !memoryDrafts.some((memory) => memory.date === item.date)),
  ];
  return { birthDate, entries, drafts, error: failures.join(' ') };
}

export default function TodayPage({ initialDate, review }: { initialDate?: string; review?: boolean }) {
  const [initial] = useState(loadLocal);
  const [today, setToday] = useState(() => dateInDailyZone());
  const [date, setDate] = useState(initialDate || today);
  const [birthDate, setBirthDate] = useState(initial.birthDate);
  const [currentReading, setCurrentReading] = useState<{ date: string; reading: MethodDailyReading } | null>(
    null,
  );
  const [entries, setEntries] = useState(initial.entries);
  const [drafts, setDrafts] = useState(initial.drafts);
  const [error, setError] = useState(initial.error);
  const [status, setStatus] = useState('');
  const [deleting, setDeleting] = useState<DayEntry>();
  const [conflict, setConflict] = useState<{ date: string; saved?: DayEntry }>();
  const insight = useMemo(() => dailyInsight(date), [date]);
  const entry: DailyDraft =
    drafts.find((item) => item.date === date) || entries.find((item) => item.date === date) || emptyDay(date);
  const card = TAROT_DECK.find((item) => item.id === entry.cardId);
  const activeReading = currentReading?.date === date ? currentReading.reading : null;
  const savedEntry = entries.find((item) => item.date === date);
  const priorReading = activeReading ? undefined : entry.methodReading;
  const isToday = date === today;
  const week = useMemo(() => weeklyReview(entries, date, today), [entries, date, today]);

  useEffect(() => {
    if (!review || !initialDate || !initial.entries.some((item) => item.date === initialDate)) return;
    const frame = requestAnimationFrame(() => {
      const field = document.getElementById('daily-reflection');
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [review, initialDate, initial]);

  function openReflection(day: string) {
    setCurrentReading(null);
    setDate(day);
    requestAnimationFrame(() => {
      document.getElementById('daily-reflection')?.focus({ preventScroll: true });
      document
        .getElementById('daily-journal-heading')
        ?.scrollIntoView({ behavior: preferredScrollBehavior(), block: 'center' });
    });
  }

  useEffect(() => {
    let previous = dateInDailyZone();
    const tick = () => {
      const current = dateInDailyZone();
      if (current === previous) return;
      const old = previous;
      previous = current;
      setToday(current);
      if (review && initialDate === old) return;
      setCurrentReading((value) => (value?.date === old ? null : value));
      setDate((value) => (value === old ? current : value));
    };
    const timer = window.setInterval(tick, 30_000);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [review, initialDate]);

  function updateEntry(patch: Partial<Pick<DayEntry, 'action' | 'reflection' | 'cardId' | 'methodReading'>>) {
    let current = entry;
    try {
      const latest = parseDailyDrafts(localStorage.getItem(DAILY_DRAFT_KEY)).find(
        (item) => item.date === date,
      );
      if (latest && !memoryDrafts.some((item) => item.date === date)) current = latest;
    } catch {
      /* Keep editing in memory when the stored draft cannot be read. */
    }
    const updated = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
      baseVersion: current.baseVersion === undefined ? dayVersion(savedEntry) : current.baseVersion,
    };
    const next = [updated, ...drafts.filter((item) => item.date !== date)];
    setDrafts(next);
    memoryDrafts = [updated, ...memoryDrafts.filter((item) => item.date !== date)];
    memoryDraftsPersisted = false;
    setStatus('');
    try {
      const latest = parseDailyDrafts(localStorage.getItem(DAILY_DRAFT_KEY));
      const merged = [
        ...memoryDrafts,
        ...latest.filter((item) => !memoryDrafts.some((current) => current.date === item.date)),
      ];
      if (merged.length > 60) throw new Error('草稿已达60天。');
      const serialized = JSON.stringify(merged);
      if (serialized.length > 500_000) throw new Error('草稿内容超过读取上限。');
      localStorage.setItem(DAILY_DRAFT_KEY, serialized);
      setDrafts(merged);
      memoryDrafts = [];
      memoryDraftsPersisted = true;
      setStatus('编辑已暂存本机，点击保存可加入回顾记录。');
    } catch {
      setError('草稿未能暂存，返回此页仍可继续。关闭或刷新前请导出当前内容。');
    }
  }
  function saveDay() {
    try {
      const raw = localStorage.getItem(DAILY_ENTRIES_KEY);
      const latest = parseDailyEntries(raw);
      const latestDrafts = parseDailyDrafts(localStorage.getItem(DAILY_DRAFT_KEY));
      const current =
        memoryDrafts.find((item) => item.date === date) ||
        latestDrafts.find((item) => item.date === date) ||
        entry;
      const original = latest.find((item) => item.date === date);
      const { baseVersion, ...content } = current;
      const version = dayVersion(original);
      if (version !== dayVersion(savedEntry) || (baseVersion !== undefined && baseVersion !== version)) {
        setConflict({ date, saved: original });
        setStatus('');
        return;
      }
      const next = upsertDay(latest, {
        ...content,
        updatedAt: new Date().toISOString(),
        methodReading: activeReading || original?.methodReading,
      });
      const serializedEntries = JSON.stringify(next);
      const persisted = parseDailyEntries(serializedEntries);
      if (localStorage.getItem(DAILY_ENTRIES_KEY) !== raw) throw new Error('记录刚刚发生变化，请重新核对。');
      localStorage.setItem(DAILY_ENTRIES_KEY, serializedEntries);
      setConflict(undefined);
      setEntries(persisted);
      const remaining = drafts.filter((item) => item.date !== date);
      setDrafts(remaining);
      memoryDrafts = memoryDrafts.filter((item) => item.date !== date);
      memoryDraftsPersisted = false;
      try {
        const remainingDrafts = parseDailyDrafts(localStorage.getItem(DAILY_DRAFT_KEY));
        const draft = latestDrafts.find((item) => item.date === date);
        if (
          !sameSnapshot(
            draft,
            remainingDrafts.find((item) => item.date === date),
          )
        )
          throw new Error('草稿已有变化');
        const merged = [
          ...memoryDrafts,
          ...remainingDrafts.filter(
            (item) => item.date !== date && !memoryDrafts.some((draft) => draft.date === item.date),
          ),
        ];
        const serialized = JSON.stringify(merged);
        if (serialized.length > 500_000) throw new Error('草稿内容超过读取上限。');
        localStorage.setItem(DAILY_DRAFT_KEY, serialized);
        setDrafts(merged);
        memoryDrafts = [];
        memoryDraftsPersisted = true;
      } catch {
        /* The complete saved record is already durable. */
      }
      setError('');
      setStatus(`${date} 的行动与回顾已保存到本机。`);
    } catch (failure) {
      setError(`保存未成功。${failure instanceof Error ? failure.message : '请导出当前内容留存。'}`);
    }
  }
  function discardLocalDay() {
    if (!conflict || conflict.date !== date) return;
    try {
      const latest = parseDailyEntries(localStorage.getItem(DAILY_ENTRIES_KEY));
      const original = latest.find((day) => day.date === date);
      const stored = parseDailyDrafts(localStorage.getItem(DAILY_DRAFT_KEY));
      const draft = stored.find((day) => day.date === date);
      const [visible] = parseDailyDrafts(JSON.stringify([entry]));
      if (!sameSnapshot(original, conflict.saved) || (draft && !sameSnapshot(draft, visible))) {
        setError('记录或草稿再次发生变化，未放弃任何内容。请先导出当前内容。');
        return;
      }
      if (draft)
        localStorage.setItem(DAILY_DRAFT_KEY, JSON.stringify(stored.filter((day) => day.date !== date)));
      memoryDrafts = memoryDrafts.filter((day) => day.date !== date);
      const fresh = loadLocal();
      setEntries(fresh.entries);
      setDrafts(fresh.drafts);
      setCurrentReading(null);
      setConflict(undefined);
      setError(fresh.error);
      setStatus('已重新读取本机记录。');
    } catch {
      setError('无法重新读取，请先导出当前内容。');
    }
  }
  function changeMethodReading(reading: MethodDailyReading | null) {
    setCurrentReading(reading ? { date, reading } : null);
    if (reading || activeReading || entry.methodReading) {
      updateEntry({ methodReading: reading || undefined });
    }
  }
  function forgetBirth() {
    try {
      localStorage.removeItem(DAILY_PROFILE_KEY);
      setBirthDate(undefined);
      setStatus('已删除旧版单独保留的出生日期。');
      setError('');
    } catch {
      setError('未能删除本机资料，请稍后重试。');
    }
  }
  function removeDay() {
    if (!deleting) return;
    try {
      const raw = localStorage.getItem(DAILY_ENTRIES_KEY);
      const latest = parseDailyEntries(raw);
      if (
        dayVersion(latest.find((item) => item.date === deleting.date)) !== dayVersion(deleting) ||
        localStorage.getItem(DAILY_ENTRIES_KEY) !== raw
      ) {
        setDeleting(undefined);
        setError('这一天的记录已在其他页面修改或删除，已取消删除。');
        return;
      }
      const next = latest.filter((item) => item.date !== deleting.date);
      localStorage.setItem(DAILY_ENTRIES_KEY, JSON.stringify(next));
      setEntries(next);
      setDeleting(undefined);
      setStatus('已删除所选回顾记录。');
    } catch {
      setError('删除未成功，原记录仍保留。');
    }
  }
  function exportAll() {
    const raw: Record<string, string | null> = {};
    for (const key of [DAILY_ENTRIES_KEY, DAILY_DRAFT_KEY]) {
      try {
        raw[key] = localStorage.getItem(key);
      } catch {
        raw[key] = null;
      }
    }
    downloadJson(`ArcanaVerse-daily-${today}.json`, {
      version: DAILY_VERSION,
      entries,
      drafts,
      current: entry,
      methodReading: activeReading,
      raw,
    });
  }

  return (
    <div className="today-page">
      <header className="today-heading">
        <div>
          <span className="eyebrow">A READING FOR YOUR DAY</span>
          <h1>{isToday ? '今日解读' : '日期解读'}</h1>
          <p>选一种测算方式，填下资料，再看看今天宜什么、忌什么。</p>
          {review && date === initialDate && !savedEntry && (
            <p role="alert">这一天的记录已删除或无法读取。</p>
          )}
          <div className="personal-links">
            <a href={`#/space/calendar?date=${date}`}>个人日历</a>
            <a href="#/space/actions">行动回顾</a>
            <a href="#/space/review">月度复盘</a>
          </div>
        </div>
        <div className="today-date-control">
          <label htmlFor="daily-date">查看日期 · UTC+08:00</label>
          <input
            id="daily-date"
            type="date"
            min="1901-01-01"
            max="2099-12-31"
            value={date}
            onChange={(event) => {
              if (validDailyDate(event.target.value)) {
                setCurrentReading(null);
                setDate(event.target.value);
                setStatus('');
              }
            }}
          />
          {!isToday && (
            <button
              className="text-link"
              onClick={() => {
                setCurrentReading(null);
                setDate(today);
              }}
            >
              回到今日
            </button>
          )}
        </div>
      </header>
      {error && (
        <div className="today-error" role="alert">
          <p>{error}</p>
          <button className="text-link" onClick={exportAll}>
            <Download size={15} />
            导出当前内容与原数据
          </button>
        </div>
      )}
      {!review && status && (
        <p className="today-status" role="status">
          {status}
        </p>
      )}

      <section className="today-calendar" aria-label="当天历法">
        <div>
          <CalendarDays size={19} />
          <strong>{date}</strong>
          <span>{insight.calendar.weekday}</span>
        </div>
        <p>
          {insight.calendar.lunar.text}
          <span>{insight.calendar.dayGanzhi}日</span>
          <span>{insight.calendar.currentTerm.name}时节</span>
        </p>
        <a href="#/workshop/calendar" className="text-link">
          查看历法与节气 <ChevronRight size={14} />
        </a>
      </section>

      <DailyMethodForm
        key={date}
        date={date}
        reading={activeReading}
        onReadingChange={changeMethodReading}
        onUseAction={(action) => {
          updateEntry({ action });
          document.getElementById('daily-action')?.focus();
        }}
      />

      <div className="today-journal-wrap">
        <section className="today-journal" aria-labelledby="daily-journal-heading">
          <div className="today-section-head">
            <div>
              <span className="eyebrow">MAKE IT YOUR OWN</span>
              <h2 id="daily-journal-heading">{isToday ? '带走今天的一步' : '这一天的行动与回顾'}</h2>
            </div>
            <BookOpen size={23} />
          </div>
          <p className="today-muted">记下这次测算给你的提醒，之后回来写下实际发生了什么。</p>
          {entry.reading && (
            <div className="today-saved-context">
              <p>
                保存时的主题：{entry.reading.title}（{entry.reading.god}，日干{entry.reading.dayMaster}
                ；使用生日{entry.reading.birthDate}）。这是旧版保存的主题，保留原文供回看。
              </p>
              {entry.reading.conclusion && (
                <details>
                  <summary>回看保存时的批语与宜忌</summary>
                  <p>{entry.reading.conclusion.verdict}</p>
                  <p>
                    <strong>宜：</strong>
                    {entry.reading.conclusion.suitable.join(' · ')}
                  </p>
                  <p>
                    <strong>忌：</strong>
                    {entry.reading.conclusion.avoid.join(' · ')}
                  </p>
                </details>
              )}
            </div>
          )}
          {savedEntry && <ReadingFeedback key={date + savedEntry.updatedAt} target={`day:${date}`} />}
          {savedEntry?.methodReading && (
            <details className="today-method-snapshot today-saved-method">
              <summary>回看已保存的测算</summary>
              <p className="today-muted">保存于本机的原始测算快照；更改上方资料不会改写它。</p>
              <DailyMethodResult reading={savedEntry.methodReading} snapshot />
            </details>
          )}
          {priorReading && !savedEntry?.methodReading && (
            <details className="today-method-snapshot today-draft-method">
              <summary>回看此前测算快照</summary>
              <p className="today-muted">这是此前暂存的结果。请确认原资料；重新测算后再保存为本次结果。</p>
              <DailyMethodResult reading={priorReading} snapshot />
            </details>
          )}
          {card && (
            <details className="today-legacy-card">
              <summary>查看旧版保存的每日一牌：{card.name}</summary>
              <p className="today-muted">{date} 保存的一张正位牌，按旧版方式保留。</p>
              <ResultReading
                toolId="tarot"
                data={{
                  cards: [{ ...card, reversed: false }],
                  question: '这一天可以留意什么？',
                  drawnAt: entry.updatedAt,
                }}
              />
            </details>
          )}
          <label className="field" htmlFor="daily-action">
            <span>我准备做的一件事</span>
            <textarea
              id="daily-action"
              value={entry.action}
              maxLength={1200}
              rows={4}
              placeholder="例如：把今天最重要的任务和完成标准说清楚。"
              onChange={(event) => updateEntry({ action: event.target.value })}
            />
          </label>
          <label className="field" htmlFor="daily-reflection">
            <span>回过头看，实际怎样？</span>
            <textarea
              id="daily-reflection"
              value={entry.reflection}
              maxLength={2000}
              rows={4}
              placeholder="记录真实经过、有效的行动和需要调整的地方。"
              onChange={(event) => updateEntry({ reflection: event.target.value })}
            />
          </label>
          {conflict?.date === date && (
            <div className="today-error" role="alert">
              <p>这一天的记录已在其他页面修改或删除。本页内容仍保留，未覆盖本机版本。</p>
              {conflict.saved && (
                <details>
                  <summary>查看本机版本</summary>
                  <p>行动 · {conflict.saved.action || '未填写'}</p>
                  <p>回顾 · {conflict.saved.reflection || '未填写'}</p>
                </details>
              )}
              <button className="text-link" onClick={discardLocalDay}>
                放弃本页修改并重新读取
              </button>
            </div>
          )}
          <div className="today-journal-actions">
            <button className="button primary" onClick={saveDay}>
              <Check size={16} />
              保存这一天的记录
            </button>
            {review && (
              <a className="text-link" href="#/space/actions">
                返回行动回顾
              </a>
            )}
            <button
              className="text-link"
              onClick={() =>
                downloadJson(`ArcanaVerse-day-${date}.json`, {
                  version: DAILY_VERSION,
                  timezone: 'Asia/Shanghai',
                  entry,
                  methodReading: activeReading || savedEntry?.methodReading || null,
                  card: card || null,
                })
              }
            >
              <Download size={16} />
              导出当前内容
            </button>
          </div>
          {review && status && (
            <p className="today-status" role="status">
              {status}
            </p>
          )}
          <a className="text-link" href="#/decisions">
            需要比较方案？展开成决策手记 <ArrowRight size={14} />
          </a>
        </section>
      </div>
      <section className="today-weekly" aria-labelledby="daily-weekly-heading">
        <div className="today-section-head">
          <div>
            <span className="eyebrow">A REVIEW BASED ON YOUR NOTES</span>
            <h2 id="daily-weekly-heading">
              本周回望{' '}
              <small>
                {week.startDate} — {week.endDate}
              </small>
            </h2>
          </div>
          <BookOpen size={23} />
        </div>
        <p className="today-weekly-prompt">{week.prompt}</p>
        <div className="today-weekly-stats" aria-label="本周记录统计">
          <div>
            <strong>
              {week.recordedDays}/{week.daysInPeriod}
            </strong>
            <span>天有记录</span>
          </div>
          <div>
            <strong>{week.plannedActions}</strong>
            <span>条行动</span>
          </div>
          <div>
            <strong>{week.writtenReflections}</strong>
            <span>条实际回顾</span>
          </div>
        </div>
        {week.focusCounts.length > 0 && (
          <p className="today-weekly-focus">
            你保存记录时选择的角度：
            {week.focusCounts.map((item) => {
              const label = READING_FOCUSES.find((focusItem) => focusItem.id === item.focus)?.label;
              return label ? (
                <span key={item.focus}>
                  {label} · {item.count}次
                </span>
              ) : null;
            })}
          </p>
        )}
        {week.entries.length > 0 ? (
          <>
            <ul className="today-weekly-list">
              {week.entries.map((item) => (
                <li key={item.date}>
                  <strong>{item.date}</strong>
                  <span>{item.action || '未填写行动'}</span>
                  <small>{item.reflection ? '已有回顾' : '待补回顾'}</small>
                </li>
              ))}
            </ul>
            <button
              className="button secondary compact"
              onClick={() =>
                openReflection(
                  week.entries.find((item) => item.action && !item.reflection)?.date || week.entries[0].date,
                )
              }
            >
              打开一条记录继续回顾 <ArrowRight size={15} />
            </button>
          </>
        ) : (
          <div className="today-weekly-empty">
            <p>保存过的行动与回顾会汇总在这里；只统计记录数量和你主动选择的角度，不会分析日记内容。</p>
            <button className="button secondary compact" onClick={() => openReflection(week.endDate)}>
              写下第一条记录 <ArrowRight size={15} />
            </button>
          </div>
        )}
      </section>
      <section className="today-history" aria-labelledby="daily-history-heading">
        <div className="today-section-head">
          <div>
            <span className="eyebrow">LOOK BACK, LEARN MORE</span>
            <h2 id="daily-history-heading">
              回看走过的日子 <small>{entries.length} / 60</small>
            </h2>
          </div>
          {(entries.length > 0 || drafts.length > 0) && (
            <button className="text-link" onClick={exportAll}>
              <Download size={15} />
              导出全部
            </button>
          )}
        </div>
        {entries.length === 0 ? (
          <p className="today-muted">
            保存第一天的行动与回顾后，会在这里留下记录。记录只在此浏览器，不会自动发送通知。
          </p>
        ) : (
          <ul className="today-history-list">
            {entries.map((item) => (
              <li key={item.date}>
                <button className="today-history-open" onClick={() => openReflection(item.date)}>
                  <strong>{item.date}</strong>
                  <span>{item.action || '未填写行动'}</span>
                  <small>{item.reflection ? '已填写回顾' : '待回顾'}</small>
                </button>
                <button
                  className="icon-button"
                  aria-label={`删除${item.date}的回顾记录`}
                  onClick={() => setDeleting(item)}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {deleting && (
          <div className="today-delete-confirm" role="alert">
            <p>删除{deleting.date}已保存的回顾记录？当前页面内的草稿另行保留。</p>
            <button className="button" onClick={removeDay}>
              确认删除回顾记录
            </button>
            <button className="text-link" onClick={() => setDeleting(undefined)}>
              保留记录
            </button>
          </div>
        )}
      </section>
      {birthDate && (
        <p className="today-legacy-profile">
          此浏览器还保留着旧版的单独生日资料；新测算以你本次填写的资料为准。
          <button className="text-link" onClick={forgetBirth}>
            删除旧版出生档案
          </button>
        </p>
      )}
      <p className="today-footnote">
        <Sun size={15} />
        {DAILY_VERSION} ·
        测算在设备上完成，资料仅保留在本机。传统象征解读供日常参考。历法以所选日期东八区正午取值。
        <a href="#/sources">查看来源</a>
      </p>
    </div>
  );
}
