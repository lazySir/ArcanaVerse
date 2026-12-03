import { SIGNS } from '../engine/western';
import type { Chart } from '../engine/western';
import { houseNumber } from '../engine/western-advanced';
import type { Houses, vimshottariTimeline } from '../engine/western-advanced';

export function zodiacLabel(longitude: number) {
  return `${SIGNS[Math.floor(longitude / 30)]} ${(longitude % 30).toFixed(2)}°`;
}

export function CoordinateFields({
  latitude,
  longitude,
  setLatitude,
  setLongitude,
  label,
}: {
  latitude: string;
  longitude: string;
  setLatitude: (v: string) => void;
  setLongitude: (v: string) => void;
  label: string;
}) {
  return (
    <>
      <label className="field">
        出生纬度
        <input
          aria-label={`${label}纬度`}
          type="number"
          min="-90"
          max="90"
          step="any"
          value={latitude}
          onChange={(e) => setLatitude(e.target.value)}
          required
        />
        <small>北纬为正，南纬为负；宫位限绝对值小于66°。</small>
      </label>
      <label className="field">
        出生经度
        <input
          aria-label={`${label}经度`}
          type="number"
          min="-180"
          max="180"
          step="any"
          value={longitude}
          onChange={(e) => setLongitude(e.target.value)}
          required
        />
        <small>东经为正，西经为负。请用实际出生地坐标。</small>
      </label>
    </>
  );
}

export function HouseResults({
  a,
  b,
  display,
  second,
  mode,
}: {
  a?: Houses;
  b?: Houses;
  display: Chart;
  second?: Chart;
  mode: string;
}) {
  if (!a) return null;
  return (
    <div className="west-house-results">
      <div className="result-grid">
        <div className="stat-box">
          <span>第一盘 · 上升 ASC</span>
          <strong>{zodiacLabel(a.ascendant)}</strong>
        </div>
        <div className="stat-box">
          <span>第一盘 · 天顶 MC</span>
          <strong>{zodiacLabel(a.midheaven)}</strong>
        </div>
        <div className="stat-box">
          <span>宫制 · 每宫30°</span>
          <strong>{a.system === 'whole-sign' ? '整宫制' : '等宫制'}</strong>
        </div>
      </div>
      {b && (
        <p className="muted west-small">
          第二盘：上升 {zodiacLabel(b.ascendant)}；天顶 {zodiacLabel(b.midheaven)}。
        </p>
      )}
      <p className="muted west-small">
        {a.system === 'whole-sign' ? '上升所在黄道宫的0°为第一宫起点。' : '上升点为第一宫起点。'}
        MC独立显示，不强制作为第十宫头。按黄经落宫，宫头计入后一宫。
      </p>
      <details className="west-detail">
        <summary>展开十二宫头与天体落宫</summary>
        <div className="west-table-wrap">
          <table className="data-table">
            <caption className="west-caption">
              宫头 · {a.latitude}°纬度 / {a.longitude}°经度
            </caption>
            <thead>
              <tr>
                <th>宫位</th>
                <th>第一盘宫头</th>
                {b && <th>第二盘宫头</th>}
              </tr>
            </thead>
            <tbody>
              {a.cusps.map((c, i) => (
                <tr key={i}>
                  <th scope="row">第 {i + 1} 宫</th>
                  <td>{zodiacLabel(c)}</td>
                  {b && <td>{zodiacLabel(b.cusps[i])}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="west-table-wrap">
          <table className="data-table">
            <caption className="west-caption">
              天体落宫
              {mode === 'transit' ? ' · 行运投射到本命宫位' : mode === 'synastry' ? ' · 双向叠盘' : ''}
            </caption>
            <thead>
              <tr>
                <th>天体</th>
                <th>第一盘落宫</th>
                {second && <th>{mode === 'transit' ? '行运落本命宫' : '第二盘自身 / 落第一盘'}</th>}
                {b && <th>第一盘落第二盘</th>}
              </tr>
            </thead>
            <tbody>
              {display.positions.map((p) => {
                const other = second?.positions.find((q) => q.id === p.id);
                return (
                  <tr key={p.id}>
                    <th scope="row">{p.name}</th>
                    <td>第 {a.planetHouses[p.id]} 宫</td>
                    {other && (
                      <td>
                        {b ? `${b.planetHouses[p.id]} / ` : ''}
                        {houseNumber(other.longitude, a.cusps)} 宫
                      </td>
                    )}
                    {b && <td>第 {houseNumber(p.longitude, b.cusps)} 宫</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function DashaResults({ dasha }: { dasha: ReturnType<typeof vimshottariTimeline> }) {
  return (
    <div className="west-dasha">
      <div className="west-dasha-balance">
        <span className="eyebrow">VIMSHOTTARI · MAHADASHA</span>
        <h3>
          出生余额：{dasha.periods[0].name} {dasha.balanceYears.toFixed(4)} 约定年
        </h3>
        <p>
          月亮已走过当前月宿的 {(dasha.elapsedFraction * 100).toFixed(3)}%；一约定年 = {dasha.yearDays} 日。
        </p>
      </div>
      <div className="west-table-wrap">
        <table className="data-table">
          <caption className="west-caption">九段大运 · 日期与时间均为UTC · 首段起点可能早于出生</caption>
          <thead>
            <tr>
              <th>主星</th>
              <th>完整年数</th>
              <th>起点（含）</th>
              <th>终点（不含）</th>
            </tr>
          </thead>
          <tbody>
            {dasha.periods.map((p, i) => (
              <tr key={p.ruler}>
                <th scope="row">
                  {p.name} · {p.ruler}
                  {i === 0 && <small className="west-born-period">出生所在段</small>}
                </th>
                <td>{p.years}</td>
                <td>{p.start.slice(0, 16).replace('T', ' ')}</td>
                <td>{p.end.slice(0, 16).replace('T', ' ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="notice">
        当前采用“剩余月宿角度比例 ×
        本段年数”的起运余额。古典文献也使用月亮在月宿中的实际时间比例，两种方法并不完全相同。日期是规则计算的时间表，不对应必然发生的人生事件。
      </p>
    </div>
  );
}
