import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Download,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { DAILY_FOCUSES, DAILY_VERSION, dailyInsight, dateInDailyZone } from '../engine/daily';
import type { DailyFocus } from '../engine/daily';
import { drawTarot, TAROT_DECK } from '../engine/western';
import {
  DAILY_DRAFT_KEY,
  DAILY_ENTRIES_KEY,
  DAILY_PROFILE_KEY,
  emptyDay,
  parseDailyEntries,
  parseDailyProfile,
  upsertDay,
  validDailyDate,
} from '../lib/daily';
import type { DayEntry } from '../lib/daily';
import { downloadJson } from '../lib/storage';
import ResultReading from './ResultReading';
import './today.css';

let memoryDrafts: DayEntry[] = [];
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
    drafts: DayEntry[] = [];
  const failures: string[] = [];
  for (const key of [DAILY_PROFILE_KEY, DAILY_ENTRIES_KEY, DAILY_DRAFT_KEY]) {
    try {
      const raw = localStorage.getItem(key);
      if (key === DAILY_PROFILE_KEY) {
        birthDate = parseDailyProfile(raw);
        if (birthDate && birthDate > dateInDailyZone()) birthDate = undefined;
        if (raw && !birthDate) failures.push('出生日期资料无法读取，请重新填写。');
      } else if (key === DAILY_ENTRIES_KEY) entries = parseDailyEntries(raw);
      else drafts = parseDailyEntries(raw);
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

export default function TodayPage() {
  const [initial] = useState(loadLocal);
  const [today, setToday] = useState(() => dateInDailyZone());
  const [date, setDate] = useState(today);
  const [birthDate, setBirthDate] = useState(initial.birthDate);
  const [birthInput, setBirthInput] = useState(initial.birthDate || '');
  const [focus, setFocus] = useState<DailyFocus>('work');
  const [entries, setEntries] = useState(initial.entries);
  const [drafts, setDrafts] = useState(initial.drafts);
  const [error, setError] = useState(initial.error);
  const [status, setStatus] = useState('');
  const [deleting, setDeleting] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const insight = useMemo(() => dailyInsight(date, birthDate), [date, birthDate]);
  const entry =
    drafts.find((item) => item.date === date) || entries.find((item) => item.date === date) || emptyDay(date);
  const card = TAROT_DECK.find((item) => item.id === entry.cardId);
  const personal = insight.personal;
  const isToday = date === today;

  useEffect(() => {
    let previous = dateInDailyZone();
    const tick = () => {
      const current = dateInDailyZone();
      if (current === previous) return;
      const old = previous;
      previous = current;
      setToday(current);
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
  }, []);

  function updateEntry(patch: Partial<Pick<DayEntry, 'action' | 'reflection' | 'cardId'>>) {
    let current = entry;
    try {
      const latest = parseDailyEntries(localStorage.getItem(DAILY_DRAFT_KEY)).find(
        (item) => item.date === date,
      );
      if (latest && !memoryDrafts.some((item) => item.date === date)) current = latest;
    } catch {
      /* Keep editing in memory when the stored draft cannot be read. */
    }
    const updated = { ...current, ...patch, updatedAt: new Date().toISOString() };
    const next = [updated, ...drafts.filter((item) => item.date !== date)];
    setDrafts(next);
    memoryDrafts = [updated, ...memoryDrafts.filter((item) => item.date !== date)];
    memoryDraftsPersisted = false;
    setStatus('');
    try {
      const latest = parseDailyEntries(localStorage.getItem(DAILY_DRAFT_KEY));
      const merged = [
        ...memoryDrafts,
        ...latest.filter((item) => !memoryDrafts.some((current) => current.date === item.date)),
      ];
      if (merged.length > 60) throw new Error('草稿已达60天。');
      localStorage.setItem(DAILY_DRAFT_KEY, JSON.stringify(merged));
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
      const latest = parseDailyEntries(localStorage.getItem(DAILY_ENTRIES_KEY));
      const next = upsertDay(latest, {
        ...entry,
        updatedAt: new Date().toISOString(),
        reading: personal
          ? {
              version: DAILY_VERSION,
              birthDate: personal.birthDate,
              dayMaster: personal.dayMaster,
              god: personal.god,
              title: personal.theme.title,
              focus,
            }
          : undefined,
      });
      localStorage.setItem(DAILY_ENTRIES_KEY, JSON.stringify(next));
      setEntries(next);
      const remaining = drafts.filter((item) => item.date !== date);
      setDrafts(remaining);
      memoryDrafts = memoryDrafts.filter((item) => item.date !== date);
      memoryDraftsPersisted = false;
      try {
        const latestDrafts = parseDailyEntries(localStorage.getItem(DAILY_DRAFT_KEY));
        const merged = [
          ...memoryDrafts,
          ...latestDrafts.filter(
            (item) => item.date !== date && !memoryDrafts.some((draft) => draft.date === item.date),
          ),
        ];
        localStorage.setItem(DAILY_DRAFT_KEY, JSON.stringify(merged));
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
  function applyBirth(event: FormEvent) {
    event.preventDefault();
    if (!validDailyDate(birthInput) || birthInput > today) {
      setError('请填写1901年至今有效的出生日期。');
      return;
    }
    setBirthDate(birthInput);
    setProfileOpen(false);
    try {
      localStorage.setItem(DAILY_PROFILE_KEY, JSON.stringify({ birthDate: birthInput }));
      setError('');
      setStatus('出生日期已保存在此浏览器，流日主题已更新。');
    } catch {
      setError('主题已按你填写的日期计算，但资料未能保存；关闭页面后需要重新填写。');
    }
  }
  function drawDailyCard() {
    try {
      const latestDraft = parseDailyEntries(localStorage.getItem(DAILY_DRAFT_KEY)).find(
        (item) => item.date === date,
      );
      const latestSaved = parseDailyEntries(localStorage.getItem(DAILY_ENTRIES_KEY)).find(
        (item) => item.date === date,
      );
      const cardId = entry.cardId || latestDraft?.cardId || latestSaved?.cardId || drawTarot(1, false)[0].id;
      updateEntry({ cardId });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '随机功能不可用，请使用HTTPS或本机预览。');
    }
  }
  function forgetBirth() {
    try {
      localStorage.removeItem(DAILY_PROFILE_KEY);
      setBirthDate(undefined);
      setBirthInput('');
      setStatus('已删除本机出生日期，当前显示公共内容。');
      setError('');
    } catch {
      setError('未能删除本机资料，请稍后重试。');
    }
  }
  function removeDay() {
    try {
      const next = parseDailyEntries(localStorage.getItem(DAILY_ENTRIES_KEY)).filter(
        (item) => item.date !== deleting,
      );
      localStorage.setItem(DAILY_ENTRIES_KEY, JSON.stringify(next));
      setEntries(next);
      setDeleting('');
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
      raw,
    });
  }

  return (
    <div className="today-page">
      <header className="today-heading">
        <div>
          <span className="eyebrow">A LITTLE CLARITY FOR YOUR DAY</span>
          <h1>{isToday ? '今日解读' : '日期解读'}</h1>
          <p>看懂一个主题，带走一件今天能做的事。</p>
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
                setDate(event.target.value);
                setStatus('');
              }
            }}
          />
          {!isToday && (
            <button className="text-link" onClick={() => setDate(today)}>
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
      {status && (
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

      <section className="today-personal" aria-labelledby="daily-personal-heading">
        <div className="today-section-head">
          <div>
            <span className="eyebrow">YOUR DAILY THEME</span>
            <h2 id="daily-personal-heading">{personal ? '你的流日主题' : '给今天一个与你有关的切入点'}</h2>
          </div>
          <Sun size={25} />
        </div>
        {personal ? (
          <>
            <div className="today-theme-label">
              <span>日干 {personal.dayMaster}</span>
              <span>{insight.calendar.dayGanzhi}日</span>
              <span>{personal.god}主题</span>
            </div>
            <h3 className="today-theme-title">{personal.theme.title}</h3>
            <p className="today-meaning">{personal.theme.meaning}</p>
            <div className="today-focus" role="group" aria-label="今天关注的方面">
              {DAILY_FOCUSES.map((item) => (
                <button key={item.id} aria-pressed={focus === item.id} onClick={() => setFocus(item.id)}>
                  {item.label}
                </button>
              ))}
            </div>
            <div className="today-action">
              <span>可以试的一步</span>
              <p>{personal.theme.actions[focus]}</p>
              <button
                className="text-link"
                onClick={() => {
                  updateEntry({ action: personal.theme.actions[focus] });
                  document.getElementById('daily-action')?.focus();
                }}
              >
                放进我的今日行动 <ArrowRight size={15} />
              </button>
            </div>
            <p className="today-watch">
              <strong>留意：</strong>
              {personal.theme.watch}
            </p>
            <details className="today-reason">
              <summary>为什么是这个主题？</summary>
              <p>{personal.evidence}</p>
              <p>
                日干关系来自传统十神表；主题、关注点和行动由项目编辑，用来提示观察角度。单一流日关系不能代表完整八字或今天必然发生的事。
              </p>
              <p>
                本页按东八区公历日期、00:00换日；只比较生日与所选日期的日干，不推定出生时辰。海外出生、夏令时或其他换日流派请先在时间工具核对。
              </p>
              <a href="https://6tail.cn/calendar/lunar.shishen.html" target="_blank" rel="noreferrer">
                lunar 十神规则
              </a>
              <a href="https://zh.wikisource.org/wiki/三命通會" target="_blank" rel="noreferrer">
                《三命通会》术语来源
              </a>
            </details>
            <div className="today-profile-controls">
              <button
                className="text-link"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-expanded={profileOpen}
              >
                修改出生日期
              </button>
              <button className="text-link" onClick={forgetBirth}>
                <Trash2 size={14} />
                删除当前出生档案
              </button>
            </div>
            <p className="today-muted">
              档案删除后停止个人计算；已保存回顾仍保留当时主题与日期依据，可在下方单独删除。
            </p>
          </>
        ) : (
          <>
            <p className="today-meaning">
              填一个出生日期，就能看到生日干与今天干支之间的传统关系，以及工作、沟通和收支三个角度的具体提醒。资料只留在本机。
            </p>
            <p className="today-muted">不填写也可以看历法、抽今日一牌和记录一天的行动。</p>
          </>
        )}
        {(!personal || profileOpen) && (
          <form className="today-profile-form" onSubmit={applyBirth}>
            <label className="field">
              <span>出生日期 · 公历东八区</span>
              <input
                type="date"
                required
                min="1901-01-01"
                max={today}
                value={birthInput}
                onChange={(event) => setBirthInput(event.target.value)}
              />
              <small>
                本页以00:00换日。海外生辰可先用<a href="#/workshop/time">时间工具换算</a>，无需填写出生时刻。
              </small>
            </label>
            <button className="button primary" type="submit">
              生成我的流日解读 <ArrowRight size={16} />
            </button>
          </form>
        )}
      </section>

      <div className="today-columns">
        <section className="today-card-section" aria-labelledby="daily-card-heading">
          <div className="today-section-head">
            <div>
              <span className="eyebrow">ONE CARD, ONE PERSPECTIVE</span>
              <h2 id="daily-card-heading">{isToday ? '今日一牌' : '这一天的一牌'}</h2>
            </div>
            <Sparkles size={22} />
          </div>
          {card ? (
            <>
              <div className="today-tarot" data-card-id={card.id}>
                <div className="today-tarot-symbol" aria-hidden="true">
                  {card.symbol}
                </div>
                <span>{card.arcana === 'major' ? '大阿尔卡那' : '小阿尔卡那'} · 正位</span>
                <h3>{card.name}</h3>
                <p>{card.english}</p>
              </div>
              <p className="today-card-keyword">从「{card.keyword}」看今天</p>
              <ResultReading
                toolId="tarot"
                data={{
                  cards: [{ ...card, reversed: false }],
                  question: '这一天可以留意什么？',
                  drawnAt: entry.updatedAt,
                }}
              />
              <button
                className="text-link"
                onClick={() => {
                  updateEntry({ action: card.prompt });
                  document.getElementById('daily-action')?.focus();
                }}
              >
                把这个问题留在今日记录 <ArrowRight size={15} />
              </button>
              <p className="today-muted">
                同一日期在此浏览器保留同一张牌，避免反复抽到想要的答案。清除网站数据后会重置。
              </p>
            </>
          ) : (
            <>
              <div className="today-card-back" aria-hidden="true">
                <Sparkles size={38} />
              </div>
              <p className="today-meaning">
                抽一张牌，得到一个具体的观察角度。它与你的流日解读分别呈现，不混算成运势分数。
              </p>
              <button className="button primary" onClick={drawDailyCard}>
                抽取这一天的一张牌
              </button>
            </>
          )}
          <details className="today-reason">
            <summary>牌义与抽取依据</summary>
            <p>
              Web
              Crypto从78张牌中等概率抽一张，只用正位；不是按生辰或日期推算。关键词与提问为本项目原创中文编辑，采用塔罗象征阅读方式，不代表事情将按牌面发生。
            </p>
            <a href="https://www.sacred-texts.com/tarot/pkt/" target="_blank" rel="noreferrer">
              Waite《The Pictorial Key to the Tarot》
            </a>
            <a href="#/workshop/tarot">打开完整塔罗解读</a>
          </details>
        </section>

        <section className="today-journal" aria-labelledby="daily-journal-heading">
          <div className="today-section-head">
            <div>
              <span className="eyebrow">MAKE IT YOUR OWN</span>
              <h2 id="daily-journal-heading">{isToday ? '带走今天的一步' : '这一天的行动与回顾'}</h2>
            </div>
            <BookOpen size={23} />
          </div>
          <p className="today-muted">让主题落到现实：先写行动，之后回来记录实际发生了什么。</p>
          {entry.reading && (
            <p className="today-saved-context">
              保存时的主题：{entry.reading.title}（{entry.reading.god}，日干{entry.reading.dayMaster}
              ；使用生日{entry.reading.birthDate}）。下次保存将按当前资料更新主题。
            </p>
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
          <div className="today-journal-actions">
            <button className="button primary" onClick={saveDay}>
              <Check size={16} />
              保存这一天的记录
            </button>
            <button
              className="text-link"
              onClick={() =>
                downloadJson(`ArcanaVerse-day-${date}.json`, {
                  version: DAILY_VERSION,
                  timezone: 'Asia/Shanghai',
                  entry,
                  personal,
                  card: card || null,
                })
              }
            >
              <Download size={16} />
              导出当前内容
            </button>
          </div>
          <a className="text-link" href="#/decisions">
            需要比较方案？展开成决策手记 <ArrowRight size={14} />
          </a>
        </section>
      </div>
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
                <button
                  className="today-history-open"
                  onClick={() => {
                    setDate(item.date);
                    document.querySelector('.today-heading')?.scrollIntoView({ behavior: 'instant' });
                  }}
                >
                  <strong>{item.date}</strong>
                  <span>{item.action || '未填写行动'}</span>
                  <small>{item.reflection ? '已填写回顾' : '待回顾'}</small>
                </button>
                <button
                  className="icon-button"
                  aria-label={`删除${item.date}的回顾记录`}
                  onClick={() => setDeleting(item.date)}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {deleting && (
          <div className="today-delete-confirm" role="alert">
            <p>删除{deleting}已保存的回顾记录？当前页面内的草稿另行保留。</p>
            <button className="button" onClick={removeDay}>
              确认删除回顾记录
            </button>
            <button className="text-link" onClick={() => setDeleting('')}>
              保留记录
            </button>
          </div>
        )}
      </section>
      <p className="today-footnote">
        <Sun size={15} />
        {DAILY_VERSION} ·
        历法与个人日干关系在设备上计算，行动建议为编辑内容。日历时刻以所选日期东八区正午取值。
        <a href="#/sources">查看来源</a>
      </p>
    </div>
  );
}
