import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpenText, Lightbulb, RotateCcw } from 'lucide-react';
import {
  HEXAGRAM_NOTES,
  MAJOR_STAR_GUIDANCE,
  PALACE_THEMES,
  PLANET_THEMES,
  SIGN_STYLES,
  TEN_GOD_GUIDANCE,
} from '../data/interpretation-content';
import { TAROT_CONCLUSIONS } from '../data/interpretation-conclusions';
import { sources } from '../data/knowledge';
import { ZHOUYI } from '../data/zhouyi';
import { dateInDailyZone } from '../engine/daily';
import { dailyExercise, type LearningTopic } from '../engine/reading-guide';
import { TAROT_DECK } from '../engine/western';
import { Symbol } from './Symbol';
import './learning.css';

const subjects = [
  {
    id: 'bazi',
    name: '八字十神',
    symbol: 'pillars',
    references: ['sanming', 'lunar-engine'],
    lesson: TenGods,
  },
  {
    id: 'ziwei',
    name: '紫微斗数',
    symbol: 'stars',
    references: ['ziwei-classic', 'iztro-engine'],
    lesson: Ziwei,
  },
  { id: 'tarot', name: '塔罗', symbol: 'tarot', references: ['waite', 'tarot-history'], lesson: Tarot },
  { id: 'iching', name: '周易', symbol: 'iching', references: ['zhouyi', 'benyi'], lesson: Zhouyi },
  {
    id: 'astrology',
    name: '西方占星',
    symbol: 'zodiac',
    references: ['tetrabiblos', 'astronomy-engine'],
    lesson: Astrology,
  },
] as const;

function Choices({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: string[];
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="learn-choices" role="group" aria-label={label}>
      {values.map((name) => (
        <button type="button" key={name} aria-pressed={value === name} onClick={() => onChange(name)}>
          {name}
        </button>
      ))}
    </div>
  );
}

function Note({
  title,
  detail,
  prompt,
  exercise,
}: {
  title: string;
  detail: string;
  prompt: string;
  exercise?: string;
}) {
  return (
    <div className="learn-note" aria-live="polite">
      <span className="learn-kicker">本站研读笔记</span>
      <h3>{title}</h3>
      <p>{detail}</p>
      <div className="learn-practice">
        <Lightbulb size={17} aria-hidden="true" />
        <div>
          <p>{prompt}</p>
          {exercise && <p>{exercise}</p>}
        </div>
      </div>
    </div>
  );
}

function TenGods() {
  const [god, setGod] = useState('比肩');
  const note = TEN_GOD_GUIDANCE[god];
  return (
    <>
      <p>日干也叫日主。选一个十神，看看另一个天干与日主之间的五行、阴阳关系。</p>
      <Choices
        label="选择十神"
        values={Object.keys(TEN_GOD_GUIDANCE).filter((name) => name !== '偏官')}
        value={god}
        onChange={setGod}
      />
      <Note
        title={`${god} · ${note.theme}`}
        detail={note.meaning}
        prompt={note.question}
        exercise={note.action}
      />
    </>
  );
}

function Ziwei() {
  const [star, setStar] = useState('紫微');
  const [palace, setPalace] = useState('命宫');
  const note = MAJOR_STAR_GUIDANCE[star];
  return (
    <>
      <p>宫位指向生活中的一个领域，主星提供观察角度。试着只换其中一项，看看读法怎么变。</p>
      <div className="learn-pair">
        <label>
          主星
          <select value={star} onChange={(event) => setStar(event.target.value)}>
            {Object.keys(MAJOR_STAR_GUIDANCE).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          宫位
          <select value={palace} onChange={(event) => setPalace(event.target.value)}>
            {Object.keys(PALACE_THEMES)
              .filter((name) => name.endsWith('宫') && name !== '事业宫')
              .map((name) => (
                <option key={name}>{name}</option>
              ))}
          </select>
        </label>
      </div>
      <Note
        title={`${star}在${palace} · ${note.theme}`}
        detail={`${palace}关注${PALACE_THEMES[palace]}。${note.meaning}`}
        prompt={note.action}
        exercise="换一个宫位，再想想这个问题会涉及哪些不同的人或事。"
      />
      <p className="learn-hint">这里可以自由组合示例。实际读盘还要核对安星规则和其他宫位。</p>
    </>
  );
}

function Tarot() {
  const [index, setIndex] = useState(0);
  const [orientation, setOrientation] = useState('正位');
  const card = TAROT_DECK[index];
  const note = TAROT_CONCLUSIONS[card.id][orientation === '正位' ? 'upright' : 'reversed'];
  return (
    <>
      <p>在 78 张牌里选一张，切换正逆位，比较同一主题可以提出的两种问题。</p>
      <div className="learn-pair">
        <label>
          牌面
          <select value={index} onChange={(event) => setIndex(Number(event.target.value))}>
            {TAROT_DECK.map((entry, i) => (
              <option key={entry.id} value={i}>
                {entry.name} · {entry.english}
              </option>
            ))}
          </select>
        </label>
        <Choices label="牌面朝向" values={['正位', '逆位']} value={orientation} onChange={setOrientation} />
      </div>
      <Note
        title={`${card.name}（${orientation}） · ${card.keyword}`}
        detail={note.verdict}
        prompt={card.prompt}
        exercise={`可以尝试「${note.suitable[0]}」，也留意自己有没有「${note.avoid[0]}」。`}
      />
      <p className="learn-hint">这里沿用本站的中文牌义练习。逆位可以提示受阻、内在感受或值得重看的地方。</p>
    </>
  );
}

function Zhouyi() {
  const [index, setIndex] = useState(0);
  const [position, setPosition] = useState(0);
  const text = ZHOUYI[index];
  const [theme, meaning, action] = HEXAGRAM_NOTES[index];
  return (
    <>
      <p>先读一卦的卦辞，再从卦图下方选爻。对照两处原文，找出情境变化的词。</p>
      <label>
        六十四卦
        <select value={index} onChange={(event) => setIndex(Number(event.target.value))}>
          {ZHOUYI.map((entry, i) => (
            <option value={i} key={entry.number}>
              第 {entry.number} 卦 · {entry.name}
            </option>
          ))}
        </select>
      </label>
      <div className="learn-classic">
        <div className="learn-lines" role="group" aria-label="选择爻位，自下而上排列">
          {text.lines.map((line, i) => (
            <button type="button" key={i} aria-pressed={position === i} onClick={() => setPosition(i)}>
              <span
                className={line.slice(0, 2).includes('六') ? 'learn-yin' : 'learn-yang'}
                aria-hidden="true"
              />
              {line.slice(0, 2)}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <span className="learn-kicker">卦辞原文</span>
          <blockquote>{text.judgment}</blockquote>
          <span className="learn-kicker">第 {position + 1} 爻 · 爻辞原文</span>
          <blockquote>{text.lines[position]}</blockquote>
          {text.extra.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <a href={text.source} target="_blank" rel="noreferrer">
            《周易》{text.name} · 修订 {text.revision} <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
      <Note title={theme} detail={meaning} prompt={action} />
      <p className="learn-hint">笔记概括整卦。单击爻位只切换所读原文，不起卦、不推算日期。</p>
    </>
  );
}

function Astrology() {
  const [planet, setPlanet] = useState('水星');
  const [sign, setSign] = useState('双子座');
  const theme = PLANET_THEMES[planet];
  const style = SIGN_STYLES[sign];
  return (
    <>
      <p>用天体选一个主题，再用星座描述表达方式。换一组符号，看看哪一部分跟着改变。</p>
      <div className="learn-pair">
        <label>
          天体与交点
          <select value={planet} onChange={(event) => setPlanet(event.target.value)}>
            {Object.keys(PLANET_THEMES).map((key) => (
              <option key={key}>{key}</option>
            ))}
          </select>
        </label>
        <label>
          星座
          <select value={sign} onChange={(event) => setSign(event.target.value)}>
            {Object.keys(SIGN_STYLES).map((key) => (
              <option key={key}>{key}</option>
            ))}
          </select>
        </label>
      </div>
      <Note
        title={`${planet}在${sign}`}
        detail={`用${planet}观察「${theme}」，再借${sign}的「${style}」描述一种可能的表现。`}
        prompt={`想一个与「${theme}」有关的片段。当时你是怎样做的？`}
        exercise="找一处贴合的细节，再找一处相反的例子。"
      />
      <p className="learn-hint">
        这里练习现代象征读法。实际落座由时刻与黄道基准决定，坐标精度无法验证性格推断。
      </p>
    </>
  );
}

export default function LearningRoom() {
  const [subject, setSubject] = useState<LearningTopic>('bazi');
  const [exerciseDay, setExerciseDay] = useState(() => dateInDailyZone());
  const exercise = dailyExercise(exerciseDay);
  const active = subjects.find((item) => item.id === subject)!;
  const Lesson = active.lesson;
  const today = dateInDailyZone();
  const answer = exercise.answer;
  const [choice, setChoice] = useState('');
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    setExerciseDay(today);
    setChoice('');
    setRevealed(false);
  }, [today]);
  return (
    <div className="learning-room">
      <section className="learn-welcome">
        <span className="eyebrow">READING LAB · LOCAL STUDY</span>
        <h2>把结果变成可复核的知识</h2>
        <p>这里不替你下结论。用真实术语、原文入口和一个小练习，慢慢建立自己的读法。</p>
      </section>
      <nav className="learn-subjects" aria-label="学习主题">
        {subjects.map((item) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={subject === item.id}
            onClick={() => setSubject(item.id)}
          >
            <Symbol name={item.symbol} />
            <span>{item.name}</span>
          </button>
        ))}
      </nav>
      <section className="learn-panel" aria-labelledby="learn-topic-title">
        <div className="learn-panel-head">
          <div>
            <span className="learn-kicker">当前主题</span>
            <h2 id="learn-topic-title">{active.name}</h2>
          </div>
          <a href={`#/library/${active.id}`} className="learn-link">
            知识典藏 <ArrowRight size={14} aria-hidden="true" />
          </a>
        </div>
        <Lesson />
        <div className="learn-reference">
          <span>
            <BookOpenText size={16} aria-hidden="true" />
            再去看
          </span>
          {active.references.map((id) => {
            const source = sources.find((item) => item.id === id);
            return source ? (
              <a key={id} href={source.url} target="_blank" rel="noreferrer">
                {source.title}
                <ArrowUpRight size={13} aria-hidden="true" />
              </a>
            ) : null;
          })}
          {active.id !== 'astrology' && (
            <a href={`#/workshop/${active.id}`}>
              打开计算工具
              <ArrowRight size={13} aria-hidden="true" />
            </a>
          )}
        </div>
      </section>
      <section className="learn-exercise" aria-labelledby="daily-exercise-title">
        <div className="learn-panel-head">
          <div>
            <span className="learn-kicker">{exerciseDay === today ? `${today} · 每日一题` : '延伸练习'}</span>
            <h2 id="daily-exercise-title">先选一个，再看解释</h2>
          </div>
          <button
            className="learn-reset"
            type="button"
            onClick={() => {
              setExerciseDay(today);
              setChoice('');
              setRevealed(false);
            }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            重置
          </button>
        </div>
        <p>{exercise.question}</p>
        <div className="learn-answer-options" role="group" aria-label="每日一题选项">
          {exercise.choices.map((option) => (
            <button
              type="button"
              key={option}
              aria-pressed={choice === option}
              onClick={() => {
                setChoice(option);
                setRevealed(true);
              }}
            >
              {option}
            </button>
          ))}
        </div>
        {revealed && (
          <div className={choice === answer ? 'learn-result correct' : 'learn-result'} role="status">
            <strong>{choice === answer ? '答对了' : `再核对一次：答案是「${answer}」`}</strong>
            <p>{exercise.explanation}</p>
          </div>
        )}
        <button
          className="text-link"
          type="button"
          onClick={() => {
            setExerciseDay(nextDay(exerciseDay));
            setChoice('');
            setRevealed(false);
          }}
        >
          换一道练习 <ArrowRight size={14} aria-hidden="true" />
        </button>
      </section>
    </div>
  );
}

function nextDay(date: string) {
  return new Date(Date.parse(date + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
}
