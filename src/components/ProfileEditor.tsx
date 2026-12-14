import { useState, type FormEvent } from 'react';
import { birthplaces } from '../data/birthplaces';
import { dateInDailyZone } from '../engine/daily';
import { calculateCalendar } from '../engine/chinese';
import { profileTime, type Profile } from '../lib/profiles';

export default function ProfileEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial: Profile;
  onSave: (profile: Profile) => void;
  onCancel: () => void;
}) {
  const [p, setP] = useState(initial);
  const [unknown, setUnknown] = useState(!p.time);
  const [lunar, setLunar] = useState(false);
  const [year, setYear] = useState(initial.date.slice(0, 4)),
    [month, setMonth] = useState('1'),
    [day, setDay] = useState('1'),
    [leap, setLeap] = useState(false);
  const [error, setError] = useState('');
  const [place, setPlace] = useState(() =>
    !p.city
      ? ''
      : (birthplaces.find((c) => c[1] === p.city && c[2] === p.longitude && c[3] === p.latitude)?.[1] ??
        'other'),
  );
  const [lng, setLng] = useState(p.city ? String(p.longitude) : ''),
    [lat, setLat] = useState(p.city ? String(p.latitude) : '');
  function patch(next: Partial<Profile>) {
    setP((old) => ({ ...old, ...next }));
    setError('');
  }
  function toDate() {
    return lunar
      ? calculateCalendar({
          calendarType: 'lunar',
          year: Number(year),
          month: Number(month),
          day: Number(day),
          isLeapMonth: leap,
          time: '12:00',
        }).solarDateTime.slice(0, 10)
      : p.date;
  }
  function build() {
    return {
      ...p,
      name: p.name.trim(),
      tag: p.tag.trim(),
      date: toDate(),
      time: unknown ? '' : p.time,
      city: p.city.trim(),
      timeZone: p.timeZone.trim(),
      longitude: place ? Number(lng) : 120,
      latitude: place ? Number(lat) : 0,
    };
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      if (place && (!p.city.trim() || !lng.trim() || !lat.trim())) throw new Error('请填写出生城市与坐标。');
      onSave(build());
    } catch (e) {
      setError(e instanceof Error ? e.message : '无法写入，请检查浏览器存储。');
    }
  }
  let preview = '';
  try {
    const next = build();
    if (lunar) preview = `对应公历 ${next.date}。`;
    if (next.time && next.date) {
      const ctx = profileTime(next);
      preview += `东八区 ${ctx.result.utc8DateTime}，排柱钟点 ${ctx.pillarInput.date} ${ctx.pillarInput.time}。`;
    }
  } catch {
    /* Show input errors on save, not for every partially typed digit. */
  }
  return (
    <form className="space-box space-editor" autoComplete="off" onSubmit={submit}>
      <h2>{initial.name ? '编辑档案' : '新建档案'}</h2>
      <p>可以用昵称。请征得对方同意后再录入他人资料。</p>
      <div className="space-grid">
        <label>
          档案名称
          <input
            autoFocus
            required
            maxLength={36}
            value={p.name}
            onChange={(e) => patch({ name: e.target.value })}
            placeholder="例如：小安"
          />
        </label>
        <label>
          关系标签
          <input
            required
            maxLength={16}
            value={p.tag}
            onChange={(e) => patch({ tag: e.target.value })}
            placeholder="自己、家人、朋友…"
          />
        </label>
        <label>
          日期类型
          <select value={lunar ? 'lunar' : 'solar'} onChange={(e) => setLunar(e.target.value === 'lunar')}>
            <option value="solar">公历</option>
            <option value="lunar">农历转公历</option>
          </select>
        </label>
        {!lunar ? (
          <label>
            公历出生日期
            <input
              type="date"
              required
              min="1901-01-01"
              max={dateInDailyZone()}
              value={p.date}
              onChange={(e) => patch({ date: e.target.value })}
            />
          </label>
        ) : (
          <>
            <label>
              农历年
              <input
                type="number"
                required
                min={1900}
                max={2099}
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </label>
            <label>
              农历月
              <input
                type="number"
                required
                min={1}
                max={12}
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </label>
            <label>
              农历日
              <input
                type="number"
                required
                min={1}
                max={30}
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />
            </label>
            <label className="space-check">
              <input type="checkbox" checked={leap} onChange={(e) => setLeap(e.target.checked)} />
              闰月
            </label>
          </>
        )}
        <label className="space-check">
          <input type="checkbox" checked={unknown} onChange={(e) => setUnknown(e.target.checked)} />
          出生时刻未知
        </label>
        {!unknown && (
          <label>
            当地出生时间
            <input type="time" value={p.time} required onChange={(e) => patch({ time: e.target.value })} />
          </label>
        )}
        <label>
          排盘性别
          <select
            value={p.gender ?? ''}
            onChange={(e) => patch({ gender: (e.target.value as Profile['gender']) || undefined })}
          >
            <option value="">暂不提供</option>
            <option value="female">女</option>
            <option value="male">男</option>
          </select>
        </label>
      </div>
      <h3>出生地与时间口径</h3>
      <div className="space-grid">
        <label>
          出生城市
          <select
            value={place}
            onChange={(e) => {
              const value = e.target.value;
              setPlace(value);
              const city = birthplaces.find((c) => c[1] === value);
              if (city) {
                patch({ city: city[1], timeZone: city[4], disambiguation: 'reject' });
                setLng(String(city[2]));
                setLat(String(city[3]));
              } else {
                patch({ city: '', ...(!value ? { clockBasis: 'utc8' as const } : {}) });
                setLng('');
                setLat('');
              }
            }}
          >
            <option value="">暂不填写地点</option>
            <option value="other">手动填写 / 海外城市</option>
            {birthplaces.map(([area, name]) => (
              <option key={name} value={name}>
                {area === name ? name : `${area} · ${name}`}
              </option>
            ))}
          </select>
        </label>
        {place === 'other' && (
          <label>
            地点名称
            <input required maxLength={80} value={p.city} onChange={(e) => patch({ city: e.target.value })} />
          </label>
        )}
        <label>
          时区（IANA）
          <input
            required
            maxLength={80}
            value={p.timeZone}
            onChange={(e) => patch({ timeZone: e.target.value })}
            placeholder="例如 America/New_York"
          />
        </label>
        {place && (
          <>
            <label>
              经度 · 东正西负
              <input
                required
                type="number"
                step="any"
                min={-180}
                max={180}
                value={lng}
                onChange={(e) => setLng(e.target.value)}
              />
            </label>
            <label>
              纬度 · 北正南负
              <input
                type="number"
                required
                step="any"
                min={-90}
                max={90}
                value={lat}
                onChange={(e) => setLat(e.target.value)}
              />
            </label>
          </>
        )}
        <label>
          排盘钟点
          <select
            value={p.clockBasis}
            onChange={(e) => patch({ clockBasis: e.target.value as Profile['clockBasis'] })}
          >
            <option value="utc8">东八区标准时</option>
            <option disabled={!place} value="meanSolar">
              地方平太阳时
            </option>
            <option disabled={!place} value="apparentSolar">
              真太阳时（地方视太阳时）
            </option>
          </select>
        </label>
        <label>
          夏令时重复钟点
          <select
            value={p.disambiguation}
            onChange={(e) => patch({ disambiguation: e.target.value as Profile['disambiguation'] })}
          >
            <option value="reject">有歧义时提醒我</option>
            <option value="earlier">较早一次</option>
            <option value="later">较晚一次</option>
          </select>
        </label>
        <label>
          换日规则
          <select value={p.daySect} onChange={(e) => patch({ daySect: Number(e.target.value) as 1 | 2 })}>
            <option value="2">00:00 换日</option>
            <option value="1">23:00 换日</option>
          </select>
        </label>
        <label>
          起运折算
          <select value={p.luckSect} onChange={(e) => patch({ luckSect: Number(e.target.value) as 1 | 2 })}>
            <option value="2">按分钟折算</option>
            <option value="1">按时辰折算</option>
          </select>
        </label>
      </div>
      <p>
        农历按中国历法换算，保存对应公历日期。城市坐标是参考点，可自行校正。未填地点时仅使用时区，不计算太阳时或宫位。
      </p>
      {preview && <p className="space-preview">{preview}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="space-actions">
        <button className="button primary" type="submit">
          保存档案
        </button>
        <button className="button secondary" type="button" onClick={onCancel}>
          取消编辑
        </button>
      </div>
    </form>
  );
}
