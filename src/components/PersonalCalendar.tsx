import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { BaziResult } from '../engine/chinese';
import { DAILY_FOCUSES, DAILY_THEMES, dateInDailyZone } from '../engine/daily';
import {
  calendarDays,
  calendarStep,
  dayDetails,
  doubleHours,
  FIRST_DATE,
  LAST_DATE,
  personalChart,
  type CalendarView,
} from '../engine/personal-calendar';
import { validDailyDate } from '../lib/daily';
import type { Profile } from '../lib/profiles';
import './personal-calendar.css';

const WEEK = '日一二三四五六';
const CLOCK = { utc8: '东八区标准时', meanSolar: '地方平太阳时', apparentSolar: '地方视太阳时' };

export function ChartBasis({ profile, natal }: { profile: Profile; natal: BaziResult }) {
  const { input, calendar, dayMaster } = natal;
  return (
    <details className="pc-basis">
      <summary>日主{dayMaster} · 出生资料与排盘口径</summary>
      <dl>
        <div>
          <dt>出生记录</dt>
          <dd>
            {profile.name} · {profile.date} {profile.time} · {profile.city} {profile.timeZone}
            {profile.city ? `（经度 ${profile.longitude}°）` : '（地点未填）'}
          </dd>
        </div>
        <div>
          <dt>历法与交节</dt>
          <dd>
            {calendar.input.date} {calendar.input.time} · UTC+08:00，年、月柱按此时刻划分
          </dd>
        </div>
        <div>
          <dt>日柱与时柱</dt>
          <dd>
            {input.date} {input.time} · {CLOCK[profile.clockBasis]}，{input.daySect === 1 ? '23:00' : '00:00'}{' '}
            换日
          </dd>
        </div>
        <div>
          <dt>本命四柱</dt>
          <dd>{natal.pillars.map((p) => p.name + p.ganzhi).join(' · ')}</dd>
        </div>
      </dl>
      <p>
        历法与干支取自 lunar-typescript {natal.provenance.engines['lunar-typescript']}
        。时柱沿用该库的晚子时规则。
      </p>
    </details>
  );
}

function Hours({ date, master }: { date: string; master?: string }) {
  const hours = useMemo(() => doubleHours(date, master), [date, master]);
  return (
    <details className="pc-fold">
      <summary>十二时辰参考</summary>
      <p>
        东八区民用时间。早子与晚子分列在同一行，保留各自时干。
        {master && `十神只对照时干与本命日主${master}，不参与上面的宜忌。`}
      </p>
      <table aria-label="十二时辰参考">
        <thead>
          <tr>
            <th scope="col">时辰</th>
            <th scope="col">时段</th>
            <th scope="col">干支</th>
            {master && <th scope="col">十神</th>}
          </tr>
        </thead>
        <tbody>
          {hours.map(({ branch, spans }) => (
            <tr key={branch}>
              <th scope="row">{branch}时</th>
              <td>
                {spans.map((s) => (
                  <span key={s.start}>
                    {s.start}–{s.end}
                  </span>
                ))}
              </td>
              <td>
                {spans.map((s) => (
                  <span key={s.start}>{s.ganzhi}</span>
                ))}
              </td>
              {master && (
                <td>
                  {spans.map((s) => (
                    <span key={s.start}>{s.god}</span>
                  ))}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

function DaySheet({ date, natal, god }: { date: string; natal: BaziResult; god: string | null }) {
  const { calendar, reading, domains } = useMemo(() => dayDetails(date, natal), [date, natal]);
  const term = calendar.terms.find((t) => t.dateTime.startsWith(date));
  return (
    <section className="pc-sheet" aria-label="当日详情">
      <header className="pc-sheet-heading" aria-live="polite" aria-atomic="true">
        <div className="pc-row">
          <h3>
            <time dateTime={date}>{date}</time> · {calendar.weekday}
          </h3>
          <strong>
            {calendar.dayGanzhi}日{god && ` · ${god}`}
          </strong>
        </div>
        <p>
          农历{calendar.lunar.text} · 正午处于{calendar.currentTerm.name}时节
          {term && ` · ${term.dateTime.slice(11, 16)} 交${term.name}`}
        </p>
      </header>
      {reading && domains && god ? (
        <>
          <h4 className="pc-headline">{DAILY_THEMES[god].title}</h4>
          <p>{reading.verdict}</p>
          <div className="pc-advice">
            <div>
              <strong>宜</strong>
              <ul>
                {reading.suitable.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <strong>忌</strong>
              <ul>
                {reading.avoid.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="pc-domains">
            {DAILY_FOCUSES.map(({ id, label }) => (
              <section key={id}>
                <h4>{label}</h4>
                <p>{domains[id]}</p>
              </section>
            ))}
          </div>
          <details className="pc-fold">
            <summary>查看当日依据</summary>
            <p>流日取所选日期的东八区正午。分项提示取自流日十神主题，宜忌另参考出生时柱与地支关系。</p>
            <ul>
              {reading.evidence.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p>{reading.boundary}</p>
          </details>
        </>
      ) : (
        <p>此日早于出生日期，仅显示当天历法与时辰。</p>
      )}
      <Hours date={date} master={reading ? natal.dayMaster : undefined} />
      <a className="pc-link" href={`#/today?date=${date}`}>
        查看这一天的解读 <ArrowUpRight aria-hidden size={16} />
      </a>
    </section>
  );
}

function CalendarWindow({ start, natal }: { start: string; natal: BaziResult }) {
  const [view, setView] = useState<CalendarView>('week');
  const [anchor, setAnchor] = useState(start);
  const [selected, setSelected] = useState(start);
  const [input, setInput] = useState(start);
  const active = useRef<HTMLButtonElement>(null);
  const focusAfterMove = useRef(false);
  const days = useMemo(() => calendarDays(anchor, view, natal), [anchor, view, natal]);
  const first = days[0].date;
  const last = days[days.length - 1].date;
  const day = days.find((d) => d.date === selected)!;
  const month = view === 'month';
  const today = dateInDailyZone();

  useLayoutEffect(() => {
    if (focusAfterMove.current) active.current?.focus();
    focusAfterMove.current = false;
  }, [selected]);

  function select(date: string, reposition = false) {
    setSelected(date);
    setInput(date);
    if (reposition || date < first || date > last) setAnchor(date);
  }

  function move(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let next: string;
    switch (event.key) {
      case 'ArrowLeft':
        next = calendarStep(selected, 'day', -1);
        break;
      case 'ArrowRight':
        next = calendarStep(selected, 'day', 1);
        break;
      case 'ArrowUp':
        next = calendarStep(selected, 'week', -1);
        break;
      case 'ArrowDown':
        next = calendarStep(selected, 'week', 1);
        break;
      case 'PageUp':
        next = calendarStep(selected, view, -1);
        break;
      case 'PageDown':
        next = calendarStep(selected, view, 1);
        break;
      case 'Home':
        next = first;
        break;
      case 'End':
        next = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    focusAfterMove.current = next !== selected;
    select(next);
  }

  const previous = calendarStep(month ? selected : first, view, -1);
  const next = calendarStep(month ? selected : first, view, 1);
  const headings = month ? [...'一二三四五六日'] : days.map((d) => WEEK[d.weekday]);
  return (
    <>
      <div className="pc-row pc-toolbar">
        <div className="pc-switch" role="group" aria-label="日历视图">
          {(['week', 'month'] as const).map((mode) => (
            <button
              type="button"
              key={mode}
              aria-pressed={view === mode}
              onClick={() => {
                setView(mode);
                setAnchor(selected);
              }}
            >
              {mode === 'week' ? '7 天' : '月历'}
            </button>
          ))}
        </div>
        <div className="pc-jump">
          <input
            aria-label="定位日期"
            type="date"
            value={input}
            min={FIRST_DATE}
            max={LAST_DATE}
            onChange={(e) => {
              const value = e.currentTarget.value;
              if (validDailyDate(value)) select(value, true);
              else setInput(value);
            }}
            onBlur={() => setInput(selected)}
          />
          <button type="button" onClick={() => select(dateInDailyZone(), true)}>
            今天
          </button>
        </div>
      </div>
      <div className="pc-nav">
        <button
          type="button"
          aria-label={month ? '上个月' : '前 7 天'}
          disabled={first === FIRST_DATE}
          onClick={() => select(previous, true)}
        >
          <ChevronLeft aria-hidden size={19} />
        </button>
        <h3>
          {month
            ? `${first.slice(0, 4)} 年 ${Number(first.slice(5, 7))} 月`
            : `${first} — ${first.slice(0, 4) === last.slice(0, 4) ? last.slice(5) : last}`}
        </h3>
        <button
          type="button"
          aria-label={month ? '下个月' : '后 7 天'}
          disabled={last === LAST_DATE}
          onClick={() => select(next, true)}
        >
          <ChevronRight aria-hidden size={19} />
        </button>
      </div>
      <div role="group" aria-label="选择日期" className={`pc-days pc-${view}`}>
        {headings.map((d) => (
          <span key={d} aria-hidden="true">
            {d}
          </span>
        ))}
        {days.map((d, i) => {
          const chosen = selected === d.date;
          return (
            <button
              type="button"
              key={d.date}
              ref={chosen ? active : null}
              tabIndex={chosen ? 0 : -1}
              style={month && !i ? { gridColumnStart: d.weekday || 7 } : undefined}
              aria-label={`${d.date} 星期${WEEK[d.weekday]} ${d.term || d.lunarDay} ${d.ganzhi}日 ${d.god || '出生前'}`}
              aria-current={d.date === today ? 'date' : undefined}
              aria-pressed={chosen}
              onClick={() => select(d.date)}
              onKeyDown={move}
            >
              <time dateTime={d.date}>{Number(d.date.slice(8))}</time>
              <span className={d.term ? 'pc-term' : 'pc-lunar'}>{d.term || d.lunarDay}</span>
              <span className="pc-day-god">{d.god || '—'}</span>
            </button>
          );
        })}
      </div>
      <p className="pc-caption">
        公历 · UTC+08:00　{days.some((d) => d.god) && '末行为流日十神，供日常回顾，不预测吉凶。'}
      </p>
      <DaySheet date={selected} natal={natal} god={day.god} />
    </>
  );
}

export default function PersonalCalendar({
  profile,
  initialDate,
}: {
  profile: Profile;
  initialDate?: string;
}) {
  const natal = useMemo(() => personalChart(profile), [profile]);
  const start = validDailyDate(initialDate) ? initialDate : dateInDailyZone();
  return (
    <section className="pc-root" aria-label="个人日历">
      <h2>个人日历</h2>
      <ChartBasis profile={profile} natal={natal} />
      <CalendarWindow key={`${profile.id}-${start}`} start={start} natal={natal} />
    </section>
  );
}
