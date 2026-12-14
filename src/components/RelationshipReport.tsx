import { useState } from 'react';
import { ArrowRight, Users } from 'lucide-react';
import { sources } from '../data/knowledge';
import type { Profile } from '../lib/profiles';
import {
  calculateRelationship,
  RELATIONSHIPS,
  RELATIONSHIP_ORB,
  type RelationshipKind,
  type RelationshipResult,
} from '../engine/relationship';
import type { Aspect } from '../engine/western';
import { deliver } from '../lib/question';
import './relationship-report.css';

function AspectList({ values, paired = false }: { values: Aspect[]; paired?: boolean }) {
  return values.length ? (
    <ol className="pair-list">
      {values.map((v, i) => (
        <li key={i}>
          <span>
            {paired ? '甲·' : ''}
            {v.from} × {paired ? '乙·' : ''}
            {v.to}
          </span>
          <span>
            {v.name} · 偏差 {v.orb.toFixed(2)}°
          </span>
        </li>
      ))}
    </ol>
  ) : (
    <p>在所选容许度内未找到主要相位。</p>
  );
}
function Person({ name, value }: { name: string; value: RelationshipResult['a'] }) {
  const { path, bazi, ziwei, ziweiNote, clock } = value;
  return (
    <article className="pair-person">
      <h3>{name}</h3>
      <p>
        生命路径数{' '}
        <strong>
          {path.value} · {path.title}
        </strong>
      </p>
      <p>{path.prompt}</p>
      {bazi && (
        <>
          <p>四柱　{bazi.pillars.join(' · ')}</p>
          <p>
            日柱　{bazi.day}（{bazi.stemElement}、{bazi.branchElement}）
          </p>
        </>
      )}
      {ziwei ? (
        [ziwei.soul, ziwei.focus].map((p) => (
          <p key={p.name}>
            紫微 · {p.name}
            {p.name.endsWith('宫') ? '' : '宫'}（{p.stem}
            {p.branch}）　{p.stars.join('、') || '本宫无主星'}
          </p>
        ))
      ) : (
        <p>{ziweiNote}</p>
      )}
      <details>
        <summary>计算过程与时刻</summary>
        <p>{path.steps.join(' → ')}</p>
        {clock && (
          <>
            <p>实际时刻　{clock.utcIso}</p>
            <p>
              东八区交节　{clock.calendarInput.date} {clock.calendarInput.time}
            </p>
            <p>
              排盘钟点　{clock.pillarInput.date} {clock.pillarInput.time}
            </p>
          </>
        )}
      </details>
    </article>
  );
}
function PairResult({
  result,
  first,
  second,
}: {
  result: RelationshipResult;
  first: Profile;
  second: Profile;
}) {
  const { guide, bazi, western } = result;
  return (
    <div className="pair-results" aria-live="polite">
      <section className="space-box pair-intro">
        <span className="eyebrow">{guide.label} · 沟通练习</span>
        <h2>{guide.topic}</h2>
        <blockquote>“{guide.question}”</blockquote>
        <p>{guide.action}</p>
        <button
          type="button"
          className="text-link"
          onClick={() =>
            deliver('workshop/tarot', {
              question: guide.question,
              focus: 'relationships',
              spread: 'relationship',
            })
          }
        >
          带着这句话打开关系塔罗 <ArrowRight size={15} />
        </button>
      </section>
      <section className="space-box">
        <h2>两份档案并读</h2>
        <div className="pair-columns">
          <Person name={`甲 · ${first.name}`} value={result.a} />
          <Person name={`乙 · ${second.name}`} value={result.b} />
        </div>
        <p>
          数秘按当地公历生日各位相加，保留
          11、22、33。紫微对照命宫和所选关系对应的宫位，同一宫位可有不同读法。
        </p>
        {bazi ? (
          <>
            <h3>日柱对照</h3>
            <p>
              以甲为主看乙　{bazi.fromA.god} · {bazi.fromA.relation}
              <br />
              以乙为主看甲　{bazi.fromB.god} · {bazi.fromB.relation}
            </p>
            <p>
              日干　{bazi.stems || '未见合冲或同干'}　日支　{bazi.branches.join('、') || '未见所列关系'}
            </p>
            <p>十神随观察方向变化。合冲描述干支关系，无法据此判断相处结果。</p>
          </>
        ) : (
          <p>出生时间不完整，暂不计算双方日柱关系、比较盘和组合盘。可先看生日归数与沟通练习。</p>
        )}
      </section>
      {western && (
        <section className="space-box">
          <h2>比较盘与组合盘</h2>
          <p>
            以两人的真实 UTC 时刻计算地心热带黄道位置。主要相位取 0°、60°、90°、120°、180°，容许度{' '}
            {RELATIONSHIP_ORB}°。
          </p>
          <details open>
            <summary>比较盘 · 双方相位（{western.synastry.length}）</summary>
            <AspectList values={western.synastry} paired />
          </details>
          {western.overlays ? (
            <details>
              <summary>整宫制 · 双向落宫</summary>
              {[western.overlays.aInB, western.overlays.bInA].map((items, i) => (
                <div key={i}>
                  <h3>{i ? '乙落入甲盘' : '甲落入乙盘'}</h3>
                  <p>{items.map((item) => `${item.planet}第${item.house}宫`).join('、')}</p>
                </div>
              ))}
            </details>
          ) : (
            <p>{western.houseNote}</p>
          )}
          {western.composite ? (
            <details>
              <summary>组合盘 · 同名天体黄经短弧中点</summary>
              <ol className="pair-list">
                {western.composite.positions.map((p) => (
                  <li key={p.name}>
                    <span>{p.name}</span>
                    <span>
                      {p.sign} {p.degree.toFixed(2)}°
                    </span>
                  </li>
                ))}
              </ol>
              <h3>组合盘内主要相位</h3>
              <AspectList values={western.composite.aspects} />
            </details>
          ) : (
            <p>{western.compositeNote}</p>
          )}
        </section>
      )}
      <section className="space-box">
        <details>
          <summary>关系分析依据与范围</summary>
          <p>
            话题和沟通练习由本站按关系类型整理。解读不推断他人意愿，不给关系打分。双方按各自档案换日，紫微沿用各自排盘钟点。太阳时不改变天体位置。
          </p>
          {sources
            .filter((s) =>
              [
                'iana',
                'lunar-engine',
                'sanming',
                'iztro-engine',
                'astronomy-engine',
                'chart-types',
                'numbers',
              ].includes(s.id),
            )
            .map((s) => (
              <p key={s.id}>
                <a href={s.url} className="text-link" target="_blank" rel="noreferrer">
                  {s.title}
                </a>{' '}
                · {s.note}
              </p>
            ))}
        </details>
      </section>
    </div>
  );
}
export default function RelationshipReport({
  profiles,
  activeId,
}: {
  profiles: Profile[];
  activeId: string;
}) {
  const [a, setA] = useState(activeId),
    [b, setB] = useState(profiles.find((p) => p.id !== activeId)?.id ?? '');
  const [kind, setKind] = useState<RelationshipKind>('partners'),
    [error, setError] = useState('');
  const [report, setReport] = useState<{ result: RelationshipResult; source: string }>();
  const first = profiles.find((p) => p.id === a),
    second = profiles.find((p) => p.id === b);
  const source = JSON.stringify([first, second, kind]);
  return (
    <section aria-label="关系分析" className="pair-report">
      <div className="space-box">
        <div className="space-head">
          <h2>关系分析</h2>
          <Users size={24} color="var(--gold)" />
        </div>
        {profiles.length < 2 ? (
          <>
            <p>需要两份不同的档案。请先获得对方同意，出生时刻未知也可以保存。</p>
            <a href="#/space/profiles" className="button secondary">
              前往我的档案
            </a>
          </>
        ) : (
          <form
            onChange={() => {
              setReport(undefined);
              setError('');
            }}
            onSubmit={(e) => {
              e.preventDefault();
              try {
                if (!first || !second) throw new Error('请重新选择两份档案。');
                setReport({ result: calculateRelationship(first, second, kind), source });
                setError('');
              } catch (err) {
                setReport(undefined);
                setError((err as Error).message);
              }
            }}
          >
            <div className="space-grid">
              {[a, b].map((id, i) => (
                <label key={i}>
                  {i ? '乙方档案' : '甲方档案'}
                  <select
                    required
                    value={profiles.some((p) => p.id === id) ? id : ''}
                    onChange={(e) => (i ? setB : setA)(e.target.value)}
                  >
                    <option value="">选择一份档案</option>
                    {profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {p.tag}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                关系类型
                <select value={kind} onChange={(e) => setKind(e.target.value as RelationshipKind)}>
                  {Object.entries(RELATIONSHIPS).map(([id, r]) => (
                    <option key={id} value={id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p>先核对双方资料。关系类型决定沟通话题与选看的紫微宫位。所有计算在此浏览器中进行。</p>
            <button className="button primary" type="submit">
              生成关系分析 <ArrowRight size={16} />
            </button>
            {error && <p role="alert">{error}</p>}
          </form>
        )}
      </div>
      {report && first && second && source === report.source && (
        <PairResult result={report.result} first={first} second={second} />
      )}
    </section>
  );
}
