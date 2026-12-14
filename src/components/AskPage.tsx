import { useState } from 'react';
import { ArrowRight, MessagesSquare } from 'lucide-react';
import { deliver, type Handoff } from '../lib/question';
import './space.css';
const ways = {
  decisions: ['决策手记', '列出事实、未知条件和两种方案，给自己定一个复查日期。', 'decisions'],
  tarot: ['塔罗', '从不同牌位整理看法。你可以自己抽取，也可以录入实体牌。', 'workshop/tarot'],
  iching: ['易经六爻', '先记下问题，再录入或起出六爻，按卦辞与动爻逐项阅读。', 'workshop/iching'],
  dice: ['占星骰子', '用行星、星座和宫位三个角度换个问法，找到能验证的一件事。', 'workshop/dice'],
  meihua: ['今日梅花', '选两个数字起卦，再把当天可以做的一步写进日记。', 'today'],
  daily: ['今日塔罗', '读完牌面，把行动和后来发生的事放在同一天回顾。', 'today'],
} as const;
type Scenario = {
  id: string;
  label: string;
  example: string;
  focus: Handoff['focus'];
  spread?: Handoff['spread'];
  ways: (keyof typeof ways)[];
};
const scenarios: Scenario[] = [
  {
    id: 'career',
    label: '工作方向',
    example: '接下这个新项目之前，我还需要确认哪些条件？',
    focus: 'work',
    ways: ['decisions', 'tarot', 'iching'],
  },
  {
    id: 'relationship',
    label: '感情沟通',
    example: '我们最近常为同一件事争执，我可以怎么开口？',
    focus: 'relationships',
    spread: 'relationship',
    ways: ['tarot', 'decisions', 'dice'],
  },
  {
    id: 'study',
    label: '学习成长',
    example: '我想恢复学习节奏，今天最适合先完成哪一步？',
    focus: 'study',
    ways: ['daily', 'decisions', 'iching'],
  },
  {
    id: 'collaboration',
    label: '团队合作',
    example: '下一次交接前，我和搭档需要说清哪些边界？',
    focus: 'relationships',
    spread: 'relationship',
    ways: ['decisions', 'tarot', 'iching'],
  },
  {
    id: 'choice',
    label: '两难选择',
    example: '面对两个方案，我最不愿意放弃的条件是什么？',
    focus: 'work',
    spread: 'two-path',
    ways: ['decisions', 'tarot', 'dice'],
  },
  {
    id: 'recent',
    label: '近期状态',
    example: '这几天有些分心，今天有哪些事可以先放一放？',
    focus: 'work',
    ways: ['meihua', 'daily', 'dice'],
  },
];
export default function AskPage({ id }: { id: string }) {
  const scene = scenarios.find((s) => s.id === id) ?? scenarios[0];
  const [question, setQuestion] = useState(scene.example);
  return (
    <div className="ask-page page-in">
      <div className="page-heading">
        <div>
          <span className="eyebrow">START WITH A QUESTION</span>
          <h1>从问题出发</h1>
          <p>选一个情境，写下你真正想理清的事。</p>
        </div>
        <MessagesSquare className="page-seal" size={40} strokeWidth={1} />
      </div>
      <nav className="ask-tabs" aria-label="问题情境">
        {scenarios.map((s) => (
          <a key={s.id} href={`#/ask/${s.id}`} aria-current={s === scene ? 'page' : undefined}>
            {s.label}
          </a>
        ))}
      </nav>
      <section className="space-box">
        <label>
          想讨论的问题
          <textarea
            rows={3}
            maxLength={160}
            autoComplete="off"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
        </label>
        <p>按所选情境推荐方法。问题只带入下一张表单，不写进网址。你可以继续修改，再决定是否测算或保存。</p>
        {scene.spread === 'two-path' && <p>选择塔罗时会带入双方案牌阵，请在抽牌前分别填写两个方案。</p>}
        {scene.spread === 'relationship' && (
          <a className="text-link" href="#/space/relationships">
            已有两份档案？打开关系分析 <ArrowRight size={15} />
          </a>
        )}
      </section>
      <div className="ask-destinations">
        {scene.ways.map((key, i) => {
          const [title, desc, path] = ways[key];
          return (
            <article key={key}>
              <span className="eyebrow">
                0{i + 1} / {i === 0 ? '建议先试' : '另一种角度'}
              </span>
              <h2>{title}</h2>
              <p>{desc}</p>
              <button
                className={i ? 'button secondary' : 'button primary'}
                disabled={!question.trim()}
                onClick={() =>
                  deliver(path, {
                    question: question.trim(),
                    focus: scene.focus,
                    spread: scene.spread ?? 'action',
                    method: key === 'meihua' ? 'meihua' : key === 'daily' ? 'tarot' : undefined,
                  })
                }
              >
                带去{title}
                <ArrowRight size={15} />
              </button>
            </article>
          );
        })}
      </div>
      <p className="space-quiet">象征解读可用于整理想法。涉及重大选择，请核对事实、风险和对方真实意愿。</p>
    </div>
  );
}
