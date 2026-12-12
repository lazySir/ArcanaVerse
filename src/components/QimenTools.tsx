import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { arrangeQimen, calculateQimen, QIMEN_SOURCES } from '../engine/qimen';
import type { QimenBoard, QimenInput, QimenResult } from '../engine/qimen';
import './qimen.css';
import ResultReading, { withResultReading } from './ResultReading';

type Result = (QimenBoard | QimenResult) & { example?: string };
const DISPLAY_ORDER = [4, 9, 2, 3, 5, 7, 8, 1, 6];
const PALACE_NAMES = ['', '坎', '坤', '震', '巽', '中', '乾', '兑', '艮', '离'];
const palaceName = (n: number) => `${PALACE_NAMES[n]} ${n}`;

export default function QimenTools({ onSave }: { onSave: (title: string, data: unknown) => boolean }) {
  const [date, setDate] = useState('2024-01-01');
  const [time, setTime] = useState('12:00');
  const [juMode, setJuMode] = useState<QimenInput['juMode']>('chaibu');
  const [dun, setDun] = useState<'yang' | 'yin'>('yang');
  const [ju, setJu] = useState('1');
  const [dayBoundary, setDayBoundary] = useState<QimenInput['dayBoundary']>('midnight');
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [selected, setSelected] = useState(1);
  useEffect(() => {
    setResult(null);
    setError('');
    setSaved(false);
  }, [date, time, juMode, dun, ju, dayBoundary]);

  function calculate(event: FormEvent) {
    event.preventDefault();
    setSaved(false);
    try {
      const next = calculateQimen({ date, time, juMode, dun, ju: Number(ju), dayBoundary });
      setResult(next);
      setSelected(next.chiefStar.palace);
      setError('');
    } catch (e) {
      setResult(null);
      setError((e as Error).message);
    }
  }
  function example(mode: 'yang' | 'yin') {
    try {
      const next = mode === 'yang' ? arrangeQimen('yang', 2, '丙午') : arrangeQimen('yin', 3, '丙申');
      setResult({ ...next, example: `《遁甲演义》${mode === 'yang' ? '阳遁二局丙午' : '阴遁三局丙申'}原例` });
      setSelected(next.chiefStar.palace);
      setError('');
      setSaved(false);
    } catch (e) {
      setResult(null);
      setError((e as Error).message);
    }
  }
  const chosen = result?.palaces.find((p) => p.number === selected);
  const calendar = result && 'juDerivation' in result ? result : null;
  return (
    <section className="tool-panel qm-tool">
      <div className="qm-intro">
        <span className="eyebrow">NINE PALACES · TRACEABLE RULES</span>
        <h2>循时入局，逐层复核。</h2>
        <p>从节气与干支定局，展开地盘、九星、八门与八神。每一步都有规则可查。</p>
      </div>
      <form className="tool-form" onSubmit={calculate}>
        <div className="form-grid">
          <label className="field">
            <span>排局公历日期</span>
            <input
              type="date"
              min="1901-01-01"
              max="2099-12-31"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className="field">
            <span>排局时间 · 东八区</span>
            <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <label className="field">
            <span>定局方式</span>
            <select
              aria-label="定局方式"
              value={juMode}
              onChange={(e) => setJuMode(e.target.value as QimenInput['juMode'])}
            >
              <option value="chaibu">拆补法 · 节气与符头定局</option>
              <option value="manual">手动指定阴阳遁与局数</option>
            </select>
          </label>
          <label className="field">
            <span>干支换日</span>
            <select
              aria-label="干支换日"
              value={dayBoundary}
              onChange={(e) => setDayBoundary(e.target.value as QimenInput['dayBoundary'])}
            >
              <option value="midnight">子正 · 00:00 换日</option>
              <option value="zi-hour">子初 · 23:00 换日</option>
            </select>
          </label>
          {juMode === 'manual' && (
            <>
              <label className="field">
                <span>阴阳遁</span>
                <select
                  aria-label="阴阳遁"
                  value={dun}
                  onChange={(e) => setDun(e.target.value as 'yang' | 'yin')}
                >
                  <option value="yang">阳遁</option>
                  <option value="yin">阴遁</option>
                </select>
              </label>
              <label className="field">
                <span>局数</span>
                <select aria-label="局数" value={ju} onChange={(e) => setJu(e.target.value)}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <option value={n} key={n}>
                      {n} 局
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
        <p className="notice">
          本工具采用时家转盘、中五寄坤、天禽随天芮。时间须先换算为固定
          UTC+08:00；其他地点可使用「时间与天文」工具核对。节气按实际交接时刻，不把整日都当作交节后。
        </p>
        <button className="button primary" type="submit">
          排出奇门局
        </button>
        {error && (
          <p className="notice qm-error" role="alert">
            {error}
          </p>
        )}
      </form>

      <div className="qm-examples">
        <div>
          <h3>用原典例子复算</h3>
          <p>固定原文的局数与时干支，核对排布。原例采用超神法，其历史日期不用于验证这里的拆补定局。</p>
        </div>
        <div className="qm-actions">
          <button type="button" className="button secondary" onClick={() => example('yang')}>
            复算阳遁原例
          </button>
          <button type="button" className="button secondary" onClick={() => example('yin')}>
            复算阴遁原例
          </button>
        </div>
      </div>

      {result && (
        <div className="result-panel qm-result" aria-live="polite">
          <ResultReading toolId="qimen" data={result} />
          <div className="result-heading">
            <div>
              <span className="eyebrow">{result.example ? '原典排布复核' : '时家转盘 · 结构排盘'}</span>
              <h2>
                {result.dun === 'yang' ? '阳遁' : '阴遁'} {result.ju} 局{' '}
                <span className="qm-hour">· {result.hourGanzhi}时</span>
              </h2>
              <p>{result.example || `${date} ${time} · UTC+08:00`}</p>
            </div>
            <button
              className="button secondary"
              disabled={saved}
              type="button"
              onClick={() => {
                const ok = onSave(
                  `奇门 · ${result.dun === 'yang' ? '阳遁' : '阴遁'}${result.ju}局 · ${result.hourGanzhi}`,
                  withResultReading('qimen', result),
                );
                if (ok) setSaved(true);
              }}
            >
              {saved ? '已保存奇门记录' : '保存奇门记录'}
            </button>
          </div>
          <div className="qm-summary">
            <div>
              <span>旬首 · 遁干</span>
              <strong>
                {result.xun.head} · {result.xun.hiddenStem}
              </strong>
            </div>
            <div className="qm-chief-star">
              <span>值符星</span>
              <strong>
                {result.chiefStar.name} → {palaceName(result.chiefStar.palace)}
              </strong>
            </div>
            <div className="qm-chief-door">
              <span>值使门</span>
              <strong>
                {result.chiefDoor.name} → {palaceName(result.chiefDoor.palace)}
              </strong>
            </div>
          </div>
          {calendar && (
            <div className="qm-calendar">
              <p>
                <strong>{calendar.juDerivation.mode === 'manual' ? '手动指定局数' : '拆补定局'}</strong> ·{' '}
                {calendar.pillars.year}年 {calendar.pillars.month}月 {calendar.pillars.day}日{' '}
                {calendar.pillars.hour}时
              </p>
              <p>
                节气：{calendar.solarTerm.name} · {calendar.solarTerm.at} 起；下节{' '}
                {calendar.solarTerm.nextName} · {calendar.solarTerm.nextAt}。
              </p>
              <p>
                定元日干支 {calendar.effectiveDayGanzhi} → 符头 {calendar.juDerivation.fuTou} →{' '}
                {calendar.juDerivation.yuan}。当前节气上／中／下元局数：
                {calendar.juDerivation.table.join(' / ')}。
              </p>
              {calendar.juDerivation.mode === 'manual' && (
                <p className="muted">
                  日期拆补参考为{calendar.juDerivation.automaticDun === 'yang' ? '阳' : '阴'}遁
                  {calendar.juDerivation.automaticJu}局；本盘使用你手动指定的规则。
                </p>
              )}
            </div>
          )}
          <p className="qm-orientation">南在上、北在下，东在左、西在右。点击任一宫查看各层。</p>
          <div className="qm-board" role="group" aria-label="奇门九宫盘">
            {DISPLAY_ORDER.map((number) => {
              const palace = result.palaces.find((p) => p.number === number)!;
              return (
                <button
                  type="button"
                  className={`qm-palace ${selected === number ? 'selected' : ''} ${number === 5 ? 'qm-center' : ''}`}
                  key={number}
                  aria-label={`查看${PALACE_NAMES[number]}${number}宫`}
                  aria-pressed={selected === number}
                  onClick={() => setSelected(number)}
                >
                  <span className="qm-palace-heading">
                    {PALACE_NAMES[number]}
                    {number}
                    <small>{palace.direction}</small>
                  </span>
                  <span className="qm-deity">{palace.deity || '中五寄坤'}</span>
                  <strong className="qm-star">{palace.stars.join('・') || '寄随天芮'}</strong>
                  <span className="qm-door">{palace.door || '无独立门位'}</span>
                  <span className="qm-stems">
                    <span>天 {palace.heavenStems.join('／') || '—'}</span>
                    <span>地 {palace.earthStem}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {chosen && (
            <div className="qm-palace-detail">
              <h3>
                {palaceName(chosen.number)}宫 · {chosen.direction}
              </h3>
              <p>
                地盘干：{chosen.earthStem}；天盘干：{chosen.heavenStems.join('、') || '寄随天芮所在宫'}。
              </p>
              <p>
                星：{chosen.stars.join('、') || '天禽随天芮寄转'}；门：{chosen.door || '中宫无独立门'}；神：
                {chosen.deity || '八神布于外八宫'}。
              </p>
              <p className="muted">
                三奇六仪、九星、八门、八神分别显示；地盘中五保留原干，天盘寄干随芮禽一起转动。
              </p>
            </div>
          )}
          <details className="qm-derivation">
            <summary>展开排布局数与逐层推导</summary>
            <ol>
              {result.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </details>
        </div>
      )}

      <div className="source-note qm-sources">
        <h3>本页规则与原始依据</h3>
        <p>
          原典支持结构规则与所列例子；拆补法另列现代开源实现作为对照。当前不含飞盘、置闰、超接定局、暗干、格局吉凶或事件断语。
        </p>
        <ul>
          {QIMEN_SOURCES.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.title} ↗
              </a>
              {source.note && <p>{source.note}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
