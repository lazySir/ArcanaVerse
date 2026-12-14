import { useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, ChevronDown, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { TEN_GOD_GUIDANCE } from '../data/interpretation-content';
import type { BaziYear } from '../engine/chinese';
import { dateInDailyZone } from '../engine/daily';
import {
  EVENT_LIMIT,
  FIRST_DATE,
  LAST_DATE,
  TITLE_LIMIT,
  lifePosition,
  personalChart,
  solarMonths,
  stemGod,
  upsertLifeEvent,
  visibleDecades,
} from '../engine/personal-calendar';
import type { LifeEvent, Profile } from '../lib/profiles';
import { ChartBasis } from './PersonalCalendar';
import './personal-calendar.css';

type TimelineProps = { profile: Profile; events: LifeEvent[]; onEvents: (events: LifeEvent[]) => void };
type Marker = LifeEvent & ReturnType<typeof lifePosition>;
const calendarLink = (date: string) => `#/space/calendar?date=${date}`;

function EventLedger({ events, onEvents }: Pick<TimelineProps, 'events' | 'onEvents'>) {
  const [date, setDate] = useState(() => dateInDailyZone());
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState('');
  const [deleting, setDeleting] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const titleField = useRef<HTMLInputElement>(null);

  function reset(event?: LifeEvent) {
    setEditing(event?.id ?? '');
    setDate(event?.date ?? dateInDailyZone());
    setTitle(event?.title ?? '');
    setDeleting('');
    setError('');
    setStatus('');
    titleField.current?.focus();
  }
  function save(e: FormEvent) {
    e.preventDefault();
    setStatus('');
    setDeleting('');
    try {
      const id = editing || crypto.randomUUID();
      onEvents(upsertLifeEvent(events, { id, date, title }));
      reset();
      setStatus(editing ? '事件已更新。' : '事件已添加。');
    } catch (e) {
      setError(e instanceof Error ? e.message : '事件未能保存，请重试。');
    }
  }
  function remove(id: string) {
    try {
      onEvents(events.filter((item) => item.id !== id));
      if (editing === id) reset();
      setDeleting('');
      setError('');
      setStatus('事件已删除。');
      titleField.current?.focus();
    } catch (e) {
      setError(e instanceof Error ? e.message : '删除未成功，请重试。');
    }
  }
  const sorted = useMemo(() => [...events].sort((a, b) => b.date.localeCompare(a.date)), [events]);
  return (
    <section className="pc-events" aria-label="人生事件">
      <div className="pc-row">
        <h3>人生事件</h3>
        <span>
          {events.length} / {EVENT_LIMIT}
        </span>
      </div>
      <p className="pc-caption">记录你想回看的事。没有对应大运的事件仍保留在这里。</p>
      <form onSubmit={save}>
        <label>
          事件日期
          <input
            required
            type="date"
            min={FIRST_DATE}
            max={LAST_DATE}
            value={date}
            onChange={(e) => setDate(e.currentTarget.value)}
          />
        </label>
        <label>
          事件标题
          <input
            ref={titleField}
            required
            type="text"
            placeholder="例如，第一次独立参展"
            maxLength={TITLE_LIMIT}
            value={title}
            onChange={(e) => setTitle(e.currentTarget.value)}
          />
        </label>
        <button className="button primary" type="submit">
          {editing ? (
            '保存修改'
          ) : (
            <>
              <Plus aria-hidden size={15} />
              添加事件
            </>
          )}
        </button>
        {editing && (
          <button className="button secondary" type="button" onClick={() => reset()}>
            取消编辑
          </button>
        )}
      </form>
      {status && <p role="status">{status}</p>}
      {error && !deleting && <p role="alert">{error}</p>}
      {sorted.length > 0 && (
        <ul>
          {sorted.map((event) => (
            <li key={event.id}>
              <a className="pc-event-link" href={calendarLink(event.date)}>
                <time dateTime={event.date}>{event.date}</time>
                <span>{event.title}</span>
                <ArrowUpRight aria-hidden size={15} />
              </a>
              {deleting === event.id ? (
                <div className="pc-event-actions">
                  <span>删除这条事件？</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleting('');
                      setError('');
                    }}
                  >
                    取消
                  </button>
                  <button type="button" className="pc-remove" onClick={() => remove(event.id)}>
                    确认删除
                  </button>
                  {error && <p role="alert">{error}</p>}
                </div>
              ) : (
                <div className="pc-event-actions">
                  <button type="button" aria-label={`编辑事件 ${event.title}`} onClick={() => reset(event)}>
                    <Pencil size={14} aria-hidden />
                    编辑
                  </button>
                  <button
                    type="button"
                    aria-label={`删除事件 ${event.title}`}
                    onClick={() => {
                      setDeleting(event.id);
                      setError('');
                      setStatus('');
                    }}
                  >
                    <Trash2 size={14} aria-hidden />
                    删除
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MarkerCount({ count }: { count: number }) {
  return count > 0 ? (
    <span className="pc-count">
      <MapPin aria-hidden size={13} /> {count} 条事件
    </span>
  ) : null;
}

function MonthList({ year, master, markers }: { year: BaziYear; master: string; markers: Marker[] }) {
  const months = useMemo(() => solarMonths(year), [year]);
  const god = stemGod(master, year.ganzhi[0]);
  const theme = TEN_GOD_GUIDANCE[god];
  return (
    <div className="pc-months" role="group" aria-label={`${year.year} 年流月`}>
      <h4>流月 · {year.year} 年立春起</h4>
      <p>
        年干{year.ganzhi[0]}对日主{master}为{god}。{theme.question}
      </p>
      <p>点交节日查看当天。交节可能晚于正午，日历的正午月柱以当时的节令为准。</p>
      <ol>
        {months.map(({ term, ganzhi, start, end }) => {
          const date = start.slice(0, 10);
          return (
            <li key={term}>
              <a
                className="pc-month-link"
                aria-label={`${term}交节日 ${date}，${ganzhi}月，查看日历`}
                href={calendarLink(date)}
              >
                <span>
                  <b>{ganzhi}</b> {stemGod(master, ganzhi[0])}
                </span>
                <span>
                  {term} <time dateTime={start.replace(' ', 'T') + '+08:00'}>{start}</time> 起
                </span>
                <ArrowUpRight aria-hidden size={15} />
              </a>
              {end === null && <p>支持至 {LAST_DATE}，后续交节超出范围。</p>}
              {markers
                .filter((m) => m.term === term)
                .map((m) => (
                  <a key={m.id} className="pc-marker" href={calendarLink(m.date)}>
                    <MapPin aria-hidden size={14} />
                    <time dateTime={m.date}>{m.date}</time>
                    <span>{m.title}</span>
                  </a>
                ))}
            </li>
          );
        })}
      </ol>
      {months.at(-1)?.end && <p>本流年止于下次立春 {months.at(-1)?.end}。</p>}
    </div>
  );
}

function Timeline({ profile, events, onEvents }: TimelineProps) {
  const natal = useMemo(() => personalChart(profile), [profile]);
  const decades = useMemo(() => visibleDecades(natal), [natal]);
  const markers = useMemo(
    () => events.map((e) => ({ ...e, ...lifePosition(e.date) })).sort((a, b) => a.date.localeCompare(b.date)),
    [events],
  );
  const current = lifePosition(dateInDailyZone()).year;
  const [expanded, setExpanded] = useState(
    () => decades.find((d) => d.startYear <= current && current <= d.endYear)?.startYear,
  );
  const [activeYear, setActiveYear] = useState<number>();
  const { luck, dayMaster } = natal;
  const { years, months, days, hours } = luck.after;
  return (
    <section className="pc-root pc-timeline" aria-label="人生时间线">
      <div className="pc-row">
        <h2>人生时间线</h2>
        <span>
          {profile.gender === 'male' ? '男' : '女'} · {luck.forward ? '顺排' : '逆排'}大运
        </span>
      </div>
      <ChartBasis profile={profile} natal={natal} />
      <p className="pc-start">
        <strong>起运</strong> {luck.startDate} · 出生后 {years} 年 {months} 月 {days} 日 {hours} 时
      </p>
      <p className="pc-caption">按年干阴阳与性别排运，年龄按虚岁标记。{natal.methodNotes[3]}</p>
      <p className="pc-caption">
        流年从立春算起，流月按十二节划分。交节与起运用东八区时间，事件按当日正午归入流月。干支与十神供回顾，不预测事件。
      </p>
      <div className="pc-eras">
        {decades.map((d) => {
          const open = expanded === d.startYear;
          const god = stemGod(dayMaster, d.ganzhi[0]);
          const within = markers.filter((m) => d.startYear <= m.year && m.year <= d.endYear);
          const year = d.years.find((y) => y.year === activeYear);
          return (
            <section key={d.startYear} className="pc-era">
              <h3>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => {
                    setExpanded(open ? undefined : d.startYear);
                    setActiveYear(undefined);
                  }}
                >
                  <span>
                    大运 {d.startYear}–{d.endYear}
                  </span>
                  <b>{d.ganzhi}</b>
                  <span>
                    {god} · {TEN_GOD_GUIDANCE[god].theme}
                  </span>
                  <small>
                    虚岁 {d.startAge}–{d.endAge}
                  </small>
                  <MarkerCount count={within.length} />
                  <ChevronDown size={17} aria-hidden />
                </button>
              </h3>
              {open && (
                <div className="pc-years">
                  <h4>
                    流年 <span>选一年展开流月</span>
                  </h4>
                  <div className="pc-year-grid">
                    {d.years.map((y) => (
                      <button
                        key={y.year}
                        type="button"
                        aria-expanded={y.year === activeYear}
                        onClick={() => setActiveYear(y.year === activeYear ? undefined : y.year)}
                      >
                        <span>流年 {y.year} </span>
                        <b>{y.ganzhi}</b>
                        <small>
                          {stemGod(dayMaster, y.ganzhi[0])} · 虚岁 {y.age}
                        </small>
                        <MarkerCount count={within.filter((m) => m.year === y.year).length} />
                      </button>
                    ))}
                  </div>
                  {year && (
                    <MonthList
                      year={year}
                      master={dayMaster}
                      markers={within.filter((m) => m.year === year.year)}
                    />
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
      <p className="pc-caption">
        按排运表的年份展示，首年包含起运时刻前的节令。可查看的公历日期限于 1901–2099 年。
      </p>
      <EventLedger events={events} onEvents={onEvents} />
    </section>
  );
}

export default function LifeTimeline(props: TimelineProps) {
  if (!props.profile.gender) return <p role="alert">请先在档案中设置排运性别。</p>;
  return <Timeline key={props.profile.id} {...props} />;
}
