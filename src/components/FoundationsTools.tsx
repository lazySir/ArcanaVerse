import { useState } from 'react';
import { ArrowUpRight, BookmarkPlus } from 'lucide-react';
import {
  ANIMALS,
  BRANCHES,
  BRANCH_PHASES,
  ELEMENTS,
  TRIGRAMS,
  annualCorrespondence,
  branchRelations,
  cycleEntry,
  elementRelation,
  traditionalHour,
} from '../engine/foundations';
import type { Phase } from '../engine/foundations';
import './foundations.css';
import ResultReading, { withResultReading } from './ResultReading';
const sections = [
  ['elements', '阴阳五行'],
  ['bagua', '先后天八卦'],
  ['calendar', '干支与纳音'],
  ['branches', '生肖与时辰'],
  ['wuyun', '五运六气索引'],
] as const;
const colors = ['#a7ba86', '#d09b85', '#cfb57d', '#bbc2cb', '#9caec7'];
const foundationSources: Record<string, string[]> = {
  elements: ['https://zh.wikisource.org/wiki/尚書/洪範', 'https://ctext.org/book-of-changes'],
  bagua: ['https://zh.wikisource.org/wiki/周易本義_(四庫全書本)/圖目', 'https://ctext.org/book-of-changes'],
  calendar: [
    'https://www.hko.gov.hk/tc/gts/time/stemsandbranches.htm',
    'https://zh.wikisource.org/wiki/三命通會',
  ],
  branches: [
    'https://www.hko.gov.hk/tc/gts/time/stemsandbranches.htm',
    'https://zh.wikisource.org/wiki/三命通會',
  ],
  wuyun: ['https://zh.wikisource.org/wiki/黃帝內經/素問第十九卷'],
};
export default function FoundationsTools({
  onSave,
}: {
  tool: string;
  onSave: (title: string, data: unknown) => boolean;
}) {
  const [tab, setTab] = useState<string>('elements'),
    [element, setElement] = useState<Phase>('木'),
    [trigram, setTrigram] = useState('乾'),
    [arrangement, setArrangement] = useState<'earlier' | 'later'>('earlier'),
    [cycle, setCycle] = useState(0),
    [branchA, setBranchA] = useState('子'),
    [branchB, setBranchB] = useState('午'),
    [hour, setHour] = useState(12);
  const entry = cycleEntry(cycle),
    annual = annualCorrespondence(entry.stem, entry.branch),
    selected = TRIGRAMS.find((t) => t.name === trigram)!;
  const relation = branchRelations(branchA, branchB);
  const observation = {
    kind: 'foundations',
    topic: tab,
    element,
    trigram,
    arrangement,
    cycle: entry,
    annual,
    hour,
    branches: { a: branchA, b: branchB, relations: relation },
    method: 'ArcanaVerse foundations v1; classical correspondence tables, not predictive inference',
    provenance: {
      schemaVersion: 1,
      ruleVersion: 'arcanaverse-foundations-2026-12-03',
      engines: { ArcanaVerse: '1.0.0' },
      sourceUrls: foundationSources[tab],
      methodNotes: [
        '五行、先后天八卦、干支纳音及年度运气按本页传统对应表列示；不作个人预测。',
        '八卦图上南下北、左东右西；时辰按输入钟表小时划分，不附加时区或换日推断。',
      ],
    },
  };
  return (
    <section className="tool-panel foundations-tool">
      <div className="fd-intro">
        <span className="eyebrow">THE LANGUAGE OF PATTERNS</span>
        <h2>从基础出发，读懂体系的语言。</h2>
        <p>把抽象关系放在图上观察。选择一个节点，查看它在传统规则中的位置。</p>
      </div>
      <div className="fd-tabs" role="tablist" aria-label="基础知识主题">
        {sections.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'selected' : ''}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'elements' && (
        <div className="fd-content">
          <div className="fd-element-layout">
            <div className="fd-element-wheel">
              <svg viewBox="0 0 340 340" aria-hidden="true">
                <circle cx="170" cy="170" r="113" fill="none" stroke="#cfb57d25" />
                {ELEMENTS.map((_, i) => {
                  const a = ((i * 72 - 90) * Math.PI) / 180,
                    b = (((i + 2) * 72 - 90) * Math.PI) / 180;
                  return (
                    <line
                      key={i}
                      x1={170 + 113 * Math.cos(a)}
                      y1={170 + 113 * Math.sin(a)}
                      x2={170 + 113 * Math.cos(b)}
                      y2={170 + 113 * Math.sin(b)}
                      stroke="#cfb57d25"
                      strokeDasharray="3 5"
                    />
                  );
                })}
                <text x="170" y="165" textAnchor="middle" fill="#b6a47b" fontSize="15">
                  阴 阳
                </text>
                <text x="170" y="188" textAnchor="middle" fill="#8e9a80" fontSize="9" letterSpacing="3">
                  相生 · 相克
                </text>
              </svg>
              {ELEMENTS.map((phase, i) => {
                const a = ((i * 72 - 90) * Math.PI) / 180;
                return (
                  <button
                    key={phase}
                    style={{
                      left: `${50 + 33.24 * Math.cos(a)}%`,
                      top: `${50 + 33.24 * Math.sin(a)}%`,
                      color: colors[i],
                    }}
                    className={phase === element ? 'selected' : ''}
                    aria-pressed={phase === element}
                    onClick={() => setElement(phase)}
                  >
                    {phase}
                  </button>
                );
              })}
            </div>
            <div className="fd-element-readout">
              <span className="eyebrow">SELECTED PHASE</span>
              <h3>
                {element}
                <small>五行关系，以「{element}」为参照</small>
              </h3>
              <div className="fd-relations">
                {ELEMENTS.map((p, i) => (
                  <div key={p}>
                    <span style={{ color: colors[i] }}>{p}</span>
                    <strong>{elementRelation(element, p)}</strong>
                    <small>
                      {elementRelation(element, p) === '我生'
                        ? `${element}生${p}`
                        : elementRelation(element, p) === '我克'
                          ? `${element}克${p}`
                          : elementRelation(element, p) === '生我'
                            ? `${p}生${element}`
                            : elementRelation(element, p) === '克我'
                              ? `${p}克${element}`
                              : '同一行'}
                    </small>
                  </div>
                ))}
              </div>
              <p>
                相生环：木→火→土→金→水→木。相克环：木→土→水→火→金→木。阴阳指相对属性，并非固定的好坏等级。
              </p>
            </div>
          </div>
          <p className="notice">
            “行”可理解为传统分类与过程语言。图中不含能量测量，不据五行判断疾病、性格或个人价值。
          </p>
          <div className="source-note">
            文献依据：
            <a href="https://zh.wikisource.org/wiki/尚書/洪範" target="_blank" rel="noreferrer">
              《尚书·洪范》五行名称与性质
            </a>{' '}
            ·{' '}
            <a href="https://ctext.org/book-of-changes" target="_blank" rel="noreferrer">
              《周易·系辞》阴阳用语
            </a>
            。生克关系按后世通行五行图式列示。
          </div>
        </div>
      )}
      {tab === 'bagua' && (
        <div className="fd-content">
          <div className="fd-choice">
            <button
              className={arrangement === 'earlier' ? 'selected' : ''}
              onClick={() => setArrangement('earlier')}
            >
              先天 · 伏羲次序
            </button>
            <button
              className={arrangement === 'later' ? 'selected' : ''}
              onClick={() => setArrangement('later')}
            >
              后天 · 文王方位
            </button>
          </div>
          <div className="fd-bagua-layout">
            <div className="fd-bagua-grid">
              {['东南', '南', '西南', '东', '中', '西', '东北', '北', '西北'].map((direction) => {
                const t = TRIGRAMS.find((x) => x[arrangement] === direction);
                return t ? (
                  <button
                    key={direction}
                    className={selected.name === t.name ? 'selected' : ''}
                    onClick={() => setTrigram(t.name)}
                  >
                    <small>{direction}</small>
                    <span>{t.symbol}</span>
                    <strong>
                      {t.name} · {t.nature}
                    </strong>
                  </button>
                ) : (
                  <div className="fd-bagua-center" key={direction}>
                    <span>☯</span>
                    <small>
                      上南下北
                      <br />
                      左东右西
                    </small>
                  </div>
                );
              })}
            </div>
            <div className="fd-trigram-detail">
              <span className="eyebrow">EIGHT TRIGRAMS</span>
              <div className="fd-trigram-title">
                <span>{selected.symbol}</span>
                <h3>
                  {selected.name}为{selected.nature}
                </h3>
              </div>
              <div className="result-grid">
                <div className="stat-box">
                  <span>通行五行归属</span>
                  <strong>{selected.element}</strong>
                </div>
                <div className="stat-box">
                  <span>先天卦数</span>
                  <strong>{selected.number}</strong>
                </div>
              </div>
              <p>
                先天方位：{selected.earlier}。后天方位：{selected.later}。
              </p>
              <p>
                由下至上：
                {selected.bits.map((v, i) => `${['初', '中', '上'][i]}爻${v ? '阳' : '阴'}`).join('，')}。
              </p>
              <p className="muted">
                八卦的不同排序服务于不同传统图式。先天卦数不等于后天洛书宫数，不能在计算时混用。
              </p>
            </div>
          </div>
          <div className="source-note">
            图式依据：
            <a
              href="https://zh.wikisource.org/wiki/周易本義_(四庫全書本)/圖目"
              target="_blank"
              rel="noreferrer"
            >
              朱熹《周易本义》图目
            </a>
            ；自然象征参见《说卦》。传统“伏羲”“文王”题名不等于可以确证的远古作者归属。
          </div>
        </div>
      )}
      {(tab === 'calendar' || tab === 'wuyun') && (
        <div className="fd-content">
          <label className="field">
            <span>选择六十甲子序号 · {cycle + 1}/60</span>
            <select value={cycle} onChange={(e) => setCycle(Number(e.target.value))}>
              {Array.from({ length: 60 }, (_, i) => (
                <option key={i} value={i}>
                  {i + 1}. {cycleEntry(i).ganzhi} · {cycleEntry(i).nayin}
                </option>
              ))}
            </select>
          </label>
          <input
            className="fd-cycle-range"
            aria-label="六十甲子序号"
            type="range"
            min={0}
            max={59}
            step={1}
            value={cycle}
            onChange={(e) => setCycle(Number(e.target.value))}
          />
          <div className="fd-cycle-title">
            <strong>{entry.ganzhi}</strong>
            <span>
              {entry.polarity}干 · {entry.stemElement} / {entry.polarity}支 · {entry.branchElement}
              <br />
              生肖：{entry.zodiac} · 纳音：{entry.nayin}
            </span>
          </div>
          {tab === 'calendar' ? (
            <>
              <div className="notice">
                纳音是六十组干支对应三十组名称的传统查表体系。它与年干、年支本身的五行是不同层级，不代表某人只有一种五行。
              </div>
              <div className="fd-cycle-table">
                {Array.from({ length: 60 }, (_, i) => {
                  const x = cycleEntry(i);
                  return (
                    <button key={i} className={i === cycle ? 'selected' : ''} onClick={() => setCycle(i)}>
                      <small>{i + 1}</small>
                      <strong>{x.ganzhi}</strong>
                      <span>{x.nayin}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="result-grid">
                <div className="stat-box">
                  <span>岁运</span>
                  <strong>{annual.movement}运</strong>
                  <small>{annual.polarity} · 以年干作索引</small>
                </div>
                <div className="stat-box">
                  <span>司天</span>
                  <strong>{annual.heaven}</strong>
                  <small>以年支作索引</small>
                </div>
                <div className="stat-box">
                  <span>在泉</span>
                  <strong>{annual.earth}</strong>
                  <small>与司天按传统相对排列</small>
                </div>
              </div>
              <p className="notice">
                此为古代医学思想史中的术语索引。“太过／不及”是该体系的分类名称。本工具不据干支推断个人健康、疾病、体质，也不提供治疗或用药建议。
              </p>
              <p>
                岁运对应：甲己土、乙庚金、丙辛水、丁壬木、戊癸火；阳干记为太过、阴干记为不及。这里只展开年度名称，未计算主客气交司或医学推演。
              </p>
            </>
          )}
          <div className="source-note">
            依据：
            <a
              href="https://www.hko.gov.hk/tc/gts/time/stemsandbranches.htm"
              target="_blank"
              rel="noreferrer"
            >
              香港天文台 · 天干地支
            </a>{' '}
            ·{' '}
            <a href="https://zh.wikisource.org/wiki/三命通會" target="_blank" rel="noreferrer">
              《三命通会》纳音表述
            </a>{' '}
            ·{' '}
            <a href="https://zh.wikisource.org/wiki/黃帝內經/素問第十九卷" target="_blank" rel="noreferrer">
              《素问》天元纪、五运行与六微旨篇
            </a>
            。
          </div>
        </div>
      )}
      {tab === 'branches' && (
        <div className="fd-content">
          <div className="form-grid">
            <label className="field">
              <span>地支一</span>
              <select value={branchA} onChange={(e) => setBranchA(e.target.value)}>
                {BRANCHES.map((b, i) => (
                  <option key={b} value={b}>
                    {b} · {ANIMALS[i]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>地支二</span>
              <select value={branchB} onChange={(e) => setBranchB(e.target.value)}>
                {BRANCHES.map((b, i) => (
                  <option key={b} value={b}>
                    {b} · {ANIMALS[i]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>钟表小时（0–23）</span>
              <input
                type="number"
                min={0}
                max={23}
                step={1}
                value={hour}
                onChange={(e) => setHour(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="fd-relation-result">
            <strong>
              {branchA}
              <span>与</span>
              {branchB}
            </strong>
            <div>
              {relation.length ? (
                relation.map((r) => (
                  <span className="tag" key={r}>
                    {r}
                  </span>
                ))
              ) : (
                <p>这两支在本表中没有列出的合冲刑害关系。</p>
              )}
            </div>
          </div>
          <p className="notice">
            这是传统地支关系查表，不是人的相处评分。“冲”“刑”等词不代表冲突或伤害必然发生；三合组只出现两支，不直接判为三合成局。
          </p>
          <h3>十二地支时辰</h3>
          <div className="fd-hour-grid">
            {BRANCHES.map((b, i) => (
              <div
                key={b}
                className={
                  Number.isInteger(hour) && hour >= 0 && hour <= 23 && traditionalHour(hour) === b
                    ? 'selected'
                    : ''
                }
              >
                <strong>{b}时</strong>
                <span>
                  {i === 0
                    ? '23:00–00:59'
                    : `${String(i * 2 - 1).padStart(2, '0')}:00–${String(i * 2).padStart(2, '0')}:59`}
                </span>
                <small>
                  {ANIMALS[i]} · {BRANCH_PHASES[i]}
                </small>
              </div>
            ))}
          </div>
          <div className="source-note">
            依据：
            <a
              href="https://www.hko.gov.hk/tc/gts/time/stemsandbranches.htm"
              target="_blank"
              rel="noreferrer"
            >
              香港天文台时辰表
            </a>{' '}
            ·{' '}
            <a href="https://zh.wikisource.org/wiki/三命通會" target="_blank" rel="noreferrer">
              《三命通会》地支合冲刑害
            </a>
            。本表按给定钟表小时划分，不自动决定子时换日流派。
          </div>
        </div>
      )}
      <ResultReading toolId="foundations" data={observation} />
      <div className="fd-bottom">
        <button
          className="button secondary"
          onClick={() =>
            onSave(
              `基础图谱 · ${sections.find((s) => s[0] === tab)?.[1]}`,
              withResultReading('foundations', observation),
            )
          }
        >
          <BookmarkPlus size={15} />
          保存此刻的观察
        </button>
        <a className="text-link small" href="#/library">
          阅读基础知识
          <ArrowUpRight size={14} />
        </a>
      </div>
    </section>
  );
}
