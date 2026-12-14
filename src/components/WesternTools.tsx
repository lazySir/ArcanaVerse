import { useQuestion } from '../lib/question';
import ProfilePicker from './ProfilePicker';
import { profileTime, type Profile } from '../lib/profiles';
import { useEffect, useState } from 'react';
import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { ArrowUpRight, Bookmark, Check, RefreshCw, Sparkles } from 'lucide-react';
import {
  SIGNS,
  SIGN_GLYPHS,
  planetaryChart,
  parseLocalDateTime,
  compositeChart,
  findAspects,
  siderealChart,
  moonMansion,
  lifePath,
  drawRunes,
  rollAstrologyDice,
  SEFIROT,
  MINERALS,
} from '../engine/western';
import type { Aspect, Chart, Rune } from '../engine/western';
import { chartHouses, lahiriAyanamsa, vimshottariTimeline } from '../engine/western-advanced';
import type { Houses, HouseSystem } from '../engine/western-advanced';
import { CoordinateFields, HouseResults, DashaResults } from './western-advanced';
import {
  expressionNumber,
  EXPRESSION_SOURCE,
  EXPRESSION_RULES_VERSION,
  NAME_NUMBER_TABLE,
} from '../engine/numerology';
import './western.css';
import ResultReading, { withResultReading } from './ResultReading';
import { READING_FOCUSES } from '../engine/interpretation';
import type { ReadingFocus } from '../engine/interpretation';
import TarotSetup, {
  createTarotSetup,
  prepareTarotInput,
  storedTarotPositions,
  TarotResultContext,
  tarotSubmitLabel,
} from './TarotSetup';

type Props = { tool: string; onSave: (title: string, data: unknown) => boolean };
type Save = Props['onSave'];
type Mode = 'natal' | 'transit' | 'synastry' | 'composite' | 'vedic';
const MODES: { id: Mode; name: string }[] = [
  { id: 'natal', name: '本命盘' },
  { id: 'transit', name: '行运' },
  { id: 'synastry', name: '合盘比较' },
  { id: 'composite', name: '组合盘' },
  { id: 'vedic', name: '恒星黄道' },
];
const LINK = {
  astronomy: 'https://github.com/cosinekitty/astronomy/blob/master/source/js/README.md',
  classical: 'https://www.gutenberg.org/ebooks/70850',
  charts: 'https://www.astro.com/faq/fq_fh_owtype_e.htm',
  sidereal: 'https://www.astro.com/swisseph/swisseph.htm',
  tarot: 'https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot',
  tarotMuseum: 'https://www.vam.ac.uk/articles/tarot-cards',
  runes: 'https://www.vikingeskibsmuseet.dk/en/professions/education/viking-age-people/runes',
  numbers: 'https://www.gutenberg.org/ebooks/70749',
  kabbalah: 'https://www.sefaria.org/Sefer_Yetzirah',
  dice: 'https://www.saramccormick.com/pages/astrology-dice',
};

function Sources({ children }: { children: ReactNode }) {
  return (
    <div className="source-note west-sources">
      <span>来源与阅读</span>
      {children}
    </div>
  );
}
function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={12} aria-hidden="true" />
    </a>
  );
}
function ErrorNotice({ error }: { error: string }) {
  return error ? (
    <p className="notice west-error" role="alert">
      {error}
    </p>
  ) : null;
}
function withProvenance(data: unknown) {
  const value =
    data && typeof data === 'object' && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : { value: data };
  let engine = 'ArcanaVerse 本地知识笔记',
    method = '原创学习与观察记录；无个人预测计算',
    rulesVersion = 'western-2026.12.03',
    sources: string[] = [];
  if ('display' in value) {
    engine = 'astronomy-engine@2.1.19 + ArcanaVerse western-advanced';
    method = '日期真黄道地心位置；显式UTC偏移；宫位/岁差/大运采用结果内声明的参数';
    sources = [LINK.astronomy, LINK.sidereal, LINK.charts];
    if (value.mode === 'vedic')
      sources.push('https://vedic-astro.s3.amazonaws.com/books/bhrihat_parasara_hora_shastra.pdf');
  } else if ('cards' in value) {
    engine =
      value.drawMode === 'manual' ? '用户录入实体牌 + ArcanaVerse 牌面核验' : 'Web Crypto getRandomValues';
    method =
      value.drawMode === 'manual'
        ? '78张RWS结构；按实际牌位录入与正逆位核验；单次不重复；原创反思提示'
        : '78张RWS结构；拒绝采样；单次不重复；按本次约定随机逆位或仅正位；原创反思提示';
    sources = [LINK.tarot, LINK.tarotMuseum];
  } else if ('runes' in value) {
    engine = 'Web Crypto getRandomValues';
    method = '老弗萨克24字母；拒绝采样；单次不重复；无空白符文和逆位；现代原创关键词';
    sources = [LINK.runes];
  } else if ('rolledAt' in value) {
    engine = 'Web Crypto getRandomValues';
    method = '三枚独立十二面骰；拒绝采样；宫位为随机主题，无天文计算';
    sources = [LINK.dice];
  } else if (value.kind === 'expression') {
    engine = 'ArcanaVerse 姓名逐字归数';
    method = `Numerology.com出生全名所有字母合计法；A–Z循环1至9；${value.keepMasters ? '保留11/22/33' : '全部归到1至9（本站比较选项）'}；输入处理见inputPolicy；无人格评分或事件预测`;
    rulesVersion = EXPRESSION_RULES_VERSION;
    sources = [EXPRESSION_SOURCE, 'https://www.worldnumerology.com/numerology-expression/'];
  } else if ('steps' in value) {
    engine = 'ArcanaVerse 逐位归数';
    method = '公历生日全部数字逐位相加；主数保留规则见keepMasters；无概率或人格评分';
    sources = [LINK.numbers];
  } else if ('concept' in value) sources = [LINK.kabbalah, 'https://www.sefaria.org/Tikkunei_Zohar.17a'];
  else if ('mineral' in value) {
    const mineral = value.mineral as { url?: string };
    sources = mineral.url ? [mineral.url] : [];
  }
  return { ...value, provenance: { engine, rulesVersion, method, sources } };
}
function SaveButton({ title, data, onSave }: { title: string; data: unknown; onSave: Save }) {
  const savedData = withProvenance(data),
    snapshot = JSON.stringify(savedData);
  const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
  const saved = savedSnapshot === snapshot;
  return (
    <button
      type="button"
      className="button secondary"
      onClick={() => {
        if (onSave(title, savedData)) setSavedSnapshot(snapshot);
      }}
    >
      {saved ? <Check size={15} /> : <Bookmark size={15} />}
      {saved ? '已收藏' : '收藏这次探索'}
    </button>
  );
}
function Heading({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <div className="west-heading">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      <p className="muted">{children}</p>
    </div>
  );
}

function StarWheel({ chart, houses }: { chart?: Chart; houses?: Houses }) {
  const polar = (angle: number, radius: number) => {
    const r = ((180 - angle) * Math.PI) / 180;
    return [160 + Math.cos(r) * radius, 160 - Math.sin(r) * radius];
  };
  const bodyGlyphs = ['☉', '☽', '☿', '♀', '♂', '♃', '♄', '♅', '♆', '♇'];
  return (
    <svg
      className="west-starwheel"
      viewBox="0 0 320 320"
      role="img"
      aria-label={
        chart
          ? `黄道位置图。白羊零度固定在左方；${houses ? '虚线为计算的宫头，ASC与MC单独标记。' : '未显示宫位。'}精确位置见下表。`
          : '十二黄道宫示意图'
      }
    >
      <circle cx="160" cy="160" r="145" fill="none" stroke="currentColor" opacity=".4" />
      <circle cx="160" cy="160" r="115" fill="none" stroke="currentColor" opacity=".4" />
      <circle cx="160" cy="160" r="80" fill="none" stroke="currentColor" opacity=".15" />
      {SIGNS.map((sign, i) => {
        const [x1, y1] = polar(i * 30, 115),
          [x2, y2] = polar(i * 30, 145),
          [x, y] = polar(i * 30 + 15, 131);
        return (
          <g key={sign}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" opacity=".35" />
            <text x={x} y={y + 5} textAnchor="middle" fontSize="16" fill="currentColor">
              {SIGN_GLYPHS[i]}
            </text>
          </g>
        );
      })}
      {houses?.cusps.map((cusp, i) => {
        const [x, y] = polar(cusp, 114),
          [tx, ty] = polar(cusp + 15, 46);
        return (
          <g key={`house-${i}`}>
            <line x1="160" y1="160" x2={x} y2={y} stroke="currentColor" strokeDasharray="2 4" opacity=".27" />
            <text x={tx} y={ty + 3} textAnchor="middle" fontSize="9" fill="currentColor" opacity=".7">
              {i + 1}
            </text>
          </g>
        );
      })}
      {houses &&
        [
          { angle: houses.ascendant, name: 'ASC' },
          { angle: houses.midheaven, name: 'MC' },
        ].map((mark) => {
          const [x, y] = polar(mark.angle, 151);
          return (
            <text
              key={mark.name}
              x={x}
              y={y + 3}
              textAnchor="middle"
              fontSize="9"
              fill="currentColor"
              fontWeight="700"
            >
              {mark.name}
            </text>
          );
        })}
      {chart?.positions.map((p, i) => {
        const [x, y] = polar(p.longitude, 91 - (i % 3) * 11),
          [tx, ty] = polar(p.longitude, 112);
        return (
          <g key={p.id}>
            <line x1="160" y1="160" x2={tx} y2={ty} stroke="currentColor" opacity=".1" />
            <circle cx={tx} cy={ty} r="2.4" fill="currentColor" />
            <text x={x} y={y + 5} fontSize="17" textAnchor="middle" fill="currentColor">
              <title>
                {p.name} {p.sign} {p.degree.toFixed(2)}°
              </title>
              {bodyGlyphs[i]}
            </text>
          </g>
        );
      })}
      {!chart && (
        <>
          <path
            d="M160 106 L173 147 L214 160 L173 173 L160 214 L147 173 L106 160 L147 147 Z"
            fill="none"
            stroke="currentColor"
            opacity=".7"
          />
          <circle cx="160" cy="160" r="9" fill="none" stroke="currentColor" />
        </>
      )}
      <circle cx="160" cy="160" r="2.5" fill="currentColor" />
    </svg>
  );
}

type AstroResult = {
  mode: Mode;
  title: string;
  a: Chart;
  b?: Chart;
  display: Chart;
  aspects: Aspect[];
  orb: number;
  ayanamsa?: number;
  ayanamsaMethod?: string;
  housesA?: Houses;
  housesB?: Houses;
  dasha?: ReturnType<typeof vimshottariTimeline>;
  inputs: {
    date: string;
    time: string;
    offset: string;
    latitude: string;
    longitude: string;
    houseSystem: string;
    dateB?: string;
    timeB?: string;
    offsetB?: string;
    latitudeB?: string;
    longitudeB?: string;
  };
};
function AstrologyTool({ tool, onSave }: Props) {
  const initialMode = MODES.find((m) => m.id === tool)?.id ?? 'natal';
  const mode = initialMode;
  const [date, setDate] = useState('1995-06-15'),
    [time, setTime] = useState('12:00'),
    [offset, setOffset] = useState('8');
  const [dateB, setDateB] = useState('2026-12-03'),
    [timeB, setTimeB] = useState('12:00'),
    [offsetB, setOffsetB] = useState('8');
  const [orb, setOrb] = useState('6'),
    [ayanamsa, setAyanamsa] = useState(''),
    [ayanamsaMode, setAyanamsaMode] = useState('lahiri'),
    [yearDays, setYearDays] = useState('365.25');
  const [latitude, setLatitude] = useState('39.9042'),
    [longitude, setLongitude] = useState('116.4074');
  const [latitudeB, setLatitudeB] = useState('31.2304'),
    [longitudeB, setLongitudeB] = useState('121.4737');
  const [houseSystem, setHouseSystem] = useState<HouseSystem | 'none'>('whole-sign');
  const [result, setResult] = useState<AstroResult | null>(null),
    [error, setError] = useState('');
  useEffect(() => {
    setResult(null);
    setError('');
  }, [
    mode,
    date,
    time,
    offset,
    dateB,
    timeB,
    offsetB,
    orb,
    ayanamsa,
    latitude,
    longitude,
    latitudeB,
    longitudeB,
    houseSystem,
    ayanamsaMode,
    yearDays,
  ]);
  const twoCharts = ['transit', 'synastry', 'composite'].includes(mode);
  const useHouses = houseSystem !== 'none' && mode !== 'composite';
  function fillProfile(p: Profile, second = false) {
    const offset = String(profileTime(p).result.offsetMinutes / 60);
    (second ? setDateB : setDate)(p.date);
    (second ? setTimeB : setTime)(p.time);
    (second ? setOffsetB : setOffset)(offset);
    (second ? setLongitudeB : setLongitude)(p.city ? String(p.longitude) : '');
    (second ? setLatitudeB : setLatitude)(p.city ? String(p.latitude) : '');
    if (!p.city) setHouseSystem('none');
    setResult(null);
    setError('');
  }
  const title = MODES.find((m) => m.id === mode)!.name;
  function run(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      if (!offset.trim() || (twoCharts && !offsetB.trim()) || !orb.trim())
        throw new Error('请填写UTC偏移与容许度。');
      if (
        useHouses &&
        (!latitude.trim() ||
          !longitude.trim() ||
          (mode === 'synastry' && (!latitudeB.trim() || !longitudeB.trim())))
      )
        throw new Error('计算宫位需要出生地经纬度；也可选择只看天体位置。');
      const instant = parseLocalDateTime(date, time, Number(offset)),
        a = planetaryChart(instant);
      const b = twoCharts ? planetaryChart(parseLocalDateTime(dateB, timeB, Number(offsetB))) : undefined;
      let display = a,
        shift = 0,
        ayanamsaMethod: string | undefined;
      if (mode === 'composite' && b) display = compositeChart(a, b);
      if (mode === 'vedic') {
        if (ayanamsaMode === 'manual' && !ayanamsa.trim())
          throw new Error('请输入该日期对应的手动岁差偏移值。');
        const lahiri = ayanamsaMode === 'lahiri' ? lahiriAyanamsa(instant) : undefined;
        shift = lahiri?.value ?? Number(ayanamsa);
        ayanamsaMethod = lahiri?.method ?? '手动岁差值';
        display = { ...siderealChart(a, shift), frame: `恒星黄道 · ${ayanamsaMethod} ${shift.toFixed(6)}°` };
      }
      const housesA = useHouses
        ? chartHouses(a, Number(latitude), Number(longitude), houseSystem as HouseSystem, shift)
        : undefined;
      const housesB =
        useHouses && mode === 'synastry' && b
          ? chartHouses(b, Number(latitudeB), Number(longitudeB), houseSystem as HouseSystem)
          : undefined;
      const dasha =
        mode === 'vedic'
          ? vimshottariTimeline(
              instant,
              display.positions.find((p) => p.id === 'Moon')!.longitude,
              Number(yearDays),
            )
          : undefined;
      const aspects =
        mode === 'transit' && b
          ? findAspects(b.positions, a.positions, Number(orb))
          : mode === 'synastry' && b
            ? findAspects(a.positions, b.positions, Number(orb))
            : findAspects(display.positions, undefined, Number(orb));
      setResult({
        mode,
        title,
        a,
        b,
        display,
        aspects,
        housesA,
        housesB,
        dasha,
        orb: Number(orb),
        ...(mode === 'vedic' ? { ayanamsa: shift, ayanamsaMethod } : {}),
        inputs: {
          date,
          time,
          offset,
          latitude,
          longitude,
          houseSystem: mode === 'composite' ? 'none' : houseSystem,
          ...(twoCharts ? { dateB, timeB, offsetB, latitudeB, longitudeB } : {}),
        },
      });
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : '计算暂时无法完成，请检查输入。');
    }
  }
  const mansion =
    result?.mode === 'vedic'
      ? moonMansion(result.display.positions.find((p) => p.id === 'Moon')!.longitude)
      : undefined;
  return (
    <section className="tool-panel west-tool">
      <Heading eyebrow="THE SKY, AT YOUR MOMENT" title="星盘实验室">
        把一个时刻放回天空。先观察天体的位置，再慢慢理解符号。
      </Heading>
      <div className="west-mode-tabs" aria-label="星盘模式">
        {MODES.map((m) => (
          <button
            type="button"
            key={m.id}
            aria-pressed={mode === m.id}
            onClick={() => {
              if (mode !== m.id) window.location.hash = `/workshop/${m.id}`;
            }}
          >
            {m.name}
          </button>
        ))}
      </div>
      <ProfilePicker
        label={twoCharts ? '第一张星盘 · 带入档案' : '带入档案'}
        onPick={(p) => fillProfile(p)}
      />
      {['synastry', 'composite'].includes(mode) && (
        <ProfilePicker label="第二张星盘 · 带入档案" onPick={(p) => fillProfile(p, true)} />
      )}
      <div className="west-astro-workspace">
        <form className="tool-form" onSubmit={run}>
          <fieldset>
            <legend>
              {twoCharts
                ? mode === 'transit'
                  ? '本命时刻'
                  : '第一张星盘'
                : tool === 'astrology'
                  ? '所选时刻'
                  : '输入出生时刻'}
            </legend>
            <div className="form-grid">
              <label className="field">
                公历日期
                <input
                  aria-label="第一日期"
                  type="date"
                  value={date}
                  min="1900-01-01"
                  max="2100-12-31"
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                当地钟表时间
                <input
                  aria-label="第一时间"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                UTC偏移（小时）
                <input
                  aria-label="第一UTC偏移"
                  type="number"
                  min="-12"
                  max="14"
                  step="any"
                  value={offset}
                  onChange={(e) => setOffset(e.target.value)}
                  required
                />
                <small>例如北京 +8，纽约按当日为 −5 或 −4。</small>
              </label>
              <label className="field">
                相位容许度
                <select value={orb} onChange={(e) => setOrb(e.target.value)}>
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n}° · 统一容许度
                    </option>
                  ))}
                </select>
              </label>
              {mode !== 'composite' && (
                <label className="field">
                  宫位计算
                  <select
                    aria-label="宫位计算"
                    value={houseSystem}
                    onChange={(e) => setHouseSystem(e.target.value as HouseSystem | 'none')}
                  >
                    <option value="whole-sign">整宫制 · 上升星座为第一宫</option>
                    <option value="equal">等宫制 · 从上升点每30°一宫</option>
                    <option value="none">只看天体位置 · 不计算宫位</option>
                  </select>
                </label>
              )}
              {useHouses && (
                <CoordinateFields
                  latitude={latitude}
                  longitude={longitude}
                  setLatitude={setLatitude}
                  setLongitude={setLongitude}
                  label="第一"
                />
              )}
            </div>
            {useHouses && (
              <p className="muted west-small">
                默认坐标为北京示例，请改为实际出生地。出生时间不确定时，宫位也会随之变化。
              </p>
            )}
          </fieldset>
          {twoCharts && (
            <fieldset>
              <legend>{mode === 'transit' ? '行运时刻' : '第二张星盘'}</legend>
              <div className="form-grid">
                <label className="field">
                  公历日期
                  <input
                    aria-label="第二日期"
                    type="date"
                    value={dateB}
                    min="1900-01-01"
                    max="2100-12-31"
                    onChange={(e) => setDateB(e.target.value)}
                    required
                  />
                </label>
                <label className="field">
                  当地钟表时间
                  <input
                    aria-label="第二时间"
                    type="time"
                    value={timeB}
                    onChange={(e) => setTimeB(e.target.value)}
                    required
                  />
                </label>
                <label className="field">
                  UTC偏移（小时）
                  <input
                    aria-label="第二UTC偏移"
                    type="number"
                    min="-12"
                    max="14"
                    step="any"
                    value={offsetB}
                    onChange={(e) => setOffsetB(e.target.value)}
                    required
                  />
                </label>
                {useHouses && mode === 'synastry' && (
                  <CoordinateFields
                    latitude={latitudeB}
                    longitude={longitudeB}
                    setLatitude={setLatitudeB}
                    setLongitude={setLongitudeB}
                    label="第二"
                  />
                )}
              </div>
              {useHouses && mode === 'synastry' && (
                <p className="muted west-small">第二盘默认坐标为上海示例。</p>
              )}
            </fieldset>
          )}
          {mode === 'vedic' && (
            <fieldset>
              <legend>恒星黄道与Vimshottari大运</legend>
              <div className="form-grid">
                <label className="field">
                  岁差基准
                  <select
                    aria-label="岁差基准"
                    value={ayanamsaMode}
                    onChange={(e) => setAyanamsaMode(e.target.value)}
                  >
                    <option value="lahiri">Lahiri近似 · 按日期计算</option>
                    <option value="manual">手动输入 Ayanamsa</option>
                  </select>
                  <small>近似模型：1956参考历元与岁差/章动转换。</small>
                </label>
                <label className="field">
                  大运约定年长
                  <select
                    aria-label="大运年长"
                    value={yearDays}
                    onChange={(e) => setYearDays(e.target.value)}
                  >
                    <option value="365.25">365.25日 · Julian年</option>
                    <option value="360">360日 · 传统约定年</option>
                  </select>
                </label>
                {ayanamsaMode === 'manual' && (
                  <label className="field">
                    该时刻的岁差偏移（度）
                    <input
                      aria-label="手动岁差值"
                      type="number"
                      min="0"
                      max="40"
                      step="any"
                      value={ayanamsa}
                      onChange={(e) => setAyanamsa(e.target.value)}
                      required
                    />
                    <small>需与当前日期对应；结果会保留输入值。</small>
                  </label>
                )}
              </div>
            </fieldset>
          )}
          <p className="notice">
            使用地心日期真黄道。UTC偏移请包含出生当地当日的夏令时；程序不根据经纬度推断时区。宫位采用几何地平线，不计大气折射。
          </p>
          {mode === 'vedic' && (
            <p className="muted west-small">
              提供27月宿、四分位及九段大运，采用月宿角度比例法。分盘、交点位置和分运尚未计算。
            </p>
          )}
          <ErrorNotice error={error} />
          <button className="button primary" type="submit">
            <Sparkles size={16} />
            生成{title}
          </button>
        </form>
        <aside className="west-sky-preview">
          <StarWheel chart={result?.display} houses={result?.housesA} />
          <span className="eyebrow">AS ABOVE, SO WITHIN</span>
          <p>
            固定黄道坐标 · 白羊零度在左方
            <br />
            {result?.housesA ? '虚线为宫头 · ASC上升 / MC天顶' : '计算后显示天体与所选宫位'}
          </p>
        </aside>
      </div>
      {result && (
        <div className="result-panel" aria-live="polite">
          <div className="result-heading">
            <div>
              <span className="eyebrow">YOUR CELESTIAL MAP</span>
              <h3>{result.title} · 位置与相位</h3>
            </div>
            <SaveButton title={`${result.title} · ${result.inputs.date}`} data={result} onSave={onSave} />
          </div>
          <ResultReading toolId={tool} data={result} />
          <p className="muted west-small">
            {result.display.frame}。第一时刻UTC：{result.a.utc.replace('T', ' ').replace('.000Z', '')}
            {result.b && <>；第二时刻UTC：{result.b.utc.replace('T', ' ').replace('.000Z', '')}</>}。
          </p>
          {result.mode === 'composite' && (
            <p className="notice">
              对应天体黄经的短弧中点，不是实际天空，也不是Davison时空中点盘。此组合盘不生成宫位或逆行状态。
            </p>
          )}
          <HouseResults
            a={result.housesA}
            b={result.housesB}
            display={result.display}
            second={result.b}
            mode={result.mode}
          />
          {mansion && (
            <div className="result-grid">
              <div className="stat-box">
                <span>月亮所在月宿</span>
                <strong>{mansion.name}</strong>
              </div>
              <div className="stat-box">
                <span>Pada · 四分位</span>
                <strong>第 {mansion.pada} 分位</strong>
              </div>
              <div className="stat-box">
                <span>{result.ayanamsaMethod}</span>
                <strong>{result.ayanamsa?.toFixed(4)}°</strong>
              </div>
            </div>
          )}
          <div className="west-table-wrap">
            <table className="data-table">
              <caption className="west-caption">
                {result.mode === 'transit'
                  ? '本命与行运位置'
                  : result.mode === 'synastry'
                    ? '两张星盘的天体位置'
                    : '十天体黄经'}
              </caption>
              <thead>
                <tr>
                  <th>天体</th>
                  <th>{twoCharts && result.mode !== 'composite' ? '第一张星盘' : '黄道宫'}</th>
                  <th>黄经</th>
                  {result.b && ['transit', 'synastry'].includes(result.mode) ? (
                    <th>{result.mode === 'transit' ? '行运位置' : '第二张星盘'}</th>
                  ) : (
                    <th>状态</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {result.display.positions.map((p) => {
                  const second = result.b?.positions.find((q) => q.id === p.id);
                  return (
                    <tr key={p.id}>
                      <th scope="row">{p.name}</th>
                      <td>
                        {SIGN_GLYPHS[p.signIndex]} {p.sign} {p.degree.toFixed(2)}°
                      </td>
                      <td>{p.longitude.toFixed(3)}°</td>
                      <td>
                        {second && ['transit', 'synastry'].includes(result.mode)
                          ? `${second.sign} ${second.degree.toFixed(2)}°${second.retrograde ? ' ℞' : ''}`
                          : p.speed === undefined
                            ? '中点'
                            : p.retrograde
                              ? '逆行 ℞'
                              : '顺行'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="west-table-wrap">
            <table className="data-table">
              <caption className="west-caption">
                主要相位 · 容许度 {result.orb}°
                {result.mode === 'transit'
                  ? ' · 行运 → 本命'
                  : result.mode === 'synastry'
                    ? ' · 第一盘 → 第二盘'
                    : ''}
              </caption>
              <thead>
                <tr>
                  <th>天体组合</th>
                  <th>相位</th>
                  <th>实际角距</th>
                  <th>偏离精确相位</th>
                </tr>
              </thead>
              <tbody>
                {result.aspects.map((a, i) => (
                  <tr key={`${a.fromId}-${a.toId}-${i}`}>
                    <th scope="row">
                      {a.from} · {a.to}
                    </th>
                    <td>
                      {a.name} {a.angle}°
                    </td>
                    <td>{a.separation.toFixed(2)}°</td>
                    <td>{a.orb.toFixed(2)}°</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {result.aspects.length === 0 && <p className="muted">在当前容许度内未找到五种主要相位。</p>}
          </div>
          {result.dasha && <DashaResults dasha={result.dasha} />}
          <p className="notice">位置可计算，象征解读属于传统。相位不等同个人命运、关系成败或事件预报。</p>
        </div>
      )}
      <Sources>
        <SourceLink href={LINK.astronomy}>Astronomy Engine · 坐标说明</SourceLink>
        <SourceLink href={LINK.sidereal}>宫制与岁差参考</SourceLink>
        <SourceLink href={LINK.charts}>比较盘与组合盘方法</SourceLink>
        {mode === 'vedic' && (
          <SourceLink href="https://vedic-astro.s3.amazonaws.com/books/bhrihat_parasara_hora_shastra.pdf">
            BPHS · 第46章大运规则
          </SourceLink>
        )}
      </Sources>
    </section>
  );
}

function TarotTool({ onSave }: { onSave: Save }) {
  const incoming = useQuestion('workshop/tarot');
  const [question, setQuestion] = useState(incoming?.question ?? ''),
    [focus, setFocus] = useState<ReadingFocus | ''>(incoming?.focus ?? '');
  const [setup, setSetup] = useState(() => createTarotSetup(incoming?.spread));
  const [result, setResult] = useState<
      | (ReturnType<typeof prepareTarotInput> & {
          question: string;
          focus?: ReadingFocus;
          drawnAt: string;
        })
      | null
    >(null),
    [error, setError] = useState('');
  const count = setup.selections.length;
  const positions = result ? storedTarotPositions(result, result.cards.length) : [];
  function draw(e: FormEvent) {
    e.preventDefault();
    try {
      setResult({
        ...prepareTarotInput(setup),
        question: question.trim(),
        ...(focus ? { focus } : {}),
        drawnAt: new Date().toISOString(),
      });
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <section className="tool-panel west-tool">
      <Heading eyebrow="A MOMENT FOR REFLECTION" title="让一张牌，打开一个角度">
        带着一个开放的问题选择牌阵，随机抽牌或录入自己的实体牌，再按牌位阅读。
      </Heading>
      <form
        className="tool-form"
        onSubmit={draw}
        onChange={() => {
          setResult(null);
          setError('');
        }}
      >
        <label className="field">
          你想探索的问题 <span className="muted">（可选）</span>
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={500}
            placeholder="例如：面对这次变化，我可以先做什么？"
            rows={2}
          />
        </label>
        <label className="field">
          我想把牌义放在哪个生活角度？ <span className="muted">（可选）</span>
          <select value={focus} onChange={(event) => setFocus(event.target.value as ReadingFocus | '')}>
            <option value="">综合阅读</option>
            {READING_FOCUSES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <TarotSetup value={setup} onChange={setSetup} />
        <button className="button primary" type="submit">
          <Sparkles size={16} />
          {result && setup.drawMode === 'random' ? '重新洗牌与抽取' : tarotSubmitLabel(setup)}
        </button>
        <ErrorNotice error={error} />
      </form>
      {result && <TarotResultContext data={result} />}
      {result && <ResultReading toolId="tarot" data={result} />}
      <div
        className={`west-card-spread ${result?.cards.length === 1 || (!result && count === 1) ? 'single' : ''}`}
        aria-live="polite"
      >
        {result
          ? result.cards.map((card, i) => (
              <article
                className="west-tarot-card revealed"
                key={`${result.drawnAt}-${card.id}`}
                style={{ '--reveal-delay': `${i * 100}ms` } as CSSProperties}
              >
                <span className="eyebrow">{positions[i]?.label}</span>
                <div className={`west-card-face ${card.reversed ? 'is-reversed' : ''}`} aria-hidden="true">
                  <div className="west-card-orbit" />
                  <span>{card.symbol}</span>
                  <i>✦</i>
                </div>
                <small>{card.english}</small>
                <h3>{card.name}</h3>
                <span className="tag">
                  {card.reversed ? '逆位 · 向内观察' : '正位'} · {card.keyword}
                </span>
                <p>{card.prompt}</p>
                {positions[i]?.prompt && <p className="west-position-prompt">{positions[i].prompt}</p>}
                {card.reversed && (
                  <p className="muted west-small">
                    也可以问：这一主题是否被压抑、过度强调，或需要换一种表达？
                  </p>
                )}
              </article>
            ))
          : Array.from({ length: count }, (_, i) => (
              <div className="west-tarot-card card-back" key={i} aria-label="待抽取的牌">
                <div className="west-card-orbit" />
                <span>✦</span>
                <small>ARCANA VERSE</small>
              </div>
            ))}
      </div>
      {result && (
        <div className="west-save-row">
          {result.question && <p className="muted">你当时的问题：{result.question}</p>}
          <SaveButton
            title={`塔罗 · ${result.cards.map((c) => c.name).join('、')}`}
            data={result}
            onSave={onSave}
          />
        </div>
      )}
      <p className="notice">
        采用Rider–Waite–Smith的78张牌结构，牌位与提示语为本站原创练习。系统抽牌使用浏览器安全随机数，实体牌由你录入；同组牌不重复。逆位是可选读法，不表示坏事。
      </p>
      <Sources>
        <SourceLink href={LINK.tarot}>Waite原著</SourceLink>
        <SourceLink href={LINK.tarotMuseum}>V&A · 纸牌历史</SourceLink>
      </Sources>
    </section>
  );
}

function NumerologyTool({ onSave }: { onSave: Save }) {
  type NumerologyResult =
    (ReturnType<typeof lifePath> & { kind: 'life-path' }) | ReturnType<typeof expressionNumber>;
  const [mode, setMode] = useState<'life-path' | 'expression'>('life-path'),
    [date, setDate] = useState('1995-06-15'),
    [name, setName] = useState(''),
    [masters, setMasters] = useState(true),
    [result, setResult] = useState<NumerologyResult | null>(null),
    [error, setError] = useState('');
  useEffect(() => {
    setResult(null);
    setError('');
  }, [mode, date, name, masters]);
  function run(e: FormEvent) {
    e.preventDefault();
    try {
      setResult(
        mode === 'expression'
          ? expressionNumber(name, masters)
          : { ...lifePath(date, masters), kind: 'life-path' },
      );
      setError('');
    } catch (e) {
      setResult(null);
      setError((e as Error).message);
    }
  }
  return (
    <section className="tool-panel west-tool">
      <Heading eyebrow="THE LANGUAGE OF NUMBERS" title="生命数秘 · 一次数字练习">
        区分生日与姓名的计算规则，看见归数的每一步，再把数字作为一个书写自己的起点。
      </Heading>
      {mode === 'life-path' && (
        <ProfilePicker
          needsTime={false}
          onPick={(p) => {
            setDate(p.date);
            setResult(null);
          }}
        />
      )}
      <form className="tool-form" onSubmit={run}>
        <div className="west-inline-fields">
          <label className="field">
            计算方式
            <select
              aria-label="数秘计算方式"
              value={mode}
              onChange={(e) => setMode(e.target.value as 'life-path' | 'expression')}
            >
              <option value="life-path">生命灵数 · 公历生日</option>
              <option value="expression">命运数字 · 出生姓名</option>
            </select>
          </label>
          {mode === 'life-path' ? (
            <label className="field">
              公历出生日期
              <input
                type="date"
                min="1900-01-01"
                max="2100-12-31"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
          ) : (
            <label className="field west-name-input">
              出生全名（A–Z）
              <input
                aria-label="出生全名"
                type="text"
                autoComplete="off"
                spellCheck={false}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如 Nicholas Evan Smith"
                aria-describedby="name-number-policy"
              />
            </label>
          )}
          <label className="west-check">
            <input type="checkbox" checked={masters} onChange={(e) => setMasters(e.target.checked)} />
            保留主数 11、22、33
          </label>
          <button className="button primary" type="submit">
            计算与展开
          </button>
        </div>
        {mode === 'expression' && (
          <p id="name-number-policy" className="muted west-small">
            按本来源使用出生时的完整姓名，包括中间名与连姓。仅支持A–Z，不区分大小写；半角空格、连字符 - 与撇号
            ' ‘ ’ 不计数。
            汉字、重音字母、数字及其他符号会报错，不自动转写或删除。最多160字符。若需转写，请自行确定拼写并保留这一约定。
          </p>
        )}
        <ErrorNotice error={error} />
      </form>
      {mode === 'expression' && (
        <details className="west-detail west-name-table">
          <summary>查看字母表与公开示例</summary>
          <div className="west-table-wrap">
            <table className="data-table">
              <caption className="west-caption">A–Z循环1至9 · 空格和允许的标点不计值</caption>
              <thead>
                <tr>
                  <th>数值</th>
                  <th>字母</th>
                </tr>
              </thead>
              <tbody>
                {NAME_NUMBER_TABLE.map((row) => (
                  <tr key={row.value}>
                    <th scope="row">{row.value}</th>
                    <td>{row.letters}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted west-small">
            Numerology.com公开示例：Nicholas Evan Smith，全部字母合计75 → 12 → 3。
          </p>
        </details>
      )}
      {result && (
        <div className="result-panel west-number-result" aria-live="polite">
          <ResultReading toolId="numerology" data={result} />
          <div className="west-number-orbit">
            <span>{result.value}</span>
          </div>
          <div className="west-number-detail">
            <span className="eyebrow">
              {result.kind === 'expression' ? 'EXPRESSION / DESTINY' : result.date}
            </span>
            <h3>{result.kind === 'expression' ? `命运数字 · ${result.value}` : result.title}</h3>
            {result.kind === 'expression' ? (
              <>
                <p className="west-name-value">{result.normalizedName}</p>
                <p className="muted west-small">逐字赋值（Y始终作为字母7参与）：</p>
                <ol className="west-letter-values" aria-label="姓名逐字数值">
                  {result.letters.map((letter) => (
                    <li key={letter.index}>
                      <span>{letter.letter}</span>
                      <strong>{letter.value}</strong>
                    </li>
                  ))}
                </ol>
                <p className="muted west-small">
                  共{result.letters.length}个字母，原始总和{result.total}；{result.ignoredSeparators.length}
                  个允许的分隔字符未计值。
                </p>
              </>
            ) : (
              <p>{result.prompt}</p>
            )}
            <div className="west-equations">
              {result.steps.map((s, i) => (
                <p key={i}>{s}</p>
              ))}
            </div>
            <p className="muted west-small">
              {result.rule} {result.keepMasters ? '遇到11、22、33时保留。' : '全部归到1至9。'}
            </p>
            {result.kind === 'expression' && (
              <p className="muted west-small">
                全字母合计法。关闭主数是本站用于比较归数结果的选项；来源默认保留11、22、33。
              </p>
            )}
            <SaveButton
              title={
                result.kind === 'expression'
                  ? `命运数字 · ${result.value} · ${result.normalizedName}`
                  : `数秘 · ${result.value} · ${result.date}`
              }
              data={result}
              onSave={onSave}
            />
          </div>
        </div>
      )}
      <p className="notice">
        {mode === 'expression'
          ? '这里的“命运数字”采用Numerology.com的Expression / Destiny定义：姓名全部字母先合计，随后归数。其他作者也采用分姓名部分归数，遇到主数时可能得到不同结果；本页不将两种方法混算。数字不证明人格、能力或未来事件。'
          : '这里采用“全日期逐位相加”法。其他流派的分组归数可能不同；数字是象征提示，不是人格评分或成功概率。'}
      </p>
      <Sources>
        {mode === 'expression' ? (
          <>
            <SourceLink href={EXPRESSION_SOURCE}>Numerology.com · 全名合计法与示例</SourceLink>
            <SourceLink href="https://www.worldnumerology.com/numerology-expression/">
              Hans Decoz · 字母表及不同归数方法
            </SourceLink>
          </>
        ) : (
          <SourceLink href={LINK.numbers}>Sepharial · 近代数字象征背景</SourceLink>
        )}
      </Sources>
    </section>
  );
}

function DiceTool({ onSave }: { onSave: Save }) {
  const incoming = useQuestion('workshop/dice');
  const [question, setQuestion] = useState(incoming?.question ?? ''),
    [focus, setFocus] = useState<ReadingFocus | ''>(incoming?.focus ?? ''),
    [result, setResult] = useState<
      (ReturnType<typeof rollAstrologyDice> & { question: string; rolledAt: string }) | null
    >(null),
    [error, setError] = useState('');
  function roll(e: FormEvent) {
    e.preventDefault();
    try {
      setResult({ ...rollAstrologyDice(), question: question.trim(), rolledAt: new Date().toISOString() });
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <section className="tool-panel west-tool">
      <Heading eyebrow="THREE SYMBOLS, ONE NEW ANGLE" title="占星骰子">
        让三个随机符号成为问题的入口：一种动力、一种表达、一个生活主题。
      </Heading>
      <form className="tool-form" onChange={() => setResult(null)} onSubmit={roll}>
        <label className="field">
          记录一个问题（可选）
          <input
            value={question}
            maxLength={300}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="我想从哪个角度理解现在的处境？"
          />
        </label>
        <label className="field">
          我想把骰子放在哪个生活角度？ <span className="muted">（可选）</span>
          <select value={focus} onChange={(event) => setFocus(event.target.value as ReadingFocus | '')}>
            <option value="">综合阅读</option>
            {READING_FOCUSES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <button className="button primary" type="submit">
          <RefreshCw size={16} />
          投掷三枚骰子
        </button>
        <ErrorNotice error={error} />
      </form>
      <div className="west-dice-row" aria-live="polite">
        {[
          { title: '动力 · 行星', value: result?.planet ?? '☉' },
          { title: '表达 · 星座', value: result?.sign ?? '♈' },
          { title: '主题 · 宫位', value: result ? `第 ${result.house} 宫` : 'Ⅻ' },
        ].map((d) => (
          <div className="west-die" key={d.title}>
            <span>{d.value}</span>
            <small>{d.title}</small>
          </div>
        ))}
      </div>
      {result && (
        <div className="result-panel">
          <ResultReading toolId="dice" data={{ ...result, ...(focus ? { focus } : {}) }} />
          <h3>{result.theme}</h3>
          <p>
            在“{result.theme}”这一主题中，你看见了什么？把 {result.planet} 与 {result.sign}{' '}
            当作两个观察角度，写下一个可以在现实中验证的问题。
          </p>
          {result.question && <p className="muted">你当时的问题：{result.question}</p>}
          <SaveButton
            title={'占星骰子 · ' + result.planet + ' · ' + result.sign}
            data={{ ...result, ...(focus ? { focus } : {}) }}
            onSave={onSave}
          />
        </div>
      )}
      <p className="notice">
        三枚十二面骰使用安全随机数。行星骰含十天体与南北交点；宫位仅作为随机主题，不是当前天空或本命盘的计算结果。
      </p>
      <Sources>
        <SourceLink href={LINK.dice}>发行方 · 玩法说明</SourceLink>
      </Sources>
    </section>
  );
}

function RunesTool({ onSave }: { onSave: Save }) {
  const [count, setCount] = useState(1),
    [result, setResult] = useState<{ runes: Rune[]; drawnAt: string } | null>(null),
    [error, setError] = useState('');
  function draw(e: FormEvent) {
    e.preventDefault();
    try {
      setResult({ runes: drawRunes(count), drawnAt: new Date().toISOString() });
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <section className="tool-panel west-tool">
      <Heading eyebrow="LETTERS, MEMORY & MEANING" title="卢恩符文 · 文字与联想">
        认识24个老弗萨克字母，让现代提示语帮助你展开一段记录。
      </Heading>
      <form className="tool-form" onSubmit={draw}>
        <div className="west-inline-fields">
          <label className="field">
            抽取数量
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              <option value={1}>一个字母 · 自由联想</option>
              <option value={3}>三个字母 · 观察、思考、行动</option>
            </select>
          </label>
          <button className="button primary" type="submit">
            <Sparkles size={16} />
            抽取符文
          </button>
        </div>
        <ErrorNotice error={error} />
      </form>
      {result && <ResultReading toolId="runes" data={result} />}
      <div className="west-rune-grid" aria-live="polite">
        {result ? (
          result.runes.map((r, i) => (
            <article className="west-rune" key={`${result.drawnAt}-${r.name}`}>
              <span className="eyebrow">
                {result.runes.length === 1 ? '一段自由联想' : ['观察', '思考', '行动'][i]}
              </span>
              <div className="west-rune-stone">{r.glyph}</div>
              <h3>{r.name}</h3>
              <span className="tag">现代提示 · {r.keyword}</span>
              <p>{r.prompt}</p>
            </article>
          ))
        ) : (
          <div className="west-rune-placeholder" aria-hidden="true">
            ᚠ ᚱ ᛟ
          </div>
        )}
      </div>
      {result && (
        <div className="west-save-row">
          <SaveButton
            title={`符文 · ${result.runes.map((r) => r.name).join('、')}`}
            data={result}
            onSave={onSave}
          />
        </div>
      )}
      <p className="notice">
        符文原本是文字。这里使用老弗萨克24字母，无空白符文、不设逆位；关键词和提问为现代原创练习，不宣称是古代统一占卜规则。
      </p>
      <Sources>
        <SourceLink href={LINK.runes}>丹麦维京船博物馆 · 字母与碑铭</SourceLink>
      </Sources>
    </section>
  );
}

function KabbalahTool({ onSave }: { onSave: Save }) {
  const [selected, setSelected] = useState(0),
    [reflection, setReflection] = useState('');
  const item = SEFIROT[selected];
  return (
    <section className="tool-panel west-tool">
      <Heading eyebrow="A READING COMPANION" title="卡巴拉 · 十个概念的学习卡">
        从名词与阅读语境开始。选择一个概念，为自己的笔记留下一段思考。
      </Heading>
      <div className="west-learning-grid">
        <div className="west-sefirot-list" aria-label="十个Sefirot概念">
          {SEFIROT.map((s, i) => (
            <button
              type="button"
              key={s.name}
              className={selected === i ? 'selected' : ''}
              aria-pressed={selected === i}
              onClick={() => {
                setSelected(i);
                setReflection('');
              }}
            >
              <span>{String(i + 1).padStart(2, '0')}</span>
              <div>
                {s.chinese}
                <small>{s.name}</small>
              </div>
            </button>
          ))}
        </div>
        <article className="west-learning-card">
          <span className="eyebrow">{item.name}</span>
          <h3>{item.chinese}</h3>
          <span className="tag">学习联想 · {item.keyword}</span>
          <p>{item.prompt}</p>
          <ResultReading toolId="kabbalah" data={{ concept: item, reflection }} />
          <label className="field">
            我的阅读笔记
            <textarea
              value={reflection}
              maxLength={2000}
              onChange={(e) => setReflection(e.target.value)}
              rows={5}
              placeholder="把你的理解、疑问与想继续查阅的内容写下来。"
            />
          </label>
          <SaveButton
            title={`卡巴拉学习 · ${item.chinese}`}
            data={{ concept: item, reflection, method: '现代原创学习提示；不作宗教仪轨或个人预测。' }}
            onSave={onSave}
          />
        </article>
      </div>
      <p className="notice">
        这里使用后世常见的十个名称与简体译名，译法并不统一。《创造之书》里的十个sefirot不直接等同于后来的完整图式。学习提示为原创，不代表犹太宗教教义；不混入塔罗对应或运势评分。
      </p>
      <Sources>
        <SourceLink href={LINK.kabbalah}>Sefaria · 《创造之书》</SourceLink>
        <SourceLink href="https://www.sefaria.org/Tikkunei_Zohar.17a">《修订佐哈尔》17a</SourceLink>
      </Sources>
    </section>
  );
}

function CrystalsTool({ onSave }: { onSave: Save }) {
  const [selected, setSelected] = useState(0),
    [note, setNote] = useState('');
  const item = MINERALS[selected];
  return (
    <section className="tool-panel west-tool">
      <Heading eyebrow="A SMALL CABINET OF CURIOSITIES" title="水晶与矿物 · 观察之美">
        从材料、颜色与纹理认识一件矿物，把个人联想与物理性质分开记录。
      </Heading>
      <div className="west-mineral-tabs">
        {MINERALS.map((m, i) => (
          <button
            type="button"
            aria-pressed={selected === i}
            key={m.id}
            onClick={() => {
              setSelected(i);
              setNote('');
            }}
          >
            <span style={{ background: m.hue }} />
            {m.name}
            <small>{m.english}</small>
          </button>
        ))}
      </div>
      <div className="west-mineral-body">
        <div
          className="west-crystal-art"
          aria-label={`${item.name}的抽象示意图，非标本照片`}
          role="img"
          style={{ '--mineral-hue': item.hue } as CSSProperties}
        >
          <div />
          <div />
          <div />
          <small>FORM · LIGHT · TEXTURE</small>
        </div>
        <div>
          <span className="eyebrow">{item.english}</span>
          <h3>{item.name}</h3>
          <div className="west-mineral-meta">
            <span className="tag">{item.formula}</span>
            <span className="tag">{item.family}</span>
          </div>
          <p>{item.note}</p>
          <p className="muted">{item.question}</p>
          <ResultReading toolId="crystals" data={{ mineral: item, note }} />
          <label className="field">
            我的观察
            <textarea
              rows={3}
              value={note}
              maxLength={2000}
              onChange={(e) => setNote(e.target.value)}
              placeholder="写下你看到的颜色、形状，或一段属于自己的记忆。"
            />
          </label>
          <SaveButton title={`矿物笔记 · ${item.name}`} data={{ mineral: item, note }} onSave={onSave} />
        </div>
      </div>
      <p className="notice">内容用于自然史与审美学习，不提供晶石疗法、能量诊断、招财承诺或以出生信息配石。</p>
      <Sources>
        <SourceLink href={item.url}>{item.name} · 博物馆资料</SourceLink>
      </Sources>
    </section>
  );
}

export default function WesternTools({ tool, onSave: rawSave }: Props) {
  const onSave: Save = (title, data) =>
    rawSave(
      title,
      withResultReading(tool === 'astro-dice' ? 'dice' : tool === 'transits' ? 'transit' : tool, data),
    );
  if (tool === 'tarot') return <TarotTool onSave={onSave} />;
  if (tool === 'numerology') return <NumerologyTool onSave={onSave} />;
  if (tool === 'dice' || tool === 'astro-dice') return <DiceTool onSave={onSave} />;
  if (tool === 'runes') return <RunesTool onSave={onSave} />;
  if (tool === 'kabbalah') return <KabbalahTool onSave={onSave} />;
  if (tool === 'crystals') return <CrystalsTool onSave={onSave} />;
  return <AstrologyTool tool={tool === 'transits' ? 'transit' : tool} onSave={onSave} />;
}
