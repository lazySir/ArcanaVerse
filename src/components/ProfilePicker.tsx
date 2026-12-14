import { useEffect, useState } from 'react';
import { parseProfiles, PROFILE_KEY, profileTime, type Profile, type ProfileStore } from '../lib/profiles';
import type { TimeSettings } from '../engine/time';
import './profile-picker.css';
const HIDE_KEY = 'arcanaverse.mask-profile';
export function masked() {
  try {
    return sessionStorage.getItem(HIDE_KEY) === 'yes';
  } catch {
    return false;
  }
}
export function setMasked(value: boolean) {
  try {
    sessionStorage.setItem(HIDE_KEY, value ? 'yes' : 'no');
  } catch {
    /* Keep this preference in React state when storage is unavailable. */
  }
}
export function loadProfiles(): { store: ProfileStore; raw: string | null; error: string } {
  let raw = null;
  try {
    raw = localStorage.getItem(PROFILE_KEY);
    return { store: parseProfiles(raw), raw, error: '' };
  } catch (e) {
    return { store: parseProfiles(null), raw, error: e instanceof Error ? e.message : '无法访问本机档案。' };
  }
}
export function profileSettings(p: Profile): TimeSettings {
  const { timeZone, longitude, clockBasis, disambiguation } = p;
  return { enabled: true, timeZone, longitude, clockBasis, disambiguation };
}
export default function ProfilePicker({
  onPick,
  label = '带入档案',
  needsTime = true,
  needsLocation = false,
  needsGender = false,
}: {
  onPick: (p: Profile) => void;
  label?: string;
  needsTime?: boolean;
  needsLocation?: boolean;
  needsGender?: boolean;
}) {
  const [data, setData] = useState(loadProfiles);
  const [error, setError] = useState('');
  useEffect(() => {
    const reload = () => setData(loadProfiles());
    window.addEventListener('storage', reload);
    window.addEventListener('arcanaverse:restored', reload);
    return () => {
      window.removeEventListener('storage', reload);
      window.removeEventListener('arcanaverse:restored', reload);
    };
  }, []);
  const hidden = masked();
  const { profiles, activeId } = data.store;
  return (
    <div className="profile-picker">
      {profiles.length > 0 && (
        <label>
          <span>{label}</span>
          <select
            value=""
            onChange={(e) => {
              const p = profiles.find((x) => x.id === e.target.value);
              if (!p) return;
              try {
                if (needsTime) profileTime(p);
                if (needsLocation && !p.city) throw new Error('请先在档案中设置出生城市与坐标。');
                if (needsGender && !p.gender) throw new Error('此工具需要排盘性别，请先在档案中设置。');
                onPick(p);
                setError('');
              } catch (e) {
                setError(e instanceof Error ? e.message : '请检查这份档案。');
              }
            }}
          >
            <option value="">选择后填入本次表单</option>
            {profiles.map((p, i) => (
              <option key={p.id} value={p.id}>
                {hidden ? `档案 ${i + 1}` : p.name}
                {activeId === p.id ? ' · 默认' : ''}
              </option>
            ))}
          </select>
        </label>
      )}
      <a href="#/space/profiles" className="text-link">
        {data.error ? '检查本机档案' : profiles.length ? '管理档案' : '建立可重复使用的档案'}
      </a>
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
