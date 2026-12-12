import { ArrowRight, CalendarDays, ScrollText } from 'lucide-react';
import type { FortuneReading as FortuneReadingData } from '../engine/fortune';
import './fortune-reading.css';

const domains = [
  { id: 'work', label: '工作与学业' },
  { id: 'relationships', label: '人际与感情' },
  { id: 'money', label: '收支与花费' },
] as const;

function dateLabel(date: string) {
  return Number(date.slice(5, 7)) + '月' + Number(date.slice(8, 10)) + '日';
}

export default function FortuneReading({
  reading,
  onUseAction,
}: {
  reading: FortuneReadingData;
  onUseAction?: (text: string) => void;
}) {
  return (
    <section className="fortune-reading" aria-label="近期运势解读">
      <header className="fortune-verdict">
        <div className="fortune-kicker">
          <span>
            <ScrollText size={15} aria-hidden="true" />
            先说结论
          </span>
          <time dateTime={reading.date}>{dateLabel(reading.date)}</time>
        </div>
        <h3>{reading.headline}</h3>
        <p>{reading.verdict}</p>
      </header>

      <div className="fortune-dos" role="group" aria-label="今日宜忌">
        <div className="fortune-do">
          <h4>宜</h4>
          <ul>
            {reading.suitable.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
        <div className="fortune-dont">
          <h4>忌</h4>
          <ul>
            {reading.avoid.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="fortune-domains" role="group" aria-label="分项解读">
        {domains.map(({ id, label }) => (
          <article key={id}>
            <h4>{label}</h4>
            <p>{reading.domains[id]}</p>
          </article>
        ))}
      </div>

      <section className="fortune-upcoming" aria-label="近期事项提醒">
        <div className="fortune-upcoming-heading">
          <h4>
            <CalendarDays size={17} aria-hidden="true" />
            最近留意这几件事
          </h4>
          <span>
            {dateLabel(reading.date)} — {dateLabel(reading.periodEnd)}
          </span>
        </div>
        <p className="fortune-context">可能遇到的日常情境</p>
        <ol>
          {reading.upcoming.map((entry) => (
            <li key={entry.date + '-' + entry.god}>
              <time dateTime={entry.date}>{dateLabel(entry.date)}</time>
              <div>
                <h5>{entry.title}</h5>
                <p>{entry.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <footer className="fortune-footer">
        {onUseAction && (
          <button
            type="button"
            className="text-link"
            onClick={() => onUseAction(reading.suitable.join('；'))}
          >
            把今天的宜记下来
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
        <p>传统象征解读，供娱乐与日常参考。</p>
        <details className="fortune-evidence">
          <summary>看这几句从哪里来</summary>
          <p>
            按生日与所选日期的日干关系组织批语与宜忌，再逐日查看这段时间的主题。日期是阅读范围，不是事件发生的保证；这也不是完整八字流日判断。
          </p>
          <ul>
            {reading.evidence.map((text, index) => (
              <li key={index}>{text}</li>
            ))}
          </ul>
          <ul>
            {reading.upcoming.map((entry) => (
              <li key={entry.date}>
                <strong>
                  {entry.date} · {entry.god}
                </strong>
                {entry.evidence}
              </li>
            ))}
          </ul>
          <small>解读版本 {reading.version}</small>
        </details>
      </footer>
    </section>
  );
}
