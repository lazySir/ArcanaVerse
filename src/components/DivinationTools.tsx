import { useQuestion } from '../lib/question';
import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  analyzeHexagram,
  coinCast,
  dateOfficers,
  DIVINATION_SOURCES,
  DIVINATION_VERSION,
  meihua,
  meihuaTime,
  nameGrids,
} from '../engine/divination';
import type { Hexagram, HexResult } from '../engine/divination';
import './divination.css';
import FengshuiTools from './FengshuiTools';
import { ZHOUYI } from '../data/zhouyi';
import { FENGSHUI_SOURCES } from '../engine/fengshui';
import ResultReading, { withResultReading } from './ResultReading';
import { READING_FOCUSES } from '../engine/interpretation';
import type { ReadingFocus } from '../engine/interpretation';

type Props = { tool: string; onSave: (title: string, data: unknown) => boolean };
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const lineNames = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];
const lineValues = [
  { value: 6, label: '6 · 老阴（动）' },
  { value: 7, label: '7 · 少阳' },
  { value: 8, label: '8 · 少阴' },
  { value: 9, label: '9 · 老阳（动）' },
];
function withDivinationProvenance(tool: string, data: unknown) {
  const value = data as Record<string, unknown>;
  const hex = ['iching', 'liuyao', 'meihua'].includes(tool) ? (value as unknown as HexResult) : undefined;
  const texts = hex
    ? { original: ZHOUYI[hex.original.number - 1], changed: ZHOUYI[hex.changed.number - 1] }
    : undefined;
  const ruleSources =
    tool === 'fengshui'
      ? [...FENGSHUI_SOURCES, DIVINATION_SOURCES.gua]
      : tool === 'name'
        ? [
            {
              title: '熊崎健翁《最新姓名学：開運の礎》五格剖象',
              url: 'https://dl.ndl.go.jp/pid/1107089/1/68',
            },
            { title: '单姓、单名虚数规则', url: 'https://dl.ndl.go.jp/pid/1107089/1/70' },
            { title: '取末位规则', url: 'https://dl.ndl.go.jp/pid/1107089/1/75' },
            { title: '熊崎式姓名学大奥義：数与五行（71页）', url: 'https://dl.ndl.go.jp/pid/1104872/1/40' },
            { title: '熊崎式姓名学大奥義：数与五行（72页）', url: 'https://dl.ndl.go.jp/pid/1104872/1/41' },
          ]
        : tool === 'date-selection'
          ? [DIVINATION_SOURCES.calendar]
          : tool === 'liuyao'
            ? [
                DIVINATION_SOURCES.iching,
                DIVINATION_SOURCES.liuyao,
                DIVINATION_SOURCES.najia,
                DIVINATION_SOURCES.calendar,
              ]
            : [DIVINATION_SOURCES.iching, DIVINATION_SOURCES.meihua, DIVINATION_SOURCES.calendar];
  const methodNotes =
    tool === 'fengshui'
      ? [
          '三元下卦或沈氏替卦依 chart.method；运数、朝向、同元取山、阴阳顺逆与替星推导随 chart 保存。',
          value.gua
            ? '八宅以命卦和坐山宅卦分别起伏位，八方顺布大游年；命卦以立春为年界，所选年界与公式随 gua 保存。'
            : '本次未启用个人命卦；只按坐山宅卦起伏位，八方顺布大游年，不使用出生资料。',
        ]
      : tool === 'name'
        ? [
            '手工核定笔画；熊崎五格基础公式及单姓、单名加虚数规则随 formulas 保存。',
            '三才按天、人、地格尾数映射：1/2木、3/4火、5/6土、7/8金、9/0水。配数据1931年原著71–72页，取末位据1939年原著影像75；不采用81数吉凶评分。',
          ]
        : tool === 'date-selection'
          ? [
              '中国历法日期，子正换日；建除采用 lunar-typescript getZhiXing，宜忌采用 getDayYi/getDayJi 默认 sect=1。',
              '节气交接按库的日期规则；无生辰配合、时辰择选或个人吉凶评分。',
            ]
          : [
              '爻序由下至上；6、9为动爻，老阴变阳、老阳变阴；互卦固定取二三四、三四五爻。',
              '日辰按输入中国历法日期，子正换日；六亲以本卦宫五行为参照，六神按日干排列。',
              tool === 'meihua'
                ? '起卦方式、原始报数或年支月日时序数、体用关系随结果保存；年月日时法闰月沿用原月序。'
                : '起卦方式随 method 保存；随机三钱法使用 Web Crypto，6/7/8/9概率为1/8、3/8、3/8、1/8。',
              '本卦与之卦原文、来源页面、修订号随 texts 保存；不自动套用多动爻断法。',
            ];
  const usesLunar = hex !== undefined || tool === 'date-selection';
  return {
    ...value,
    ...(texts ? { texts } : {}),
    provenance: {
      schemaVersion: 1,
      ruleVersion: DIVINATION_VERSION,
      engines: { ArcanaVerse: '1.0.0', ...(usesLunar ? { 'lunar-typescript': '1.8.7' } : {}) },
      sourceUrls: [
        ...new Set([
          ...ruleSources.map((source) => source.url),
          ...(texts ? [texts.original.source, texts.changed.source] : []),
        ]),
      ],
      methodNotes,
    },
  };
}
function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small className="muted">{hint}</small>}
    </label>
  );
}
function ErrorMessage({ error }: { error: string }) {
  return error ? (
    <p className="notice dv-error" role="alert">
      {error}
    </p>
  ) : null;
}
function Sources({ names, children }: { names: (keyof typeof DIVINATION_SOURCES)[]; children?: ReactNode }) {
  return (
    <div className="source-note dv-sources">
      <p>{DIVINATION_VERSION}</p>
      {children}
      <p>
        规则来源：
        {names.map((name, i) => (
          <span key={name}>
            {i > 0 && ' · '}
            <a href={DIVINATION_SOURCES[name].url} target="_blank" rel="noreferrer">
              {DIVINATION_SOURCES[name].title}
            </a>
          </span>
        ))}
      </p>
    </div>
  );
}
function HexFigure({ hex, title, moving = [] }: { hex: Hexagram; title: string; moving?: number[] }) {
  return (
    <div className="dv-hex-card">
      <span className="eyebrow">{title}</span>
      <div
        className="dv-hex"
        role="img"
        aria-label={`${hex.fullName}，由下至上${hex.lines.map((x) => (x ? '阳' : '阴')).join('、')}`}
      >
        {[...hex.lines].reverse().map((line, visualIndex) => (
          <div
            key={visualIndex}
            className={`dv-yao ${line ? 'is-yang' : 'is-yin'} ${moving.includes(6 - visualIndex) ? 'is-moving' : ''}`}
          >
            <i />
            <i />
            <b>{moving.includes(6 - visualIndex) ? (line ? '○' : '×') : ''}</b>
          </div>
        ))}
      </div>
      <h3>{hex.fullName}</h3>
      <p className="muted">
        第 {hex.number} 卦 · {hex.upper.name}上 {hex.lower.name}下
      </p>
    </div>
  );
}
function HexSummary({ result }: { result: HexResult }) {
  return (
    <>
      <div className="dv-hex-trio">
        <HexFigure title="本卦 · 起点" hex={result.original} moving={result.moving} />
        <HexFigure title="互卦 · 中间四爻" hex={result.mutual} />
        <HexFigure title={result.moving.length ? '之卦 · 动爻变换' : '之卦 · 无动爻'} hex={result.changed} />
      </div>
      <p className="notice">
        {result.moving.length
          ? `动爻：${result.moving.map((x) => lineNames[x - 1]).join('、')}。老阴变阳，老阳变阴。`
          : '六爻皆静，本卦与之卦相同。'}{' '}
        互卦固定取二三四爻为下卦、三四五爻为上卦。
      </p>
    </>
  );
}
function ZhouyiText({ result }: { result: HexResult }) {
  const original = ZHOUYI[result.original.number - 1],
    changed = ZHOUYI[result.changed.number - 1];
  return (
    <div className="dv-classic">
      <h3>《周易》原文 · {original.name}</h3>
      <blockquote>{original.judgment}</blockquote>
      {result.moving.length > 0 && (
        <div>
          <span className="eyebrow">本卦动爻原文</span>
          {result.moving.map((line) => (
            <p key={line}>{original.lines[line - 1]}</p>
          ))}
        </div>
      )}
      {result.moving.length === 6 && original.extra.map((text) => <p key={text}>{text}</p>)}
      <details>
        <summary>展开本卦六条爻辞</summary>
        {original.lines.map((text, i) => (
          <p key={i}>{text}</p>
        ))}
      </details>
      {result.moving.length > 0 && (
        <details>
          <summary>之卦《{changed.name}》卦辞与六条爻辞</summary>
          <blockquote>{changed.judgment}</blockquote>
          {changed.lines.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
        </details>
      )}
      <small className="muted">
        保留底本文字与异体；这里提供原文阅读，不自动套用多动爻断法。
        <a href={original.source} target="_blank" rel="noreferrer">
          核对原文
        </a>{' '}
        · 版本 {original.revision}
      </small>
    </div>
  );
}
function HexTool({ tool, onSave }: Props) {
  const [cast, setCast] = useState([7, 7, 7, 7, 7, 7]);
  const [date, setDate] = useState(today);
  const [result, setResult] = useState<(HexResult & { question: string; focus?: ReadingFocus }) | null>(null);
  const [error, setError] = useState('');
  const [method, setMethod] = useState('手动录入');
  const incoming = useQuestion('workshop/' + tool);
  const [question, setQuestion] = useState(incoming?.question ?? '');
  const [focus, setFocus] = useState<ReadingFocus | ''>(incoming?.focus ?? '');
  const [dirty, setDirty] = useState(false);
  const liuyao = tool === 'liuyao';
  function calculate(values = cast, mode = '手动录入') {
    try {
      setResult({
        ...analyzeHexagram(values, date),
        question: question.trim(),
        ...(focus ? { focus } : {}),
      });
      setCast(values);
      setMethod(mode);
      setDirty(false);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <section className="tool-panel dv-tool">
      <div className="tool-form" onChange={() => setDirty(true)}>
        <div className="form-grid">
          <Field label="占问记录（选填）">
            <input
              value={question}
              maxLength={200}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="记录此刻想探索的主题"
            />
          </Field>
          <Field label="想从哪个生活角度看？（选填）">
            <select value={focus} onChange={(e) => setFocus(e.target.value as ReadingFocus | '')}>
              <option value="">综合阅读</option>
              {READING_FOCUSES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="起卦公历日期" hint="以中国历法日期为输入，子正换日；纳甲六神据日干排列。">
            <input
              type="date"
              value={date}
              min="1900-01-01"
              max="2100-12-31"
              required
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
        </div>
        <p className="muted">
          从初爻向上录入三枚钱币的点数和；6、9 为动爻。可手动输入，也可一次完成六次随机投掷。
        </p>
        <div className="dv-line-inputs">
          {cast.map((value, i) => (
            <Field key={i} label={`${lineNames[i]}${i === 0 ? ' · 最下方' : i === 5 ? ' · 最上方' : ''}`}>
              <select
                value={value}
                onChange={(e) => {
                  const next = [...cast];
                  next[i] = Number(e.target.value);
                  setCast(next);
                }}
              >
                {lineValues.map((v) => (
                  <option key={v.value} value={v.value}>
                    {v.label}
                  </option>
                ))}
              </select>
            </Field>
          ))}
        </div>
        <div className="dv-actions">
          <button type="button" className="button primary" onClick={() => calculate()}>
            排出{liuyao ? '六爻' : '卦象'}
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={() => {
              try {
                calculate(coinCast(), '浏览器安全随机 · 三钱六掷');
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            三钱随机起卦
          </button>
        </div>
        <ErrorMessage error={error} />
        <p className="muted dv-small">
          三钱法：每枚记 2 或 3；老阴、少阳、少阴、老阳的概率依次为 1/8、3/8、3/8、1/8。不是蓍草法。
        </p>
      </div>
      {result && (
        <div className="result-panel" aria-live="polite">
          {dirty && (
            <p className="notice" role="status">
              输入已更改，下方是上一次结果。请重新计算后保存。
            </p>
          )}
          <div className="result-heading">
            <div>
              <span className="eyebrow">{method}</span>
              <h2>
                {result.original.fullName}
                {result.moving.length > 0 ? ` 之 ${result.changed.fullName}` : ' · 静卦'}
              </h2>
            </div>
            <button
              type="button"
              className="button secondary"
              disabled={dirty}
              onClick={() =>
                onSave(`${liuyao ? '六爻' : '易经'} · ${result.original.fullName}`, {
                  ...result,
                  question: result.question,
                  ...(result.focus ? { focus: result.focus } : {}),
                  method,
                  tool,
                })
              }
            >
              保存记录
            </button>
          </div>
          {!dirty && <ResultReading toolId={tool} data={result} />}
          <HexSummary result={result} />
          <ZhouyiText result={result} />
          {liuyao && (
            <>
              <div className="result-grid">
                <div className="stat-box">
                  <span>卦宫</span>
                  <strong>
                    {result.palace.name}宫 · {result.palace.element}
                  </strong>
                  <small>{result.palace.stage}</small>
                </div>
                <div className="stat-box">
                  <span>月建 / 日辰</span>
                  <strong>
                    {result.month} / {result.day}
                  </strong>
                  <small>{result.date}</small>
                </div>
                <div className="stat-box">
                  <span>日旬空</span>
                  <strong>{result.emptyBranches}</strong>
                  <small>仅列历法标记</small>
                </div>
              </div>
              <div className="dv-table-wrap">
                <table className="data-table">
                  <caption>纳甲排盘 · 上爻在上，初爻在下</caption>
                  <thead>
                    <tr>
                      <th scope="col">爻位</th>
                      <th scope="col">六神</th>
                      <th scope="col">六亲</th>
                      <th scope="col">纳甲五行</th>
                      <th scope="col">原始爻</th>
                      <th scope="col">世应</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...result.rows].reverse().map((row) => (
                      <tr key={row.line}>
                        <th scope="row">{lineNames[row.line - 1]}</th>
                        <td>{row.spirit}</td>
                        <td>{row.relative}</td>
                        <td>
                          {row.stem}
                          {row.branch}
                          {row.element}
                        </td>
                        <td>
                          {row.value} · {row.yang ? '阳' : '阴'}
                          {row.moving ? '动' : ''}
                        </td>
                        <td>
                          {row.isWorld ? (
                            <span className="tag">世</span>
                          ) : row.isResponse ? (
                            <span className="tag">应</span>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted">
                六亲以本卦所属宫五行为“我”。此表完成本卦纳甲、六亲、六神、世应，不自动裁定用神或成败。
              </p>
            </>
          )}
          <Sources names={liuyao ? ['iching', 'liuyao', 'najia', 'calendar'] : ['iching', 'meihua']}>
            <p>
              六爻从下往上编号。互卦使用固定结构法；《梅花易数》另载“乾坤无互，互其变卦”的取法，本页未采用该分支。
            </p>
          </Sources>
        </div>
      )}
    </section>
  );
}
function MeihuaTool({ tool, onSave }: Props) {
  const [upper, setUpper] = useState('8'),
    [lower, setLower] = useState('1'),
    [moving, setMoving] = useState('');
  const [mode, setMode] = useState('number'),
    [yearBranch, setYearBranch] = useState('5'),
    [month, setMonth] = useState('12'),
    [day, setDay] = useState('17'),
    [hourBranch, setHourBranch] = useState('9');
  const [result, setResult] = useState<ReturnType<typeof meihua> | null>(null),
    [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      setResult(
        mode === 'time'
          ? meihuaTime(Number(yearBranch), Number(month), Number(day), Number(hourBranch))
          : meihua(Number(upper), Number(lower), moving === '' ? undefined : Number(moving)),
      );
      setDirty(false);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <section className="tool-panel dv-tool">
      <form className="tool-form" onSubmit={submit} onChange={() => setDirty(true)}>
        <Field label="起卦方式">
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="number">两数报数法</option>
            <option value="time">年月日时法 · 农历输入</option>
          </select>
        </Field>
        {mode === 'time' ? (
          <div className="form-grid">
            <Field label="农历年支">
              <select value={yearBranch} onChange={(e) => setYearBranch(e.target.value)}>
                {[...'子丑寅卯辰巳午未申酉戌亥'].map((b, i) => (
                  <option key={b} value={i + 1}>
                    {b} · {i + 1}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="农历月" hint="闰月沿用原月序，本页约定。">
              <input
                type="number"
                min="1"
                max="12"
                required
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </Field>
            <Field label="农历日">
              <input
                type="number"
                min="1"
                max="30"
                required
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />
            </Field>
            <Field label="时辰">
              <select value={hourBranch} onChange={(e) => setHourBranch(e.target.value)}>
                {[...'子丑寅卯辰巳午未申酉戌亥'].map((b, i) => (
                  <option key={b} value={i + 1}>
                    {b}时 · {i + 1}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        ) : (
          <div className="form-grid">
            <Field label="上卦报数">
              <input
                type="number"
                min="1"
                max="1000000000"
                step="1"
                value={upper}
                required
                onChange={(e) => setUpper(e.target.value)}
              />
            </Field>
            <Field label="下卦报数">
              <input
                type="number"
                min="1"
                max="1000000000"
                step="1"
                value={lower}
                required
                onChange={(e) => setLower(e.target.value)}
              />
            </Field>
            <Field label="动爻数（选填）" hint="留空采用两数之和；可输入另取的动爻总数。">
              <input
                type="number"
                min="1"
                max="2000000000"
                step="1"
                value={moving}
                onChange={(e) => setMoving(e.target.value)}
                placeholder="默认：上数 + 下数"
              />
            </Field>
          </div>
        )}
        <p className="muted">
          先天数：乾1、兑2、离3、震4、巽5、坎6、艮7、坤8。时间法使用年支、农历月日、时支序数；请使用已核对的农历日期，日界采用子正换日。
        </p>
        <button className="button primary" type="submit">
          起梅花卦
        </button>
        <ErrorMessage error={error} />
      </form>
      {result && (
        <div className="result-panel" aria-live="polite">
          {dirty && (
            <p className="notice" role="status">
              输入已更改，下方是上一次结果。请重新计算后保存。
            </p>
          )}
          <div className="result-heading">
            <div>
              <span className="eyebrow">
                象数 · {result.method.startsWith('年月') ? '年月日时法' : '报数法'}
              </span>
              <h2>{result.original.fullName}</h2>
            </div>
            <button
              className="button secondary"
              type="button"
              disabled={dirty}
              onClick={() => onSave(`梅花 · ${result.original.fullName}`, { ...result, tool: 'meihua' })}
            >
              保存记录
            </button>
          </div>
          {!dirty && <ResultReading toolId={tool} data={result} />}
          <HexSummary result={result} />
          <ZhouyiText result={result} />
          <div className="result-grid">
            <div className="stat-box">
              <span>体卦 · 无动爻一侧</span>
              <strong>
                {result.body.name} · {result.body.element}
              </strong>
            </div>
            <div className="stat-box">
              <span>用卦 · 含动爻一侧</span>
              <strong>
                {result.use.name} · {result.use.element}
              </strong>
            </div>
            <div className="stat-box">
              <span>五行关系</span>
              <strong>{result.relationship}</strong>
            </div>
          </div>
          <div className="notice">
            上卦：{result.seeds.upper} ÷ 8，取余 {result.original.upper.number}；下卦：{result.seeds.lower} ÷
            8，取余 {result.original.lower.number}；动爻：{result.seeds.moving} ÷ 6，取余 {result.moving[0]}
            。整除时分别取 8、6。
          </div>
          <Sources names={['meihua', 'iching']}>
            <p>
              {result.method}
              。体用仅列传统五行关系，不把该关系转换为事件预测；互卦采用固定二三四、三四五爻法。
            </p>
          </Sources>
        </div>
      )}
    </section>
  );
}
function DateTool({ onSave }: Props) {
  const [start, setStart] = useState(today),
    [count, setCount] = useState('14'),
    [activity, setActivity] = useState('全部'),
    [filter, setFilter] = useState('all');
  const [rows, setRows] = useState<ReturnType<typeof dateOfficers> | null>(null),
    [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      setRows(dateOfficers(start, Number(count)));
      setDirty(false);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const visible =
    rows?.filter(
      (row) =>
        activity === '全部' ||
        filter === 'all' ||
        (filter === 'yi' ? row.yi.includes(activity) : row.ji.includes(activity)),
    ) ?? [];
  return (
    <section className="tool-panel dv-tool">
      <form className="tool-form" onSubmit={submit} onChange={() => setDirty(true)}>
        <div className="form-grid">
          <Field label="查询起始日期">
            <input
              type="date"
              value={start}
              min="1900-01-01"
              max="2100-12-31"
              required
              onChange={(e) => setStart(e.target.value)}
            />
          </Field>
          <Field label="查询天数">
            <input
              type="number"
              value={count}
              min="1"
              max="31"
              step="1"
              required
              onChange={(e) => setCount(e.target.value)}
            />
          </Field>
        </div>
        <button className="button primary" type="submit">
          查看建除历表
        </button>
        <ErrorMessage error={error} />
      </form>
      {rows && (
        <div className="result-panel" aria-live="polite">
          {dirty && (
            <p className="notice" role="status">
              输入已更改，下方是上一次结果。请重新计算后保存。
            </p>
          )}
          <div className="result-heading">
            <div>
              <span className="eyebrow">传统历书 · 建除十二值星</span>
              <h2>
                {rows[0].date} 起 {rows.length} 天
              </h2>
            </div>
            <button
              className="button secondary"
              type="button"
              disabled={dirty}
              onClick={() =>
                onSave(`择日历表 · ${rows[0].date}`, {
                  rows,
                  version: DIVINATION_VERSION,
                  tool: 'date-selection',
                })
              }
            >
              保存历表
            </button>
          </div>
          <div className="form-grid">
            <Field label="关注事项">
              <select value={activity} onChange={(e) => setActivity(e.target.value)}>
                {['全部', '嫁娶', '出行', '入宅', '开市', '动土', '祭祀'].map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </Field>
            <Field label="历书标记筛选">
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">显示全部</option>
                <option value="yi">列入“宜”</option>
                <option value="ji">列入“忌”</option>
              </select>
            </Field>
          </div>
          <p className="notice">
            建除按节气月建与日支循环，月建同支为“建”。宜忌来自历法库的传统历书表，不是事件成功率；不替代天气、行程与现实条件。
          </p>
          {!dirty && <ResultReading toolId="date-selection" data={{ rows }} />}
          <div className="dv-table-wrap">
            <table className="data-table dv-date-table">
              <caption>
                显示 {visible.length} / {rows.length} 天 · 中国历法日界
              </caption>
              <thead>
                <tr>
                  <th scope="col">日期</th>
                  <th scope="col">干支 / 月建</th>
                  <th scope="col">建除</th>
                  <th scope="col">历书宜</th>
                  <th scope="col">历书忌</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.date}>
                    <th scope="row">
                      {row.date}
                      <small>
                        {row.lunar}
                        {row.jieqi ? ` · ${row.jieqi}` : ''}
                      </small>
                    </th>
                    <td>
                      {row.day}
                      <small>
                        {row.monthBranch}月 · 冲{row.clash} · 煞{row.sha}
                      </small>
                    </td>
                    <td>
                      <span className="tag">{row.officer}日</span>
                    </td>
                    <td>{row.yi.join('、') || '无'}</td>
                    <td>{row.ji.join('、') || '无'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {visible.length === 0 && (
              <p className="notice">这段日期没有符合筛选的历书记录，可更换事项或显示全部。</p>
            )}
          </div>
          <Sources names={['calendar']}>
            <p>
              使用 lunar-typescript 1.8.7 的 getZhiXing / getDayYi / getDayJi，宜忌默认
              sect=1；节气交接按库的日期规则。本页不进行生辰配合、时辰择选或个体吉凶评分。
            </p>
          </Sources>
        </div>
      )}
    </section>
  );
}
function NameTool({ onSave }: Props) {
  const [surname, setSurname] = useState('7'),
    [given, setGiven] = useState('8,10'),
    [name, setName] = useState('');
  const [result, setResult] = useState<ReturnType<typeof nameGrids> | null>(null),
    [error, setError] = useState('');
  const [dirty, setDirty] = useState(false),
    [savedName, setSavedName] = useState('');
  const parse = (input: string) =>
    input
      .trim()
      .split(/[，,、\s]+/)
      .map(Number);
  const gridNames = { heaven: '天格', person: '人格', earth: '地格', outer: '外格', total: '总格' };
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      setResult(nameGrids(parse(surname), parse(given)));
      setSavedName(name);
      setDirty(false);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <section className="tool-panel dv-tool">
      <form className="tool-form" onSubmit={submit} onChange={() => setDirty(true)}>
        <div className="form-grid">
          <Field label="姓名备注（选填）">
            <input
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
              placeholder="便于保存后辨认"
            />
          </Field>
          <Field label="姓氏逐字笔画" hint="单姓填一个数，复姓填两个；用逗号分隔。">
            <input
              value={surname}
              required
              inputMode="numeric"
              onChange={(e) => setSurname(e.target.value)}
              placeholder="例如 7 或 8,15"
            />
          </Field>
          <Field label="名字逐字笔画" hint="支持一字或二字名；请先按同一本字典核实。">
            <input
              value={given}
              required
              inputMode="numeric"
              onChange={(e) => setGiven(e.target.value)}
              placeholder="例如 8,10"
            />
          </Field>
        </div>
        <p className="notice">
          手工输入已核实的笔画数。本页不把现代简体笔顺当作康熙笔画，也不自动猜测异体字、部首或繁简转换。
        </p>
        <button className="button primary" type="submit">
          计算五格与三才
        </button>
        <ErrorMessage error={error} />
      </form>
      {result && (
        <div className="result-panel" aria-live="polite">
          {dirty && (
            <p className="notice" role="status">
              输入已更改，下方是上一次结果。请重新计算后保存。
            </p>
          )}
          <div className="result-heading">
            <div>
              <span className="eyebrow">姓名数理 · 公开公式</span>
              <h2>{savedName || '姓名'}的五格</h2>
            </div>
            <button
              className="button secondary"
              type="button"
              disabled={dirty}
              onClick={() =>
                onSave(`五格 · ${savedName || '笔画记录'}`, { ...result, name: savedName, tool: 'name' })
              }
            >
              保存记录
            </button>
          </div>
          {!dirty && <ResultReading toolId="name" data={result} />}
          <div className="dv-name-grids">
            {(Object.keys(gridNames) as (keyof typeof gridNames)[]).map((k) => (
              <div className="stat-box" key={k}>
                <span>{gridNames[k]}</span>
                <strong>{result.values[k]}</strong>
                <small>{result.formulas[k]}</small>
              </div>
            ))}
          </div>
          <h3>三才 · 天、人、地</h3>
          <div className="dv-talents">
            {result.talents.map((talent, i) => (
              <div key={i}>
                <span>{['天格', '人格', '地格'][i]}</span>
                <strong>{talent.element}</strong>
                <small>尾数 {talent.digit}</small>
              </div>
            ))}
          </div>
          <p className="notice">
            尾数 1/2 为木、3/4 为火、5/6 为土、7/8 为金、9/0 为水。单姓天格加虚数 1，单名地格加虚数
            1；总格只合计实际笔画。
          </p>
          <div className="source-note dv-sources">
            <p>{DIVINATION_VERSION}</p>
            <p>
              采用熊崎健翁五格剖象的基础计算，不归为《周易》原文。
              <a href="https://dl.ndl.go.jp/pid/1107089/1/68" target="_blank" rel="noreferrer">
                《最新姓名学：開運の礎》（1939）第116–117页
              </a>
              说明五格；
              <a href="https://dl.ndl.go.jp/pid/1107089/1/70" target="_blank" rel="noreferrer">
                第120–121页
              </a>
              列单姓、单名加虚数1而总格不加的规则。
            </p>
            <p>
              数与五行配对见
              <a href="https://dl.ndl.go.jp/pid/1104872/1/40" target="_blank" rel="noreferrer">
                《熊崎式姓名学大奥義・人之巻》（1931）第71页
              </a>
              与
              <a href="https://dl.ndl.go.jp/pid/1104872/1/41" target="_blank" rel="noreferrer">
                第72页
              </a>
              ；尾数法参见
              <a href="https://dl.ndl.go.jp/pid/1107089/1/75" target="_blank" rel="noreferrer">
                《最新姓名学》取末位规则
              </a>
              。这些原典记录历史方法，不证明预测效验；本页不提供81数吉凶评级、姓名总分或改名承诺。
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

export default function DivinationTools(props: Props) {
  const save: Props['onSave'] = (title, data) =>
    props.onSave(title, withResultReading(props.tool, withDivinationProvenance(props.tool, data)));
  const toolProps = { ...props, onSave: save };
  if (props.tool === 'meihua') return <MeihuaTool {...toolProps} />;
  if (props.tool === 'fengshui') return <FengshuiTools onSave={save} />;
  if (props.tool === 'date-selection') return <DateTool {...toolProps} />;
  if (props.tool === 'name') return <NameTool {...toolProps} />;
  return <HexTool key={props.tool} {...toolProps} />;
}
