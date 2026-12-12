import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { DIVINATION_VERSION, mingGua, LUO_SHU, DIVINATION_SOURCES } from '../engine/divination';
import { eightMansions, flyStars, FENGSHUI_SOURCES } from '../engine/fengshui';
import ResultReading from './ResultReading';

type Props = { onSave: (title: string, data: unknown) => void };
function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small className="muted">{hint}</small>}
    </label>
  );
}
function Compass({ angle }: { angle: number }) {
  return (
    <svg className="dv-compass" viewBox="0 0 300 300" role="img" aria-label={`朝向角${angle}度，北在上`}>
      <circle cx="150" cy="150" r="132" fill="none" stroke="currentColor" strokeOpacity=".3" />
      <circle cx="150" cy="150" r="105" fill="none" stroke="currentColor" strokeOpacity=".15" />
      {Array.from({ length: 72 }, (_, i) => (
        <line
          key={i}
          x1="150"
          y1={i % 3 === 0 ? '18' : '23'}
          x2="150"
          y2="30"
          transform={`rotate(${i * 5} 150 150)`}
          stroke="currentColor"
          strokeOpacity={i % 3 === 0 ? '.7' : '.25'}
        />
      ))}
      {['北', '东北', '东', '东南', '南', '西南', '西', '西北'].map((label, i) => {
        const r = (i * Math.PI) / 4;
        return (
          <text
            key={label}
            x={150 + 88 * Math.sin(r)}
            y={155 - 88 * Math.cos(r)}
            textAnchor="middle"
            fill="currentColor"
            fontSize="13"
          >
            {label}
          </text>
        );
      })}
      <g transform={`rotate(${angle} 150 150)`}>
        <path d="M150 47 L139 156 L150 148 L161 156 Z" fill="currentColor" />
        <path d="M150 235 L139 156 L150 164 L161 156 Z" fill="currentColor" opacity=".25" />
      </g>
      <circle cx="150" cy="155" r="5" fill="#171c19" stroke="currentColor" />
    </svg>
  );
}
export default function FengshuiTools({ onSave }: Props) {
  const [angle, setAngle] = useState('180'),
    [period, setPeriod] = useState('9'),
    [year, setYear] = useState('1990');
  const [gender, setGender] = useState<'male' | 'female'>('male'),
    [boundary, setBoundary] = useState('after'),
    [method, setMethod] = useState<'basic' | 'replacement'>('basic');
  const [error, setError] = useState(''),
    [dirty, setDirty] = useState(false);
  const [includePersonal, setIncludePersonal] = useState(false);
  type Result = {
    chart: ReturnType<typeof flyStars>;
    gua: ReturnType<typeof mingGua> | null;
    person: ReturnType<typeof eightMansions> | null;
    house: ReturnType<typeof eightMansions>;
  };
  const [result, setResult] = useState<Result | null>(null);
  function submit(e: FormEvent) {
    e.preventDefault();
    try {
      const actual = flyStars(Number(period), Number(angle), method);
      const gua = includePersonal ? mingGua(Number(year), gender, boundary === 'before') : null;
      setResult({
        chart: actual,
        gua,
        person: gua ? eightMansions(gua.number) : null,
        house: eightMansions(actual.houseGua),
      });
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
          <Field label="朝向角 · 真北顺时针" hint="0°北、90°东、180°南；磁罗盘读数先校正磁偏角。">
            <input
              type="number"
              required
              step="0.1"
              value={angle}
              onChange={(e) => setAngle(e.target.value)}
            />
          </Field>
          <Field label="三元九运 · 运数" hint="依采用的建造／入伙规则确定，不自动用当年替代。">
            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <option key={n} value={n}>
                  {n} 运{n === 9 ? '（2024–2043）' : ''}
                </option>
              ))}
            </select>
          </Field>
          <Field label="玄空排法" hint="下卦用于正向；兼向是否用替卦由使用者明确选择。">
            <select value={method} onChange={(e) => setMethod(e.target.value as 'basic' | 'replacement')}>
              <option value="basic">三元下卦 · 正向</option>
              <option value="replacement">沈氏替卦 · 兼向</option>
            </select>
          </Field>
          <label className="fengshui-personal-toggle">
            <input
              type="checkbox"
              checked={includePersonal}
              onChange={(event) => setIncludePersonal(event.target.checked)}
            />
            <span>
              加算个人命卦（需要出生资料）<small>玄空三盘与宅卦不需要出生资料。</small>
            </span>
          </label>
          {includePersonal && (
            <>
              <Field label="出生公历年">
                <input
                  type="number"
                  required
                  min="1900"
                  max="2100"
                  step="1"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </Field>
              <Field label="传统命卦公式">
                <select value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female')}>
                  <option value="male">男命公式</option>
                  <option value="female">女命公式</option>
                </select>
              </Field>
              <Field label="出生与当年立春时刻" hint="先自行核对当年节气时刻；立春前归上一年。">
                <select value={boundary} onChange={(e) => setBoundary(e.target.value)}>
                  <option value="after">立春时刻或之后</option>
                  <option value="before">立春时刻之前</option>
                </select>
              </Field>
            </>
          )}
        </div>
        <button type="submit" className="button primary">
          排三盘与八宅
        </button>
        {error && (
          <p className="notice dv-error" role="alert">
            {error}
          </p>
        )}
      </form>
      {result && (
        <div className="result-panel" aria-live="polite">
          {!dirty && <ResultReading toolId="fengshui" data={result} />}
          {dirty && (
            <p className="notice" role="status">
              输入已更改，下方是上一次排盘。请重新计算后保存。
            </p>
          )}
          <div className="result-heading">
            <div>
              <span className="eyebrow">
                {result.chart.period} 运 · {result.chart.method === 'basic' ? '三元下卦' : '沈氏替卦'}
              </span>
              <h2>
                坐{result.chart.sitting.mountain}向{result.chart.compass.mountain} · {result.chart.yuan}
              </h2>
            </div>
            <button
              type="button"
              disabled={dirty}
              className="button secondary"
              onClick={() =>
                onSave(`玄空八宅 · 坐${result.chart.sitting.mountain}向${result.chart.compass.mountain}`, {
                  ...result,
                  version: DIVINATION_VERSION,
                  tool: 'fengshui',
                })
              }
            >
              保存记录
            </button>
          </div>
          <div className="result-grid">
            <div className="stat-box">
              <span>朝向 / 坐向</span>
              <strong>
                {result.chart.compass.angle.toFixed(1)}° / {result.chart.sitting.angle.toFixed(1)}°
              </strong>
              <small>
                离山心 {Math.abs(result.chart.offset).toFixed(1)}° · {result.chart.compass.mountain}山{' '}
                {result.chart.compass.mountainStart}°—{result.chart.compass.mountainEnd}°，含起点
              </small>
            </div>
            <div className="stat-box">
              <span>{result.gua ? '命卦 / 宅卦' : '宅卦'}</span>
              <strong>
                {result.gua ? `${result.gua.name}${result.gua.number} / ` : ''}
                {LUO_SHU.find((c) => c.value === result.chart.houseGua)?.trigram}
                {result.chart.houseGua}
              </strong>
              <small>
                {result.gua ? `${result.gua.group} · 命卦计算年 ${result.gua.effectiveYear}；` : ''}
                宅卦按坐山八方确定
              </small>
            </div>
          </div>
          <Compass angle={result.chart.compass.angle} />
          <p className="muted dv-small">罗盘北在上，箭头指向；下方传统九宫图采用南在上。</p>
          <h3>玄空三盘 · 上南下北，左东右西</h3>
          <p className="muted">每宫左侧为山星，右侧为向星；下方为运星。保留三层数字，不合成为吉凶分数。</p>
          <div className="dv-nine-grid dv-flight-grid">
            {result.chart.cells.map((c) => (
              <div key={c.direction} className={c.direction === '中' ? 'is-center' : ''}>
                <small>
                  {c.direction} · {c.trigram}
                </small>
                <div className="dv-star-pair">
                  <span>
                    <small>山</small>
                    {c.mountain}
                  </span>
                  <span>
                    <small>向</small>
                    {c.facing}
                  </span>
                </div>
                <span className="dv-period-star">运 {c.period}</span>
              </div>
            ))}
          </div>
          <div className="dv-table-wrap">
            <table className="data-table">
              <caption>山向星推导轨迹 · 顺飞为 +1，逆飞为 −1</caption>
              <thead>
                <tr>
                  <th>盘层</th>
                  <th>到宫运星</th>
                  <th>同元取山</th>
                  <th>阴阳 / 飞布</th>
                  <th>入中星</th>
                </tr>
              </thead>
              <tbody>
                {[result.chart.mountain, result.chart.facing].map((trace, i) => (
                  <tr key={i}>
                    <th>{i === 0 ? '山星盘' : '向星盘'}</th>
                    <td>
                      {trace.direction}宫 {trace.originalCenter}
                    </td>
                    <td>
                      {trace.sourceMountain}
                      {trace.borrowed ? '（五黄借运卦）' : ''}
                    </td>
                    <td>
                      {trace.yinYang} · {trace.forward ? '顺' : '逆'}飞
                    </td>
                    <td>
                      {trace.center}
                      {trace.center !== trace.originalCenter ? '（替星）' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="notice">
            顺序：中→西北→西→东北→南→北→西南→东→东南。到宫运星回本宫，按同元龙取阴阳，阳顺阴逆；五黄借本运同元阴阳。
            {result.chart.method === 'basic' && Math.abs(result.chart.offset) >= 3
              ? '当前角度偏离山心至少 3°；沈氏原文区分兼向起星，请核对是否应选替卦。'
              : ''}
            替卦按《沈氏玄空学》表替换山、向入中星；五黄保留五。
          </p>
          <h3>八宅 · 八方大游年</h3>
          <p className="muted">
            {result.person
              ? '命卦与宅卦分别作为伏位起点。'
              : '本次仅以宅卦作为伏位起点，未使用个人出生资料。'}
            此处用八方顺布的大游年法；门起法需要另设门卦，不能混用。
          </p>
          <div className="dv-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>方位 / 卦</th>
                  {result.person && (
                    <>
                      <th>命卦关系</th>
                      <th>命卦星名</th>
                    </>
                  )}
                  <th>宅卦关系</th>
                  <th>宅卦星名</th>
                </tr>
              </thead>
              <tbody>
                {result.house.map((p, i) => (
                  <tr key={p.direction}>
                    <th>
                      {p.direction} · {p.trigram}
                    </th>
                    {result.person && (
                      <>
                        <td>{result.person[i].relation}</td>
                        <td>{result.person[i].star}</td>
                      </>
                    )}
                    <td>{p.relation}</td>
                    <td>{p.star}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="notice">
            “生气、天医、延年、伏位、六煞、五鬼、祸害、绝命”是传统关系名称。数表不衡量建筑结构、健康或财富风险。
            {result.gua ? `命卦公式：${result.gua.formula}。` : '本次未启用个人命卦。'}
          </p>
          <div className="source-note dv-sources">
            <p>{DIVINATION_VERSION} · 三元下卦 / 沈氏替卦 / 大游年顺布</p>
            {[...FENGSHUI_SOURCES, DIVINATION_SOURCES.gua].map((s) => (
              <p key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.title}
                </a>
              </p>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
