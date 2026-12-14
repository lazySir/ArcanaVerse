import { useQuestion } from '../lib/question';
import { personalChart } from '../engine/personal-calendar';
import type { Profile } from '../lib/profiles';
import ProfilePicker from './ProfilePicker';
import { ReadingGuide } from './ReadingGuide';
import { ReportActions } from './ReportActions';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, ScrollText, Sparkles } from 'lucide-react';
import { baziReadingForDate, baziDaily, meihuaDaily, tarotDaily } from '../engine/method-daily';
import type { DailyMethod, MethodDailyReading } from '../engine/method-daily';
import { preferredScrollBehavior } from '../lib/motion';
import { dateInDailyZone } from '../engine/daily';
import { READING_FOCUSES } from '../engine/interpretation';
import type { ReadingFocus } from '../engine/interpretation';
import type { DrawnCard } from '../engine/western';
import ResultReading from './ResultReading';
import { SnapshotView } from './SnapshotView';
import TarotSetup, {
  createTarotSetup,
  prepareTarotInput,
  storedTarotPositions,
  TarotResultContext,
  tarotSubmitLabel,
} from './TarotSetup';
import './daily-method.css';

const methods = [
  { id: 'bazi', label: '八字看今日', hint: '用出生年月日时排四柱，再看当天干支。' },
  { id: 'tarot', label: '塔罗问今日', hint: '带着今天的问题，选牌阵抽牌或录入实体牌。' },
  { id: 'meihua', label: '梅花看今日', hint: '围绕今天的一件事，报两个数起卦。' },
] as const;

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function ActualCalculation({ reading }: { reading: MethodDailyReading }) {
  const raw = reading.raw;
  if (reading.method === 'bazi') {
    const pillars = Array.isArray(raw.pillars) ? raw.pillars.map(record) : [];
    const daily = record(raw.dailyCalendar);
    return (
      <div className="dm-actual dm-pillars" aria-label="实际四柱与流日">
        {pillars.map((pillar, index) => (
          <div key={index}>
            <span>{String(pillar.name || ['年柱', '月柱', '日柱', '时柱'][index])}</span>
            <strong>{String(pillar.ganzhi || '')}</strong>
          </div>
        ))}
        <div className="dm-current-day">
          <span>所看之日</span>
          <strong>{String(daily.dayGanzhi || reading.date)}</strong>
        </div>
      </div>
    );
  }
  if (reading.method === 'tarot') {
    const cards = Array.isArray(raw.cards) ? (raw.cards as DrawnCard[]) : [];
    const positions = storedTarotPositions(raw, cards.length);
    return (
      <div
        className={`dm-actual dm-cards ${cards.length === 1 ? 'dm-cards-single' : cards.length === 5 ? 'dm-cards-five' : ''}`}
        aria-label="本次实际抽到的牌"
      >
        {cards.map((card, index) => (
          <div key={card.id} data-card-id={card.id}>
            <span>
              第{index + 1}张 · {positions[index]?.label} · {card.reversed ? '逆位' : '正位'}
            </span>
            <span className="dm-card-symbol" aria-hidden="true">
              {card.symbol}
            </span>
            <strong>{card.name}</strong>
            <small>{card.keyword}</small>
            {positions[index]?.prompt && (
              <small className="dm-position-prompt">{positions[index].prompt}</small>
            )}
          </div>
        ))}
      </div>
    );
  }
  const original = record(raw.original);
  const changed = record(raw.changed);
  const moving = Array.isArray(raw.moving) ? raw.moving.join('、') : '';
  return (
    <div className="dm-actual dm-hexagram" aria-label="实际起出的卦象">
      <div>
        <span>本卦</span>
        <strong>{String(original.name || '')}</strong>
      </div>
      <div>
        <span>动爻</span>
        <strong>{moving ? `第${moving}爻` : '无'}</strong>
      </div>
      <div>
        <span>变卦</span>
        <strong>{String(changed.name || '')}</strong>
      </div>
    </div>
  );
}

export function DailyMethodResult({
  reading,
  onUseAction,
  snapshot = false,
}: {
  reading: MethodDailyReading;
  onUseAction?: (text: string) => void;
  snapshot?: boolean;
}) {
  const toolId = reading.method === 'meihua' ? 'meihua' : reading.method;
  const scope = {
    bazi: '按本次四柱与当天干支读取。',
    tarot: '日期是问题范围，解读基于本次抽到的牌。',
    meihua: '按本次报数起卦与当天历法读取。',
  }[reading.method];
  return (
    <section className="daily-method-result" aria-label={snapshot ? '此前测算快照' : '今日测算结果'}>
      <div className="dm-result-kicker">
        <ScrollText size={16} aria-hidden="true" />
        <span>{reading.contextLabel}</span>
      </div>
      <p className="dm-range">测算范围：{reading.date} 当日 · 东八区</p>
      {typeof reading.raw.question === 'string' && (
        <p className="dm-submitted-question">
          <span>本次所问</span>
          {reading.raw.question}
        </p>
      )}
      {reading.method === 'tarot' && <TarotResultContext data={reading.raw} />}
      <ActualCalculation reading={reading} />
      <h3 id={snapshot ? undefined : 'daily-method-result-heading'} tabIndex={snapshot ? undefined : -1}>
        {reading.title}
      </h3>
      <p className="dm-verdict">{reading.verdict}</p>
      <div className="dm-advice" role="group" aria-label="本次宜忌">
        <div>
          <h4>宜</h4>
          <ul>
            {reading.suitable.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
        <div className="dm-avoid">
          <h4>忌</h4>
          <ul>
            {reading.avoid.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
      </div>
      {onUseAction && (
        <button
          type="button"
          className="text-link dm-use-action"
          onClick={() => onUseAction(reading.suitable.join('；'))}
        >
          把本次的宜记下来 <ArrowRight size={15} aria-hidden="true" />
        </button>
      )}
      <p className="dm-boundary">{scope}</p>
      <ReadingGuide reading={reading.reading} />
      <ReportActions reading={reading.reading} />
      <details className="dm-evidence">
        <summary>查看本次测算依据</summary>
        <p>{reading.boundary}</p>
        <ul>
          {reading.evidence.map((text, index) => (
            <li key={index}>{text}</li>
          ))}
        </ul>
        <ResultReading
          hideGuide
          hideActions
          toolId={toolId}
          data={reading.raw}
          savedReading={reading.reading}
        />
        <small>测算版本 {reading.version}</small>
      </details>
      <details className="dm-raw">
        <summary>查看本次排盘与计算结果</summary>
        <SnapshotView data={reading.raw} />
      </details>
    </section>
  );
}

export default function DailyMethodForm({
  date,
  reading,
  onReadingChange,
  onUseAction,
}: {
  date: string;
  reading: MethodDailyReading | null;
  onReadingChange: (reading: MethodDailyReading | null) => void;
  onUseAction: (text: string) => void;
}) {
  const incoming = useQuestion('today');
  const [profile, setProfile] = useState<Profile>();
  const [method, setMethod] = useState<DailyMethod | null>(incoming?.method ?? null);
  const [birthDate, setBirthDate] = useState('');
  const [time, setTime] = useState('');
  const [daySect, setDaySect] = useState<1 | 2>(2);
  const [tarotQuestion, setTarotQuestion] = useState(incoming?.method === 'tarot' ? incoming.question : '');
  const [focus, setFocus] = useState<ReadingFocus>(incoming?.focus ?? 'work');
  const [tarotSetup, setTarotSetup] = useState(createTarotSetup);
  const [meihuaQuestion, setMeihuaQuestion] = useState(
    incoming?.method === 'meihua' ? incoming.question : '',
  );
  const [upperSeed, setUpperSeed] = useState('');
  const [lowerSeed, setLowerSeed] = useState('');
  const [error, setError] = useState('');
  const [invalidated, setInvalidated] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const today = dateInDailyZone();
  const latestBirthDate = date < today ? date : today;

  useEffect(() => {
    if (!reading || completedCount === 0) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById('daily-method-result-heading')?.focus({ preventScroll: true });
      document
        .getElementById('daily-method-result')
        ?.scrollIntoView({ block: 'start', behavior: preferredScrollBehavior() });
    });
    return () => cancelAnimationFrame(frame);
  }, [reading, completedCount]);

  function invalidate() {
    if (reading) setInvalidated(true);
    onReadingChange(null);
    setError('');
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!method) return;
    try {
      let result: MethodDailyReading;
      if (method === 'bazi') {
        result = profile
          ? baziReadingForDate(date, personalChart(profile))
          : baziDaily(date, { date: birthDate, time, daySect });
      } else if (method === 'tarot') {
        if (!tarotQuestion.trim()) throw new Error('先写下今天想问的事，再抽牌。');
        result = tarotDaily(date, { question: tarotQuestion, focus, ...prepareTarotInput(tarotSetup) });
      } else {
        result = meihuaDaily(date, {
          question: meihuaQuestion,
          upperSeed: Number(upperSeed),
          lowerSeed: Number(lowerSeed),
        });
      }
      onReadingChange(result);
      setError('');
      setInvalidated(false);
      setCompletedCount((count) => count + 1);
    } catch (failure) {
      onReadingChange(null);
      setError(failure instanceof Error ? failure.message : '本次测算未完成，请检查资料后重试。');
    }
  }

  return (
    <section className="today-method" aria-labelledby="daily-method-heading">
      <div className="today-section-head">
        <div>
          <span className="eyebrow">CHOOSE HOW TO READ YOUR DAY</span>
          <h2 id="daily-method-heading">先选一种方式，看看今天</h2>
        </div>
        <Sparkles size={24} aria-hidden="true" />
      </div>
      <p className="dm-intro">先按你选的方式排盘、抽牌或起卦，再给你今天的判断、宜忌与提醒。</p>
      <div className="dm-methods" role="group" aria-label="选择测算方式">
        {methods.map((item) => (
          <button
            type="button"
            key={item.id}
            aria-label={item.label}
            aria-pressed={method === item.id}
            onClick={() => {
              if (method !== item.id) {
                invalidate();
                setMethod(item.id);
              }
            }}
          >
            <strong>{item.label}</strong>
            <span>{item.hint}</span>
          </button>
        ))}
      </div>
      {!method && <p className="dm-form-note dm-choose-note">请选择上方一种方式，再填写对应资料。</p>}
      {method && (
        <form
          className="dm-form"
          onSubmit={submit}
          aria-label={methods.find((item) => item.id === method)?.label + '资料'}
        >
          <p className="dm-form-range">本次看 {date} 这一天</p>
          {method === 'bazi' && (
            <>
              <ProfilePicker
                onPick={(p) => {
                  invalidate();
                  setProfile(p);
                }}
              />
              {profile ? (
                <div className="dm-form-note">
                  <p>
                    已带入 {profile.date} {profile.time} · {profile.timeZone} ·{' '}
                    {profile.clockBasis === 'utc8'
                      ? '东八区标准时'
                      : profile.clockBasis === 'apparentSolar'
                        ? '真太阳时'
                        : '地方平太阳时'}{' '}
                    · {profile.daySect === 2 ? '00:00' : '23:00'} 换日
                  </p>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => {
                      invalidate();
                      setProfile(undefined);
                    }}
                  >
                    改为手动填写
                  </button>
                </div>
              ) : (
                <>
                  <div className="dm-field-grid">
                    <label className="field">
                      <span>出生日期 · 公历东八区</span>
                      <input
                        type="date"
                        required
                        min="1901-01-01"
                        max={latestBirthDate}
                        value={birthDate}
                        onChange={(event) => {
                          invalidate();
                          setBirthDate(event.target.value);
                        }}
                      />
                    </label>
                    <label className="field">
                      <span>出生时间 · 东八区</span>
                      <input
                        type="time"
                        required
                        value={time}
                        onChange={(event) => {
                          invalidate();
                          setTime(event.target.value);
                        }}
                      />
                    </label>
                    <label className="field">
                      <span>换日规则</span>
                      <select
                        value={daySect}
                        onChange={(event) => {
                          invalidate();
                          setDaySect(Number(event.target.value) as 1 | 2);
                        }}
                      >
                        <option value="2">00:00 换日</option>
                        <option value="1">23:00 换日</option>
                      </select>
                    </label>
                  </div>
                  <p className="dm-form-note">
                    请填写自己的出生资料；时刻按东八区钟表时间使用。海外出生可先
                    <a href="#/workshop/time">换算时间</a>。资料随本次测算保留在本机。
                  </p>
                </>
              )}
              <button className="button primary" type="submit">
                排出八字，看今日 <ArrowRight size={16} aria-hidden="true" />
              </button>
            </>
          )}
          {method === 'tarot' && (
            <>
              <label className="field">
                <span>今天想问什么？</span>
                <textarea
                  required
                  rows={3}
                  maxLength={500}
                  value={tarotQuestion}
                  placeholder="例如：今天和对方沟通这件事，适合怎样开口？"
                  onChange={(event) => {
                    invalidate();
                    setTarotQuestion(event.target.value);
                  }}
                />
              </label>
              <label className="field dm-focus-field">
                <span>这次关注的方面</span>
                <select
                  value={focus}
                  onChange={(event) => {
                    invalidate();
                    setFocus(event.target.value as ReadingFocus);
                  }}
                >
                  {READING_FOCUSES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <TarotSetup
                value={tarotSetup}
                onChange={(value) => {
                  invalidate();
                  setTarotSetup(value);
                }}
              />
              <p className="dm-form-note">
                所选日期是问题的时间范围；解读根据实际牌面、牌位与所选方面组织，问题原文会保留。关系牌阵用于沟通练习，双方案牌阵不替你判定输赢。
              </p>
              <button className="button primary" type="submit">
                {tarotSubmitLabel(tarotSetup, true)} <Sparkles size={16} aria-hidden="true" />
              </button>
            </>
          )}
          {method === 'meihua' && (
            <>
              <label className="field">
                <span>今天想问什么？</span>
                <textarea
                  required
                  rows={3}
                  maxLength={500}
                  value={meihuaQuestion}
                  placeholder="写下今天要面对的一件事。"
                  onChange={(event) => {
                    invalidate();
                    setMeihuaQuestion(event.target.value);
                  }}
                />
              </label>
              <div className="dm-field-grid">
                <label className="field">
                  <span>第一个数</span>
                  <input
                    required
                    type="number"
                    min="1"
                    max="1000000000"
                    step="1"
                    inputMode="numeric"
                    value={upperSeed}
                    onChange={(event) => {
                      invalidate();
                      setUpperSeed(event.target.value);
                    }}
                  />
                </label>
                <label className="field">
                  <span>第二个数</span>
                  <input
                    required
                    type="number"
                    min="1"
                    max="1000000000"
                    step="1"
                    inputMode="numeric"
                    value={lowerSeed}
                    onChange={(event) => {
                      invalidate();
                      setLowerSeed(event.target.value);
                    }}
                  />
                </label>
              </div>
              <p className="dm-form-note">
                各报一个1至10亿的整数：第一数取上卦，第二数取下卦，两数之和取动爻；按 {date} 读取当天历法。
              </p>
              <button className="button primary" type="submit">
                以数起卦，看今日 <ArrowRight size={16} aria-hidden="true" />
              </button>
            </>
          )}
          {error && (
            <p className="dm-error" role="alert">
              {error}
            </p>
          )}
          {invalidated && !reading && !error && (
            <p className="dm-invalidated" role="status">
              资料已改变，请重新测算后查看本次结果。
            </p>
          )}
        </form>
      )}
      <p className="dm-status" role="status" aria-atomic="true">
        {reading && completedCount > 0
          ? `第${completedCount}次今日测算已完成，可查看结论、宜忌与测算依据。`
          : ''}
      </p>
      {reading && (
        <div id="daily-method-result">
          <DailyMethodResult reading={reading} onUseAction={onUseAction} />
        </div>
      )}
    </section>
  );
}
