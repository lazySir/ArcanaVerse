import ProfilePicker, { profileSettings } from './ProfilePicker';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, BookmarkPlus, Check, ChevronDown, CircleHelp, Sparkles } from 'lucide-react';
import {
  calculateBazi,
  calculateCalendar,
  calculateZiwei,
  CHINESE_CONVENTION,
  CHINESE_SOURCES,
  DEFAULT_ZIWEI_MUTAGENS,
  ZIWEI_MUTAGEN_STARS,
} from '../engine/chinese';
import type {
  BaziResult,
  CalendarResult,
  Gender,
  ZiweiResult,
  ZiweiStar,
  ZiweiStem,
  ZiweiMutagenTable,
} from '../engine/chinese';
import { normalizeChartTime } from '../engine/time';
import type { ChartTimeContext } from '../engine/time';
import { DEFAULT_TIME_SETTINGS, TimeSettingsFields } from './TimeTools';
import './chinese.css';
import ResultReading, { withResultReading } from './ResultReading';

type Result = (CalendarResult | BaziResult | ZiweiResult) & { timeContext?: ChartTimeContext };
type Props = { tool: string; onSave: (title: string, data: unknown) => boolean };
const titles: Record<string, string> = { calendar: '万年历', bazi: '四柱八字', ziwei: '紫微斗数' };
const today = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

export default function ChineseTools(props: Props) {
  return (
    <ChineseWorkspace
      key={props.tool}
      {...props}
      onSave={(title, data) => props.onSave(title, withResultReading(props.tool, data))}
    />
  );
}

function ChineseWorkspace({ tool, onSave }: Props) {
  const mode = tool === 'bazi' || tool === 'ziwei' ? tool : 'calendar';
  const [date, setDate] = useState(mode === 'calendar' ? today() : '2000-08-16');
  const [time, setTime] = useState(mode === 'calendar' ? '12:00' : '04:00');
  const [calendarInputMode, setCalendarInputMode] = useState<'solar' | 'lunar'>('solar');
  const [lunarYear, setLunarYear] = useState('2024');
  const [lunarMonth, setLunarMonth] = useState(1);
  const [lunarDay, setLunarDay] = useState('1');
  const [isLeapMonth, setIsLeapMonth] = useState(false);
  const [gender, setGender] = useState<Gender>('male');
  const [daySect, setDaySect] = useState<1 | 2>(2);
  const [luckSect, setLuckSect] = useState<1 | 2>(2);
  const [algorithm, setAlgorithm] = useState<'default' | 'zhongzhou'>('default');
  const [dayDivide, setDayDivide] = useState<'current' | 'forward'>('forward');
  const [yearDivide, setYearDivide] = useState<'normal' | 'exact'>('normal');
  const [fixLeap, setFixLeap] = useState(true);
  const [mutagenPreset, setMutagenPreset] = useState<'default' | 'custom'>('default');
  const [mutagenTable, setMutagenTable] = useState<ZiweiMutagenTable>(DEFAULT_ZIWEI_MUTAGENS);
  const [targetDate, setTargetDate] = useState(today());
  const [timeSettings, setTimeSettings] = useState(DEFAULT_TIME_SETTINGS);
  const [analysisMode, setAnalysisMode] = useState<'none' | 'seasonal'>('none');
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const usingLunarInput = mode === 'calendar' && calendarInputMode === 'lunar';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSaved(false);
    try {
      const context =
        timeSettings.enabled && !usingLunarInput
          ? normalizeChartTime({ date, time }, timeSettings)
          : undefined;
      const input = { ...(context?.pillarInput ?? { date, time }), gender };
      const value =
        mode === 'calendar'
          ? calculateCalendar(
              usingLunarInput
                ? {
                    calendarType: 'lunar',
                    year: Number(lunarYear),
                    month: lunarMonth,
                    day: Number(lunarDay),
                    isLeapMonth,
                    time,
                  }
                : (context?.calendarInput ?? input),
            )
          : mode === 'bazi'
            ? calculateBazi({
                ...input,
                daySect,
                luckSect,
                analysisMode,
                calendarInput: context?.calendarInput,
              })
            : calculateZiwei({
                ...input,
                targetDate,
                algorithm,
                ziweiDayDivide: dayDivide,
                yearDivide,
                fixLeap,
                mutagenPreset,
                mutagenTable,
              });
      setResult(context ? { ...value, timeContext: context } : value);
    } catch (e) {
      setError(e instanceof Error ? e.message : '暂时无法排盘，请检查输入。');
      setResult(null);
    }
  };
  return (
    <div className="tool-panel chinese-tools">
      <div className="cn-intro">
        <span className="eyebrow">
          {mode === 'calendar'
            ? 'THE CHINESE CALENDAR'
            : mode === 'bazi'
              ? 'FOUR PILLARS OF DESTINY'
              : 'THE PURPLE STAR CHART'}
        </span>
        <h2>
          {mode === 'calendar'
            ? '以历为序，知时节。'
            : mode === 'bazi'
              ? '四时流转，落于八字。'
              : '十二宫中，观星曜流转。'}
        </h2>
        <p className="muted">
          {mode === 'calendar'
            ? '查公农历、干支与二十四节气，保留每一项的时间依据。'
            : mode === 'bazi'
              ? '从真实生辰生成四柱结构，展开藏干、十神与大运流年。'
              : '以传统安星规则绘制命盘，自由切换流派与运限观察日期。'}
        </p>
      </div>
      <ProfilePicker
        needsGender={mode !== 'calendar'}
        onPick={(p) => {
          setCalendarInputMode('solar');
          setDate(p.date);
          setTime(p.time);
          if (p.gender) setGender(p.gender);
          setDaySect(p.daySect);
          setLuckSect(p.luckSect);
          setTimeSettings(profileSettings(p));
          setError('');
          setSaved(false);
          setResult(null);
        }}
      />
      <form
        className="tool-form"
        onSubmit={submit}
        onChange={() => {
          setResult(null);
          setSaved(false);
          setError('');
        }}
      >
        <div className="form-grid">
          {mode === 'calendar' && (
            <label className="field">
              <span>转换方向</span>
              <select
                value={calendarInputMode}
                onChange={(e) => setCalendarInputMode(e.target.value as typeof calendarInputMode)}
              >
                <option value="solar">公历 → 农历</option>
                <option value="lunar">农历 → 公历</option>
              </select>
            </label>
          )}
          {usingLunarInput ? (
            <>
              <label className="field">
                <span>农历年份</span>
                <input
                  type="number"
                  required
                  min={1900}
                  max={2099}
                  step={1}
                  value={lunarYear}
                  onChange={(e) => setLunarYear(e.target.value)}
                />
              </label>
              <label className="field">
                <span>农历月份</span>
                <select value={lunarMonth} onChange={(e) => setLunarMonth(Number(e.target.value))}>
                  {[
                    '正月',
                    '二月',
                    '三月',
                    '四月',
                    '五月',
                    '六月',
                    '七月',
                    '八月',
                    '九月',
                    '十月',
                    '冬月',
                    '腊月',
                  ].map((name, index) => (
                    <option key={name} value={index + 1}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>农历日数</span>
                <input
                  type="number"
                  required
                  min={1}
                  max={30}
                  step={1}
                  value={lunarDay}
                  onChange={(e) => setLunarDay(e.target.value)}
                />
              </label>
              <label className="field">
                <span>是否闰月</span>
                <select
                  value={String(isLeapMonth)}
                  onChange={(e) => setIsLeapMonth(e.target.value === 'true')}
                >
                  <option value="false">普通月</option>
                  <option value="true">闰月</option>
                </select>
              </label>
            </>
          ) : (
            <label className="field">
              <span>{mode === 'calendar' ? '公历日期' : '出生公历日期'}</span>
              <input
                type="date"
                required
                min="1901-01-01"
                max="2099-12-31"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
          )}
          <label className="field">
            <span>
              {mode === 'calendar' ? '查询时刻' : '出生时刻'} ·{' '}
              {timeSettings.enabled && !usingLunarInput ? '当地民用钟点' : 'UTC+08:00'}
            </span>
            <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          {mode !== 'calendar' && (
            <label className="field">
              <span>排运性别参数</span>
              <select value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
                <option value="male">男</option>
                <option value="female">女</option>
              </select>
            </label>
          )}
          {mode === 'ziwei' && (
            <label className="field">
              <span>运限观察日期 · 午时</span>
              <input
                type="date"
                required
                min={date}
                max="2099-12-31"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </label>
          )}
        </div>
        {mode !== 'calendar' && (
          <details className="cn-rule-details">
            <summary>
              排盘规则 <ChevronDown size={14} />
            </summary>
            <div className="form-grid">
              {mode === 'bazi' ? (
                <>
                  <label className="field">
                    <span>日柱换日</span>
                    <select value={daySect} onChange={(e) => setDaySect(Number(e.target.value) as 1 | 2)}>
                      <option value={2}>规则二 · 00:00 换日</option>
                      <option value={1}>规则一 · 23:00 换日</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>起运折算</span>
                    <select value={luckSect} onChange={(e) => setLuckSect(Number(e.target.value) as 1 | 2)}>
                      <option value={2}>规则二 · 按分钟差折算</option>
                      <option value={1}>规则一 · 按日数与时辰折算</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>旺衰与格局研究</span>
                    <select
                      value={analysisMode}
                      onChange={(e) => setAnalysisMode(e.target.value as typeof analysisMode)}
                    >
                      <option value="none">只列结构，不启用推断</option>
                      <option value="seasonal">月令权重教学模型 · 扶抑视角</option>
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <label className="field">
                    <span>安星版本</span>
                    <select
                      value={algorithm}
                      onChange={(e) => setAlgorithm(e.target.value as typeof algorithm)}
                    >
                      <option value="default">通行版本 · 天盘</option>
                      <option value="zhongzhou">中州派版本 · 天盘</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>晚子时</span>
                    <select
                      value={dayDivide}
                      onChange={(e) => setDayDivide(e.target.value as typeof dayDivide)}
                    >
                      <option value="forward">23:00 起计入次日</option>
                      <option value="current">23:00 仍计入当日</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>生年与运限年界</span>
                    <select
                      value={yearDivide}
                      onChange={(e) => setYearDivide(e.target.value as typeof yearDivide)}
                    >
                      <option value="normal">农历正月初一</option>
                      <option value="exact">立春 · 库内规则</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>闰月规则</span>
                    <select value={String(fixLeap)} onChange={(e) => setFixLeap(e.target.value === 'true')}>
                      <option value="true">十五日前当月，之后下月</option>
                      <option value="false">整月按同名月份</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>十干四化表</span>
                    <select
                      value={mutagenPreset}
                      onChange={(e) => setMutagenPreset(e.target.value as typeof mutagenPreset)}
                    >
                      <option value="default">iztro 通行内置表</option>
                      <option value="custom">自定义表 · 逐干配置</option>
                    </select>
                  </label>
                </>
              )}
            </div>
            {mode === 'ziwei' && (
              <details className="cn-mutagen-table">
                <summary>
                  {mutagenPreset === 'custom' ? '编辑十干四化 · 禄权科忌' : '查看采用的十干四化表'}
                </summary>
                <p className="muted">
                  四化表与安星版本独立。自定义仅表示你选用的映射，不自动冠以流派名称；每干四颗星不能重复。
                </p>
                <div className="cn-table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>天干</th>
                        {['禄', '权', '科', '忌'].map((label) => (
                          <th key={label}>化{label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(mutagenPreset === 'custom' ? mutagenTable : DEFAULT_ZIWEI_MUTAGENS).map(
                        ([stem, stars]) => (
                          <tr key={stem}>
                            <th>{stem}</th>
                            {stars.map((star, index) => (
                              <td key={index}>
                                {mutagenPreset === 'custom' ? (
                                  <select
                                    aria-label={`${stem}干化${['禄', '权', '科', '忌'][index]}星`}
                                    value={star}
                                    onChange={(e) => {
                                      const row = [...mutagenTable[stem as ZiweiStem]] as [
                                        string,
                                        string,
                                        string,
                                        string,
                                      ];
                                      row[index] = e.target.value;
                                      setMutagenTable({ ...mutagenTable, [stem]: row });
                                    }}
                                  >
                                    {ZIWEI_MUTAGEN_STARS.map((name) => (
                                      <option value={name} key={name}>
                                        {name}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  star
                                )}
                              </td>
                            ))}
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
          </details>
        )}
        {!usingLunarInput && (
          <details className="cn-rule-details">
            <summary>
              时区、夏令时与太阳时 <ChevronDown size={14} />
            </summary>
            <label className="cn-toggle">
              <input
                type="checkbox"
                checked={timeSettings.enabled}
                onChange={(e) => setTimeSettings({ ...timeSettings, enabled: e.target.checked })}
              />
              <span>从出生地／查询地的民用钟点换算</span>
            </label>
            {timeSettings.enabled && (
              <TimeSettingsFields
                value={timeSettings}
                onChange={setTimeSettings}
                allowSolar={mode !== 'calendar'}
              />
            )}
          </details>
        )}
        <p className="cn-time-note">
          <CircleHelp size={14} />
          <span>
            {usingLunarInput
              ? '农历按东八区标准历日转换；将校验该年实际闰月与月长，转换结果须在公历 1901–2099 年内。'
              : timeSettings.enabled
                ? '使用 IANA 时区规则处理历史夏令时；重复钟点须明确选择。太阳时选项会显示校正过程。'
                : '默认输入为已换算的东八区标准时。可展开上方选项处理时区、历史夏令时与真太阳时。'}
            {mode !== 'calendar' && '性别仅用于传统顺逆排运。'}
          </span>
        </p>
        <button className="button primary" type="submit">
          {mode === 'calendar' ? (usingLunarInput ? '转换并查询' : '查询此日') : '生成命盘'}
          <ArrowRight size={16} />
        </button>
        {error && (
          <div className="notice cn-error" role="alert">
            {error}
          </div>
        )}
      </form>
      {result ? (
        <div className="cn-results" aria-live="polite">
          <div className="result-heading cn-result-title">
            <div>
              <span className="eyebrow">YOUR {mode === 'calendar' ? 'CALENDAR' : 'CHART'}</span>
              <h3>
                {titles[mode]} · {result.input.date}
              </h3>
              <p className="muted">
                {result.input.time} ·{' '}
                {mode === 'calendar' ||
                !result.timeContext ||
                result.timeContext.settings.clockBasis === 'utc8'
                  ? 'UTC+08:00'
                  : result.timeContext.settings.clockBasis === 'meanSolar'
                    ? '地方平太阳时'
                    : '地方真太阳时'}{' '}
                · {mode === 'calendar' ? '历法查询' : '传统结构排盘'}
              </p>
            </div>
            <button
              className="button secondary"
              type="button"
              onClick={() => {
                if (onSave(`${titles[mode]} · ${result.input.date} ${result.input.time}`, result))
                  setSaved(true);
              }}
            >
              {saved ? <Check size={16} /> : <BookmarkPlus size={16} />}
              {saved ? '已存入记录' : '保存此盘'}
            </button>
          </div>
          <ResultReading toolId={mode} data={result} />
          {result.timeContext && (
            <div className="notice cn-normalized-time">
              <b>已校正时间</b>
              <p>
                原始记录 {result.timeContext.original.date} {result.timeContext.original.time} ·{' '}
                {result.timeContext.result.timeZone} → UTC{' '}
                {result.timeContext.result.utcIso.slice(0, 19).replace('T', ' ')}
              </p>
              <p>
                东八区标准时 {result.timeContext.result.utc8DateTime}；排盘钟点{' '}
                {result.timeContext.pillarInput.date} {result.timeContext.pillarInput.time}（
                {result.timeContext.settings.clockBasis === 'utc8'
                  ? '东八区标准时'
                  : result.timeContext.settings.clockBasis === 'meanSolar'
                    ? '地方平太阳时'
                    : '地方真太阳时'}
                ）。均时差 {result.timeContext.result.equationOfTimeMinutes.toFixed(2)} 分钟。
              </p>
              <p>
                {mode === 'bazi'
                  ? '节气年柱、月柱与起运按同一物理时刻计算；日柱与时柱采用选定钟点，分钟以下截去。'
                  : mode === 'ziwei'
                    ? '紫微按选定钟点的日期与时辰安星，跨日会改变农历日期；立春规则沿用库内时辰精度。'
                    : '公农历与节气区间按换算后的东八区标准时查询。'}
              </p>
            </div>
          )}
          {result.kind === 'calendar' ? (
            <CalendarView result={result} />
          ) : result.kind === 'bazi' ? (
            <BaziView key={JSON.stringify(result.input)} result={result} />
          ) : (
            <ZiweiView key={JSON.stringify(result.input)} result={result} />
          )}
          <p className="cn-version-note">
            规则版本 {result.provenance.ruleVersion} ·{' '}
            {Object.entries(result.provenance.engines)
              .map(([name, version]) => `${name} ${version}`)
              .join(' / ')}{' '}
            · 输入、规则与来源版本已包含在可保存结果中
          </p>
        </div>
      ) : (
        <div className="cn-empty">
          <div className="cn-seal">{mode === 'calendar' ? '历' : mode === 'bazi' ? '命' : '星'}</div>
          <p>{mode === 'calendar' ? '一日一时，自有节序。' : '填写生辰，让结构清晰可见。'}</p>
          <span className="muted">
            {mode === 'calendar' ? '支持 1901–2099 年公历查询' : '示例生辰可修改，排盘在本地完成'}
          </span>
        </div>
      )}
      <div className="source-note cn-sources">
        <span>历法与排盘依据</span>
        <div>
          {CHINESE_SOURCES.filter((_, i) => mode === 'ziwei' || i < 2).map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
              {s.label} ↗
            </a>
          ))}
        </div>
        <p>
          历法计算采用 lunar-typescript 1.8.7；紫微安星采用 iztro
          2.6.5。传统术数内容用于文化研究与自我观察，不构成经过验证的个人事件预测。
        </p>
      </div>
    </div>
  );
}

function CalendarView({ result: r }: { result: CalendarResult }) {
  return (
    <>
      {r.lunarInput && (
        <p className="notice">
          输入农历 {r.lunarInput.year} 年{r.lunarInput.isLeapMonth ? '闰' : ''}
          {r.lunarInput.month} 月 {r.lunarInput.day} 日 → 公历 {r.input.date}。原始农历与闰月标记随结果保存。
        </p>
      )}
      <div className="cn-calendar-hero result-panel">
        <div>
          <span className="eyebrow">LUNAR DATE</span>
          <h3>{r.lunar.text}</h3>
          <p>
            {r.solarDateTime.slice(0, 10)} · {r.weekday}
            {r.festivals.length ? ` · ${r.festivals.join(' / ')}` : ''}
          </p>
        </div>
        <div className="cn-zodiac">
          {r.zodiac}
          <small>农历生肖</small>
        </div>
      </div>
      <div className="result-grid cn-four-stats">
        {[
          ['农历年干支', r.lunarYearGanzhi],
          ['立春年干支', r.solarYearGanzhi],
          ['节令月干支', r.monthGanzhi],
          ['日干支 · 零点界', r.dayGanzhi],
        ].map(([label, value]) => (
          <Stat key={label} label={label} value={value} />
        ))}
      </div>
      <div className="result-grid cn-two-stats">
        <div className="stat-box cn-term">
          <span className="eyebrow">当前节气区间起点</span>
          <strong>{r.currentTerm.name}</strong>
          <span>{r.currentTerm.dateTime}</span>
        </div>
        <div className="stat-box cn-term">
          <span className="eyebrow">下一个节气</span>
          <strong>{r.nextTerm.name}</strong>
          <span>{r.nextTerm.dateTime}</span>
        </div>
      </div>
      <div className="cn-inline-meta">
        <span>
          时干支 <b>{r.timeGanzhi}</b>
        </span>
        <span>
          儒略日 JD（UTC） <b>{r.julianDayUtc.toFixed(6)}</b>
        </span>
        {r.lunar.isLeapMonth && <span className="tag">闰月</span>}
      </div>
      <details className="cn-section result-panel">
        <summary>
          查看本年二十四节气 <ChevronDown size={15} />
        </summary>
        <div className="cn-terms-grid">
          {r.terms.map((term, index) => (
            <div
              key={term.dateTime}
              className={term.dateTime === r.currentTerm.dateTime ? 'cn-active-term' : ''}
            >
              <small>{String(index + 1).padStart(2, '0')}</small>
              <b>{term.name}</b>
              <span>{term.dateTime.slice(5)}</span>
            </div>
          ))}
        </div>
      </details>
      <p className="notice">
        {r.convention} 公农历年界与立春年界分别展示；节气计算值在边界时刻应与权威年历复核。
      </p>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-box">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function BaziView({ result: r }: { result: BaziResult }) {
  const [decadeIndex, setDecadeIndex] = useState(0),
    [yearIndex, setYearIndex] = useState(0);
  const decade = r.luck.decades[decadeIndex],
    year = decade.years[yearIndex];
  const a = r.luck.after;
  return (
    <>
      <div className="cn-chart-caption">
        <span>{r.calendar.lunar.text}</span>
        <span className="tag">
          日主 {r.dayMaster} · {r.luck.forward ? '顺排大运' : '逆排大运'}
        </span>
      </div>
      <div className="cn-pillars">
        {r.pillars.map((p) => (
          <article key={p.name} className={p.name === '日柱' ? 'cn-pillar cn-pillar-day' : 'cn-pillar'}>
            <span className="eyebrow">{p.name}</span>
            <span className="cn-stem-god">{p.stemGod}</span>
            <div className="cn-ganzhi">
              <b data-element={p.elements[0]}>{p.stem}</b>
              <b data-element={p.elements[1]}>{p.branch}</b>
            </div>
            <div className="cn-pillar-elements">{p.elements}</div>
            <div className="cn-hidden-stems">
              {p.hiddenStems.map((h) => (
                <span key={h.stem}>
                  <b>{h.stem}</b> {h.god}
                </span>
              ))}
            </div>
            <span className="cn-pillar-nayin">{p.nayin}</span>
            <small>
              {p.stage} · 空亡 {p.voidBranches}
            </small>
          </article>
        ))}
      </div>
      <section className="result-panel cn-section">
        <div className="result-heading">
          <h4>五行分布</h4>
          <span className="tag">八字表层计数</span>
        </div>
        <div className="cn-elements">
          {Object.entries(r.elementCounts).map(([element, count]) => (
            <div key={element} data-element={element}>
              <div>
                <b>{element}</b>
                <strong>{count}</strong>
              </div>
              <span>
                <i style={{ width: `${(count / 8) * 100}%` }} />
              </span>
            </div>
          ))}
        </div>
        <p className="muted">
          四天干与四地支本气各计一次，共 8 项。计数不等于旺衰；缺项不等于需要补足，藏干另见四柱。
        </p>
      </section>
      <section className="result-panel cn-section">
        <div className="result-heading">
          <h4>干支关系</h4>
          <span className="muted">所见组合</span>
        </div>
        <div className="cn-relation-list">
          {r.relations.length ? (
            r.relations.map((text) => (
              <span className="tag" key={text}>
                {text}
              </span>
            ))
          ) : (
            <p className="muted">四柱未命中本工具列出的合、冲、害、刑与完整三合三会组合。</p>
          )}
        </div>
        <p className="muted">组合仅描述结构；合化是否成立、何时生效与吉凶判断不由这张列表决定。</p>
      </section>
      {r.analysis && (
        <section className="result-panel cn-section cn-analysis">
          <div className="result-heading">
            <div>
              <span className="eyebrow">CONDITIONAL SCHOOL ANALYSIS</span>
              <h4>{r.analysis.model}</h4>
            </div>
            <span className="tag">研究模型</span>
          </div>
          <div className="cn-time-equation">
            <span>
              <b>{r.analysis.strength}</b>
              <small>支持占比 {(r.analysis.supportRatio * 100).toFixed(1)}%</small>
            </span>
            <span>
              <b>{r.analysis.season}</b>
              <small>按月支选择季节乘数</small>
            </span>
            <span>
              <b>{r.analysis.usefulCandidates.join(' · ') || '暂不列候选'}</b>
              <small>条件性喜向候选，尚非定用神</small>
            </span>
            <span>
              <b>{r.analysis.destabilizingCandidates.join(' · ') || '暂不列候选'}</b>
              <small>条件性忌向待审项，不是定忌</small>
            </span>
          </div>
          <p className="cn-pattern-candidate">{r.analysis.patternCandidate}</p>
          <details className="cn-method-notes" open>
            <summary>逐项推演依据</summary>
            <ul>
              {r.analysis.evidence.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </details>
          <p className="muted cn-principle-source">
            <a href={r.analysis.principleSource.url} target="_blank" rel="noreferrer">
              {r.analysis.principleSource.title} ↗
            </a>{' '}
            · {r.analysis.principleSource.scope}
          </p>
          <div className="cn-heuristic-limits">
            {r.analysis.limits.map((e) => (
              <p className="muted" key={e}>
                {e}
              </p>
            ))}
          </div>
        </section>
      )}
      <section className="result-panel cn-section">
        <div className="result-heading">
          <div>
            <h4>大运 · 流年 · 流月</h4>
            <p className="muted">
              出生后 {a.years} 年 {a.months} 月 {a.days} 日 {a.hours} 时起运 · {r.luck.startDate}
            </p>
          </div>
        </div>
        <div className="cn-decades">
          {r.luck.decades.map((d, index) => (
            <button
              key={d.startYear}
              className={index === decadeIndex ? 'cn-period selected' : 'cn-period'}
              onClick={() => {
                setDecadeIndex(index);
                setYearIndex(0);
              }}
              type="button"
            >
              <small>
                {d.startYear}–{d.endYear}
              </small>
              <strong>{d.ganzhi}</strong>
              <span>
                {d.startAge}–{d.endAge} 虚岁
              </span>
            </button>
          ))}
        </div>
        <label className="field cn-year-select">
          <span>查看此大运中的流年</span>
          <select value={yearIndex} onChange={(e) => setYearIndex(Number(e.target.value))}>
            {decade.years.map((y, index) => (
              <option key={y.year} value={index}>
                {y.year} · {y.ganzhi} · {y.age} 虚岁
              </option>
            ))}
          </select>
        </label>
        <div className="cn-months">
          {year.months.map((m, index) => (
            <div key={m.name}>
              <small>
                {
                  [
                    '立春',
                    '惊蛰',
                    '清明',
                    '立夏',
                    '芒种',
                    '小暑',
                    '立秋',
                    '白露',
                    '寒露',
                    '立冬',
                    '大雪',
                    '小寒',
                  ][index]
                }
                起
              </small>
              <b>{m.ganzhi}</b>
              <span>{index + 1} 月序</span>
            </div>
          ))}
        </div>
        <p className="muted">流月按节气建月，从寅月起算；不是公历月份。年龄是排运表中的虚岁标记。</p>
      </section>
      <MethodNotes notes={r.methodNotes} />
    </>
  );
}

const palacePosition: Record<string, [number, number]> = {
  巳: [1, 1],
  午: [1, 2],
  未: [1, 3],
  申: [1, 4],
  酉: [2, 4],
  戌: [3, 4],
  亥: [4, 4],
  子: [4, 3],
  丑: [4, 2],
  寅: [4, 1],
  卯: [3, 1],
  辰: [2, 1],
};
function StarLabel({ star }: { star: ZiweiStar }) {
  return (
    <span className="cn-star">
      <b>{star.name}</b>
      {star.brightness && <small>{star.brightness}</small>}
      {star.mutagen && <em className={`cn-mutagen cn-mutagen-${star.mutagen}`}>{star.mutagen}</em>}
    </span>
  );
}

function ZiweiView({ result: r }: { result: ZiweiResult }) {
  const [selected, setSelected] = useState(r.palaces.find((p) => p.name === '命宫')?.index ?? 0);
  const palace = r.palaces[selected];
  const flyingPaths = r.flyingTransforms.filter((path) => path.sourceIndex === selected);
  return (
    <>
      <div className="cn-chart-caption">
        <span>
          {r.lunarDate} · {r.timeLabel}
        </span>
        <span className="tag">{r.input.algorithm === 'default' ? '通行版' : '中州派'} · 天盘</span>
      </div>
      <div className="cn-ziwei-chart">
        <div className="cn-ziwei-center">
          <Sparkles size={22} />
          <span className="eyebrow">ZI WEI DOU SHU</span>
          <h3>{r.fiveElementsClass}</h3>
          <p>
            命主 {r.soul} · 身主 {r.body}
          </p>
          <p>
            命宫在{r.soulBranch} · 身宫在{r.bodyBranch}
          </p>
          <div>
            {r.mutagens.map((m) => (
              <span key={m.transformation}>
                {m.star}
                <em className={`cn-mutagen cn-mutagen-${m.transformation}`}>{m.transformation}</em>
              </span>
            ))}
          </div>
          <small>点选宫位，阅读完整星曜</small>
        </div>
        {r.palaces.map((p) => (
          <button
            key={p.index}
            type="button"
            className={`cn-palace ${selected === p.index ? 'selected' : ''} ${flyingPaths.some((path) => path.targetIndex === p.index) ? 'cn-palace-target' : ''}`}
            style={{ gridRow: palacePosition[p.branch][0], gridColumn: palacePosition[p.branch][1] }}
            onClick={() => setSelected(p.index)}
            aria-pressed={selected === p.index}
            aria-label={`查看${p.name}宫`}
          >
            <div className="cn-palace-top">
              <b>{p.name}</b>
              <span>
                {p.bodyPalace ? '身' : ''}
                {p.stem}
                {p.branch}
              </span>
            </div>
            <div className="cn-palace-stars">
              {p.majorStars.length ? (
                p.majorStars.map((s) => <StarLabel key={s.name} star={s} />)
              ) : (
                <span className="cn-empty-palace">空宫</span>
              )}
            </div>
            <div className="cn-palace-minor">
              {p.minorStars.map((s) => (
                <span key={s.name}>
                  {s.name}
                  {s.mutagen && <em className={`cn-mutagen cn-mutagen-${s.mutagen}`}>{s.mutagen}</em>}
                </span>
              ))}
            </div>
            <div className="cn-flight-markers">
              {flyingPaths
                .filter((path) => path.targetIndex === p.index)
                .map((path) => (
                  <span
                    key={path.transformation}
                    title={`${path.sourcePalace}${path.sourceStem}干使${path.star}化${path.transformation}`}
                  >
                    {path.isSelf ? '自' : '←'}
                    {path.transformation}
                  </span>
                ))}
            </div>
            <small>
              {p.ageRange[0]}–{p.ageRange[1]} 虚岁
            </small>
          </button>
        ))}
      </div>
      <section className="result-panel cn-section cn-palace-detail">
        <div className="result-heading">
          <div>
            <span className="eyebrow">PALACE DETAIL</span>
            <h4>
              {palace.name} · {palace.stem}
              {palace.branch}
            </h4>
          </div>
          <div className="cn-tags">
            {palace.bodyPalace && <span className="tag">身宫</span>}
            {palace.originalPalace && <span className="tag">来因宫</span>}
            <span className="tag">
              {palace.ageRange[0]}–{palace.ageRange[1]} 虚岁
            </span>
          </div>
        </div>
        <div className="cn-star-detail-row">
          <span>主星</span>
          <div>
            {palace.majorStars.length
              ? palace.majorStars.map((s) => <StarLabel key={s.name} star={s} />)
              : '空宫 · 无十四主星'}
          </div>
        </div>
        <div className="cn-star-detail-row">
          <span>辅星</span>
          <div>
            {palace.minorStars.length
              ? palace.minorStars.map((s) => <StarLabel key={s.name} star={s} />)
              : '无'}
          </div>
        </div>
        <div className="cn-star-detail-row">
          <span>杂曜</span>
          <div>{palace.otherStars.map((s) => s.name).join(' · ') || '无'}</div>
        </div>
        <div className="cn-star-detail-row">
          <span>十二神</span>
          <div>
            长生 {palace.growthStage} · 博士 {palace.scholarlyStar} · 岁前 {palace.yearlyStar} · 将前{' '}
            {palace.generalStar}
          </div>
        </div>
        <div className="cn-star-detail-row">
          <span>小限</span>
          <div>{palace.smallLimitAges.join(' / ')} 虚岁</div>
        </div>
      </section>
      <section className="result-panel cn-section">
        <div className="result-heading">
          <div>
            <span className="eyebrow">PALACE TRANSFORMATION PATHS</span>
            <h4>宫干飞化 · 从{palace.name}出发</h4>
          </div>
          <span className="tag">{r.input.mutagenPreset === 'custom' ? '自定义四化表' : '通行十干表'}</span>
        </div>
        <label className="field cn-year-select">
          <span>选择飞化源宫</span>
          <select value={selected} onChange={(e) => setSelected(Number(e.target.value))}>
            {r.palaces.map((p) => (
              <option key={p.index} value={p.index}>
                {p.name} · {p.stem}
                {p.branch}
              </option>
            ))}
          </select>
        </label>
        <div className="cn-flying-paths">
          {flyingPaths.map((path) => (
            <button
              key={path.transformation}
              type="button"
              className="cn-flying-path"
              onClick={() => setSelected(path.targetIndex)}
              aria-label={`以${path.targetPalace}为新的飞化源宫`}
            >
              <span className="cn-flight-origin">
                {path.sourcePalace}
                <small>{path.sourceStem}干</small>
              </span>
              <span className="cn-flight-arrow">
                <span>
                  {path.star}
                  <em className={`cn-mutagen cn-mutagen-${path.transformation}`}>{path.transformation}</em>
                </span>
                <i>⟶</i>
              </span>
              <span className="cn-flight-destination">
                {path.targetPalace}
                <small>
                  {path.targetBranch} · {path.isSelf ? '自化' : '飞入'}
                </small>
              </span>
            </button>
          ))}
        </div>
        <p className="muted">
          盘面「←禄／权／科／忌」标出当前源宫飞入的目标；「自」表示源宫与落宫相同。点选路径可从目标宫继续追踪。宫干飞化与生年四化分别记录，只呈现映射关系。
        </p>
      </section>
      <section className="result-panel cn-section">
        <div className="result-heading">
          <h4>运限观察</h4>
          <span className="muted">
            {r.input.targetDate} 午时 · {r.nominalAge} 虚岁
          </span>
        </div>
        <div className="cn-transits">
          {r.transits.map((t) => (
            <div key={t.name}>
              <span className="eyebrow">{t.name}</span>
              <strong>{t.ganzhi}</strong>
              <p>
                {t.palaceName === '童限'
                  ? '尚未进入第一个大限'
                  : `落本命${t.palaceName}${t.palaceName.endsWith('宫') ? '' : '宫'}`}
              </p>
              {t.mutagens.length > 0 && (
                <small>
                  禄 {t.mutagens[0]} · 权 {t.mutagens[1]}
                  <br />科 {t.mutagens[2]} · 忌 {t.mutagens[3]}
                </small>
              )}
            </div>
          ))}
        </div>
      </section>
      <details className="result-panel cn-section">
        <summary>
          十二大限顺序 <ChevronDown size={15} />
        </summary>
        <div className="cn-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>本命宫位</th>
                <th>大限干支</th>
                <th>虚岁区间</th>
                <th>年份标记</th>
              </tr>
            </thead>
            <tbody>
              {r.decades.map((d) => (
                <tr key={d.name}>
                  <td>{d.name}</td>
                  <td>{d.ganzhi}</td>
                  <td>{d.ageRange.join('–')}</td>
                  <td>{d.yearRange.join('–')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <MethodNotes notes={r.methodNotes} />
    </>
  );
}

function MethodNotes({ notes }: { notes: string[] }) {
  return (
    <details className="cn-method-notes">
      <summary>
        <CircleHelp size={15} />
        规则、边界与阅读说明 <ChevronDown size={14} />
      </summary>
      <ul>
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      <p className="muted">{CHINESE_CONVENTION}</p>
    </details>
  );
}
