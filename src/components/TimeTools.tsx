import ProfilePicker, { profileSettings } from './ProfilePicker';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, BookmarkPlus, Check, Clock3 } from 'lucide-react';
import { calculateTime, precessJ2000, TIME_SOURCES } from '../engine/time';
import type { TimeResult, TimeSettings } from '../engine/time';
import './chinese.css';
import ResultReading, { withResultReading } from './ResultReading';

export const DEFAULT_TIME_SETTINGS: TimeSettings = {
  enabled: false,
  timeZone: 'Asia/Shanghai',
  longitude: 120,
  disambiguation: 'reject',
  clockBasis: 'utc8',
};
type TimeSnapshot = TimeResult & {
  precession: ReturnType<typeof precessJ2000> & { input: { raHours: number; decDegrees: number } };
  provenance: {
    schemaVersion: number;
    ruleVersion: string;
    engines: Record<string, string>;
    sourceUrls: string[];
  };
};
export function TimeSettingsFields({
  value,
  onChange,
  allowSolar = true,
}: {
  value: TimeSettings;
  onChange: (value: TimeSettings) => void;
  allowSolar?: boolean;
}) {
  const change = (patch: Partial<TimeSettings>) => onChange({ ...value, ...patch });
  return (
    <div className="form-grid cn-time-fields">
      <label className="field">
        <span>IANA 地点时区</span>
        <input
          list="cn-timezones"
          value={value.timeZone}
          onChange={(e) => change({ timeZone: e.target.value })}
          required
        />
        <datalist id="cn-timezones">
          <option value="Asia/Shanghai" />
          <option value="Asia/Hong_Kong" />
          <option value="Asia/Taipei" />
          <option value="Asia/Tokyo" />
          <option value="America/New_York" />
          <option value="America/Los_Angeles" />
          <option value="Europe/London" />
          <option value="Australia/Sydney" />
          <option value="UTC" />
        </datalist>
      </label>
      <label className="field">
        <span>出生地经度 · 东正西负</span>
        <input
          type="number"
          required
          min={-180}
          max={180}
          step="any"
          value={Number.isNaN(value.longitude) ? '' : value.longitude}
          onChange={(e) => change({ longitude: e.target.value === '' ? NaN : Number(e.target.value) })}
        />
      </label>
      <label className="field">
        <span>夏令时回拨的重复钟点</span>
        <select
          value={value.disambiguation}
          onChange={(e) => change({ disambiguation: e.target.value as TimeSettings['disambiguation'] })}
        >
          <option value="reject">遇到重复时刻时提示选择</option>
          <option value="earlier">较早一次（第一次）</option>
          <option value="later">较晚一次（第二次）</option>
        </select>
      </label>
      {allowSolar && (
        <label className="field">
          <span>排盘钟点采用</span>
          <select
            value={value.clockBasis}
            onChange={(e) => change({ clockBasis: e.target.value as TimeSettings['clockBasis'] })}
          >
            <option value="utc8">东八区标准时</option>
            <option value="meanSolar">出生地平太阳时</option>
            <option value="apparentSolar">出生地真太阳时（视太阳时）</option>
          </select>
        </label>
      )}
    </div>
  );
}

export default function TimeTools({
  onSave,
}: {
  tool: string;
  onSave: (title: string, data: unknown) => boolean;
}) {
  const [date, setDate] = useState('2000-01-01'),
    [time, setTime] = useState('20:00');
  const [settings, setSettings] = useState<TimeSettings>({ ...DEFAULT_TIME_SETTINGS, enabled: true });
  const [ra, setRa] = useState('0'),
    [dec, setDec] = useState('0');
  const [result, setResult] = useState<TimeSnapshot | null>(null);
  const [error, setError] = useState(''),
    [saved, setSaved] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSaved(false);
    try {
      const value = calculateTime({
        date,
        time,
        timeZone: settings.timeZone,
        longitude: settings.longitude,
        disambiguation: settings.disambiguation,
      });
      const coordinates = { raHours: Number(ra), decDegrees: Number(dec) };
      setResult({
        ...value,
        precession: {
          ...precessJ2000(coordinates.raHours, coordinates.decDegrees, value.utcIso),
          input: coordinates,
        },
        provenance: {
          schemaVersion: 1,
          ruleVersion: 'arcanaverse-time-2026-12-03',
          engines: {
            'astronomy-engine': '2.1.19',
            timeZone: '运行环境 Intl/ICU 的 IANA 数据；浏览器未提供数据库版本',
          },
          sourceUrls: TIME_SOURCES.map((source) => source.url),
        },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : '请检查输入。');
      setResult(null);
    }
  };
  const sign = (n: number, decimals = 2) => `${n >= 0 ? '+' : ''}${n.toFixed(decimals)}`;
  return (
    <div className="tool-panel chinese-tools">
      <div className="cn-intro">
        <span className="eyebrow">TIME & CELESTIAL COORDINATES</span>
        <h2>同一时刻，不同的刻度。</h2>
        <p className="muted">连接当地钟点、UTC、太阳时与天球坐标，让历法与排盘有可复核的时间起点。</p>
      </div>
      <ProfilePicker
        needsLocation
        onPick={(p) => {
          setDate(p.date);
          setTime(p.time);
          setSettings(profileSettings(p));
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
          <label className="field">
            <span>当地公历日期</span>
            <input
              type="date"
              required
              min="1901-01-01"
              max="2099-12-31"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label className="field">
            <span>当地民用钟点</span>
            <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        </div>
        <TimeSettingsFields value={settings} onChange={setSettings} allowSolar={false} />
        <details className="cn-rule-details">
          <summary>岁差演示 · J2000 坐标</summary>
          <p className="muted">
            把一个固定方向从 J2000 平赤道转到所选日期的真赤道；包括岁差与章动，不包括恒星自行。
          </p>
          <div className="form-grid">
            <label className="field">
              <span>J2000 赤经 · 小时</span>
              <input
                type="number"
                min="0"
                max="23.999999"
                step="any"
                required
                value={ra}
                onChange={(e) => setRa(e.target.value)}
              />
            </label>
            <label className="field">
              <span>J2000 赤纬 · 度</span>
              <input
                type="number"
                min="-90"
                max="90"
                step="any"
                required
                value={dec}
                onChange={(e) => setDec(e.target.value)}
              />
            </label>
          </div>
        </details>
        <p className="cn-time-note">
          <Clock3 size={15} />
          历史夏令时自动纳入时区换算；不存在的当地钟点会被拒绝，重复钟点需要明确选定一次。
        </p>
        <button className="button primary" type="submit">
          换算与校正
          <ArrowRight size={16} />
        </button>
        {error && (
          <p role="alert" className="notice cn-error">
            {error}
          </p>
        )}
      </form>
      {result ? (
        <div className="cn-results" aria-live="polite">
          <ResultReading toolId="time" data={result} />
          <div className="cn-result-title">
            <div>
              <span className="eyebrow">ONE INSTANT, MANY CLOCKS</span>
              <h3>
                {date} · {time}
              </h3>
              <span className="muted">
                {result.timeZone} · UTC{sign(result.offsetMinutes / 60)}
              </span>
            </div>
            <button
              className="button secondary"
              onClick={() => {
                if (onSave(`时间换算 · ${date} ${time}`, withResultReading('time', result))) setSaved(true);
              }}
            >
              {saved ? <Check size={16} /> : <BookmarkPlus size={16} />}
              {saved ? '已存入记录' : '保存换算'}
            </button>
          </div>
          <div className="result-grid cn-two-stats">
            {[
              ['世界协调时 UTC', result.utcIso.slice(0, 19).replace('T', ' ')],
              ['东八区标准时', result.utc8DateTime],
              ['地方平太阳时', result.meanSolarDateTime],
              ['地方真太阳时', result.apparentSolarDateTime],
            ].map(([label, value]) => (
              <div className="stat-box cn-term" key={label}>
                <span className="eyebrow">{label}</span>
                <strong className="cn-clock-value">{value.slice(11)}</strong>
                <span>{value.slice(0, 10)}</span>
              </div>
            ))}
          </div>
          <section className="result-panel cn-section">
            <div className="result-heading">
              <h4>太阳时校正过程</h4>
              <span className="tag">东经为正</span>
            </div>
            <div className="cn-time-equation">
              <span>
                <b>{sign(result.longitudeCorrectionMinutes)}</b>
                <small>经度与时区偏移 · 分钟</small>
              </span>
              <em>+</em>
              <span>
                <b>{sign(result.equationOfTimeMinutes)}</b>
                <small>均时差 · 分钟</small>
              </span>
              <em>=</em>
              <span>
                <b>{sign(result.totalSolarCorrectionMinutes)}</b>
                <small>相对民用钟点的校正</small>
              </span>
            </div>
          </section>
          <div className="result-grid cn-two-stats">
            <div className="stat-box cn-term">
              <span className="eyebrow">儒略日 · UTC</span>
              <strong className="cn-science-value">{result.julianDayUtc.toFixed(6)}</strong>
              <span>J2000.0：2451545.0（UTC 正午对照）</span>
            </div>
            <div className="stat-box cn-term">
              <span className="eyebrow">太阳地心视黄经</span>
              <strong>{result.solarLongitude.toFixed(4)}°</strong>
              <span>日期真黄道 · 春分点零度</span>
            </div>
          </div>
          <section className="result-panel cn-section">
            <div className="result-heading">
              <h4>岁差与章动 · 坐标转换</h4>
              <span className="tag">J2000 → 日期真赤道</span>
            </div>
            <div className="cn-time-equation">
              <span>
                <b>{result.precession.raHours.toFixed(6)} h</b>
                <small>目标赤经</small>
              </span>
              <span>
                <b>{sign(result.precession.decDegrees, 6)}°</b>
                <small>目标赤纬</small>
              </span>
              <span>
                <b>{result.precession.angularShiftDegrees.toFixed(6)}°</b>
                <small>方向夹角变化</small>
              </span>
            </div>
            <p className="muted">{result.precession.convention}</p>
          </section>
          <details className="cn-method-notes">
            <summary>方法与精度边界</summary>
            <ul>
              {result.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </details>
        </div>
      ) : (
        <div className="cn-empty">
          <Clock3 size={34} strokeWidth={1} />
          <p>让钟表时间回到太阳的位置。</p>
          <span className="muted">示例：2000-01-01 20:00，东八区，东经 120°</span>
        </div>
      )}
      <div className="source-note cn-sources">
        <span>计算依据</span>
        <div>
          {TIME_SOURCES.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
              {s.label} ↗
            </a>
          ))}
        </div>
        <p>支持 1901–2099 年。采用 Astronomy Engine 2.1.19 与运行环境的 IANA 时区数据；不依赖联网查询。</p>
      </div>
    </div>
  );
}
