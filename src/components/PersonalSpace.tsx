import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowUpRight, Eye, EyeOff, Plus, UserRound } from 'lucide-react';
import {
  PROFILE_KEY,
  compareHours,
  emptyProfile,
  putProfile,
  removeProfile,
  writeProfiles,
  type Profile,
  type ProfileStore,
} from '../lib/profiles';
import { downloadJson } from '../lib/storage';
import { loadProfiles, masked, setMasked } from './ProfilePicker';
import ProfileEditor from './ProfileEditor';
import { InstallApp } from './InstallApp';
import './space.css';
const PersonalCalendar = lazy(() => import('./PersonalCalendar'));
const LifeTimeline = lazy(() => import('./LifeTimeline'));
const RelationshipReport = lazy(() => import('./RelationshipReport'));
const ActionReview = lazy(() => import('./ActionReview'));
const MonthReview = lazy(() => import('./MonthReview'));
const LearningRoom = lazy(() => import('./LearningRoom'));
const BackupVault = lazy(() => import('./BackupVault'));
const areas = [
  ['profiles', '我的档案'],
  ['calendar', '个人日历'],
  ['timeline', '人生时间线'],
  ['relationships', '关系分析'],
  ['actions', '行动回顾'],
  ['review', '月度复盘'],
  ['learn', '学习室'],
  ['backup', '备份与恢复'],
];

function HourComparison({ profile }: { profile: Profile }) {
  const [from, setFrom] = useState('00:00'),
    [to, setTo] = useState('23:59');
  const [result, setResult] = useState<ReturnType<typeof compareHours>>(),
    [error, setError] = useState('');
  return (
    <section className="space-box">
      <h2>出生时刻未知</h2>
      <p>
        按当地钟表时间，比较区间端点和中间每个整点。只展示采样结果，无法据此推断真实出生时刻。交节或换日附近可能还有未采到的变化。
      </p>
      <form
        className="space-actions"
        onSubmit={(e) => {
          e.preventDefault();
          try {
            setResult(compareHours(profile, from, to));
            setError('');
          } catch (e) {
            setResult(undefined);
            setError((e as Error).message);
          }
        }}
      >
        <label>
          开始时间
          <input
            required
            type="time"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setResult(undefined);
            }}
          />
        </label>
        <label>
          结束时间
          <input
            required
            type="time"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setResult(undefined);
            }}
          />
        </label>
        <button type="submit" className="button secondary">
          比较候选时刻
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <p>
            {result.distinct
              .map(
                (v, i) =>
                  '年月日时'[i] + '柱' + (v.length === 1 ? '一致（' + v[0] + '）' : `有 ${v.length} 种`),
              )
              .join('，')}
            。
          </p>
          <table aria-label="候选时刻四柱">
            <thead>
              <tr>
                {['时刻', '年柱', '月柱', '日柱', '时柱'].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.samples.map((s) => (
                <tr key={s.time}>
                  <th scope="row">{s.time}</th>
                  {s.pillars.map((v, i) => (
                    <td className={result.distinct[i].length > 1 ? 'varies' : ''} key={i}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
export default function PersonalSpace({ section, date }: { section: string; date: string }) {
  const area = areas.some(([id]) => id === section) ? section : 'profiles';
  const [source, setSource] = useState(loadProfiles),
    [editor, setEditor] = useState<Profile>(),
    [pending, setPending] = useState(''),
    [hidden, hide] = useState(masked),
    [notice, setNotice] = useState(''),
    [error, setError] = useState('');
  const { profiles, activeId } = source.store;
  const profile = profiles.find((p) => p.id === activeId);
  const name = (p: Profile) => (hidden ? `档案 ${profiles.indexOf(p) + 1}` : p.name);
  const reload = () => {
    setSource(loadProfiles());
    setError('');
    setNotice('');
    setPending('');
    setEditor(undefined);
  };
  useEffect(() => {
    function changed(e: Event) {
      if (e instanceof StorageEvent && e.key !== null && e.key !== PROFILE_KEY) return;
      if (editor) {
        setError('档案在其他页面有变化。当前编辑内容已保留，请先复制改动，再取消编辑重新读取。');
        return;
      }
      reload();
    }
    window.addEventListener('storage', changed);
    window.addEventListener('arcanaverse:restored', changed);
    return () => {
      window.removeEventListener('storage', changed);
      window.removeEventListener('arcanaverse:restored', changed);
    };
  }, [editor]);
  function save(next: ProfileStore, msg: string) {
    const raw = writeProfiles(next, source.raw);
    setSource({ raw, store: next, error: '' });
    setNotice(msg);
    setError('');
    setPending('');
    setEditor(undefined);
  }
  function attempt(next: ProfileStore, msg: string) {
    try {
      save(next, msg);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function select(id: string) {
    attempt({ ...source.store, activeId: id }, '已设为默认档案。');
  }
  const needsProfiles = ['calendar', 'timeline', 'profiles', 'relationships'].includes(area);
  return (
    <div className="space-panel page-in" data-area={area}>
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR PRIVATE COLLECTION</span>
          <h1>
            个人空间<span className="heading-en">My space</span>
          </h1>
          <p>档案和笔记保存在此浏览器。换设备或清理数据前，请先导出加密备份。</p>
        </div>
        {!editor && needsProfiles && profiles.length > 0 && (
          <button
            className="button secondary compact"
            type="button"
            onClick={() => {
              hide(!hidden);
              setMasked(!hidden);
              setPending('');
            }}
          >
            {hidden ? <Eye size={16} /> : <EyeOff size={16} />}
            {hidden ? '显示档案资料' : '隐藏档案资料'}
          </button>
        )}
      </div>
      <nav className="space-tabs" aria-label="个人空间">
        {areas.map(([id, label]) => (
          <a key={id} href={`#/space/${id}`} aria-current={area === id ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      {needsProfiles && hidden && (
        <p className="space-quiet">
          本标签页已隐藏列表中的姓名和出生资料。打开详细排盘、编辑或分享前请留意屏幕隐私。
        </p>
      )}
      {notice && (
        <p role="status" className="space-quiet">
          {notice}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <Suspense fallback={<p role="status">正在整理这一页…</p>}>
        {area === 'backup' ? (
          <>
            <BackupVault />
            <InstallApp />
          </>
        ) : area === 'actions' ? (
          <ActionReview />
        ) : area === 'review' ? (
          <MonthReview />
        ) : area === 'learn' ? (
          <LearningRoom />
        ) : source.error ? (
          <section className="space-box">
            <p role="alert">{source.error} 已暂停写入，原始数据保持不变。</p>
            <div className="space-actions">
              {source.raw !== null && (
                <button
                  className="button secondary"
                  onClick={() =>
                    downloadJson('ArcanaVerse-profiles-raw.json', { key: PROFILE_KEY, raw: source.raw })
                  }
                >
                  导出档案原文
                </button>
              )}
              <button className="text-link" onClick={reload}>
                重新读取
              </button>
            </div>
          </section>
        ) : area === 'profiles' ? (
          editor ? (
            <ProfileEditor
              initial={editor}
              onSave={(p) => save(putProfile(source.store, p), '档案已保存并设为默认。')}
              onCancel={reload}
            />
          ) : (
            <>
              <section className="space-box">
                <div className="space-head">
                  <div>
                    <span className="eyebrow">LOCAL PROFILES · {profiles.length} / 30</span>
                    <h2>我的档案</h2>
                  </div>
                  <button
                    disabled={profiles.length >= 30}
                    className="button primary"
                    onClick={() => {
                      setEditor(emptyProfile());
                      setNotice('');
                      setPending('');
                    }}
                  >
                    <Plus size={16} />
                    新建档案
                  </button>
                </div>
                {!profiles.length && (
                  <p>先建一份档案，就能在日历、时间线和工具工坊中重复使用。只记得生日也可以保存。</p>
                )}
                {profiles.map((p) => (
                  <article className="space-profile" key={p.id}>
                    <div>
                      <h3>
                        <UserRound size={17} />
                        {name(p)}
                        {p.id === activeId && <small>默认</small>}
                      </h3>
                      {!hidden && (
                        <p>
                          {p.tag} · {p.date} {p.time || '时刻未知'} · {p.city || '未填出生地'} · {p.timeZone}
                        </p>
                      )}
                    </div>
                    <div className="space-actions">
                      {p.id !== activeId && (
                        <button className="text-link" onClick={() => select(p.id)}>
                          设为默认
                        </button>
                      )}
                      {!hidden && (
                        <>
                          <button
                            className="text-link"
                            onClick={() => {
                              setEditor(p);
                              setNotice('');
                              setPending('');
                            }}
                          >
                            编辑档案
                          </button>
                          <button className="text-link" onClick={() => setPending(p.id)}>
                            删除档案
                          </button>
                        </>
                      )}
                    </div>
                    {pending === p.id && (
                      <div className="space-confirm">
                        <p>将删除这份档案和 {p.events.length} 条人生事件。已保存的测算快照不会删除。</p>
                        <div className="space-actions">
                          <button
                            className="button secondary compact"
                            onClick={() =>
                              attempt(removeProfile(source.store, p.id), '已删除档案，历史测算保持原样。')
                            }
                          >
                            确认删除档案
                          </button>
                          <button className="text-link" onClick={() => setPending('')}>
                            取消
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                ))}
                <p className="space-quiet">
                  本机档案为明文，隐藏仅影响展示。
                  <a className="text-link" href="#/space/backup">
                    备份时设置密码 <ArrowUpRight size={13} />
                  </a>
                </p>
              </section>
              {profile && !profile.time && !hidden && <HourComparison key={source.raw} profile={profile} />}
              {profile?.time && (
                <div className="space-actions">
                  <a className="button secondary" href="#/space/calendar">
                    打开个人日历
                  </a>
                  <a className="text-link" href="#/space/timeline">
                    查看人生时间线 <ArrowUpRight size={15} />
                  </a>
                </div>
              )}
              <InstallApp />
            </>
          )
        ) : area === 'relationships' ? (
          <RelationshipReport
            profiles={hidden ? profiles.map((p) => ({ ...p, name: name(p), tag: '已隐藏' })) : profiles}
            activeId={activeId}
          />
        ) : (
          <>
            {profile && (
              <label className="space-switch">
                当前档案
                <select value={activeId} onChange={(e) => select(e.target.value)}>
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {name(p)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!profile || !profile.time || (area === 'timeline' && !profile.gender) ? (
              <section className="space-box">
                <h2>{area === 'calendar' ? '个人日历' : '人生时间线'}</h2>
                <p>
                  {!profile
                    ? '请先创建一份出生档案。'
                    : !profile.time
                      ? '需要确定的出生时刻。你可以先在档案中比较候选时刻。'
                      : '大运顺逆需要排盘性别，请先补充后再查看。'}
                </p>
                <a href="#/space/profiles" className="button secondary">
                  前往我的档案
                </a>
              </section>
            ) : area === 'calendar' ? (
              <PersonalCalendar
                key={activeId}
                profile={hidden ? { ...profile, name: name(profile) } : profile}
                initialDate={date || undefined}
              />
            ) : (
              <LifeTimeline
                key={activeId}
                profile={hidden ? { ...profile, name: name(profile) } : profile}
                events={profile.events}
                onEvents={(events) => {
                  save(
                    {
                      ...source.store,
                      profiles: profiles.map((p) => (p.id === activeId ? { ...p, events } : p)),
                    },
                    '人生事件已更新。',
                  );
                }}
              />
            )}
          </>
        )}
      </Suspense>
    </div>
  );
}
