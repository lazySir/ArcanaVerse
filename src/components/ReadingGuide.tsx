import LocalAsk from './LocalAsk';
import { useId, useState } from 'react';
import { ArrowUpRight, BookOpenText, MessagesSquare } from 'lucide-react';
import type { Reading } from '../engine/interpretation';
import {
  compareReadings,
  comparisonChoices,
  guideAnswer,
  guideQuestions,
  type GuideQuestion,
} from '../engine/reading-guide';
import { DAILY_ENTRIES_KEY, parseDailyEntries, type DayEntry } from '../lib/daily';
import { readRecords } from '../lib/storage';
import './result-reading.css';

function loadChoices(toolId: string) {
  const saved = readRecords();
  const warnings: string[] = [];
  if (saved.status !== 'ok') warnings.push('暂时无法读取工坊记录。');
  let days: DayEntry[] = [];
  try {
    days = parseDailyEntries(localStorage.getItem(DAILY_ENTRIES_KEY));
  } catch {
    warnings.push('暂时无法读取日读记录。');
  }
  return {
    choices: comparisonChoices(toolId, saved.status === 'ok' ? saved.records : [], days),
    warnings,
  };
}

function EvidenceList({ lines }: { lines: string[] }) {
  return (
    <ul className="rg-lines">
      {lines.map((line, index) => (
        <li key={index}>{line}</li>
      ))}
    </ul>
  );
}

// This component only mounts on an explicit request to compare. Closing it drops
// the selected snapshot, and opening it again reloads currently saved records.
function Comparison({ reading }: { reading: Reading }) {
  const [{ choices, warnings }] = useState(() => loadChoices(reading.toolId));
  const [selected, setSelected] = useState('');
  const previous = choices.find(({ id }) => id === selected)?.reading;
  const diff = compareReadings(reading, previous);
  return (
    <div className="rg-answer">
      <p className="rg-caption">
        只对照同一工具保存的解读，不重新测算。工坊显示东八区保存时间，日读显示所选日期。
      </p>
      {warnings.length > 0 && <p role="status">{warnings.join('')}原记录未改动。</p>}
      {choices.length ? (
        <label className="rg-picker">
          选择一条已保存的解读
          <select value={selected} onChange={(event) => setSelected(event.target.value)}>
            <option value="">请选择记录</option>
            {choices.map(({ id, label }, index) => (
              <option key={id} value={id}>
                {index + 1}. {label}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>
          没有找到可对照的解读。先在工坊或日读中保存一次结果，再来这里选择。未保存解读的旧记录会保留在原处。
        </p>
      )}
      <div aria-live="polite">
        {diff && (
          <>
            {diff.versionChanged && (
              <p className="rg-caution">两次解读的规则版本不同，文字差异也可能来自规则调整。</p>
            )}
            <div className="rg-sides">
              {(['previous', 'current'] as const).map((key) => {
                const side = diff[key];
                return (
                  <div key={key}>
                    <strong>{key === 'current' ? '本次解读' : '所选记录'}</strong>
                    <p>{side.title}</p>
                    <p>{side.takeaway}</p>
                    {side.action && <p>行动建议 · {side.action}</p>}
                    <small>规则 {side.version}</small>
                    {side.evidence.length > 0 && (
                      <details>
                        <summary>仅此处出现的依据（{side.evidence.length}）</summary>
                        <EvidenceList lines={side.evidence} />
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
            {diff.shared.length ? (
              <details>
                <summary>两次相同的依据（{diff.shared.length}）</summary>
                <EvidenceList lines={diff.shared} />
              </details>
            ) : (
              <p className="rg-caption">两份解读中没有文字完全相同的依据。</p>
            )}
            <p className="rg-caption">这里只比较原文。回想两次提问时的条件，哪些确实发生了变化？</p>
          </>
        )}
      </div>
    </div>
  );
}

function FollowUp({ reading, question }: { reading: Reading; question: Exclude<GuideQuestion, 'compare'> }) {
  const [index, setIndex] = useState<number>();
  const answer = guideAnswer(reading, question, index);
  const labels = {
    why: '本次依据',
    simple: '先做一件事',
    work: '试着这样做',
    relationships: '试着这样说',
    time: '原解读的适用范围',
  };
  return (
    <div className="rg-answer">
      {question === 'why' &&
        answer.item &&
        (reading.items.length > 1 ? (
          <label className="rg-picker">
            想看哪一项的依据？
            <select
              value={reading.items.indexOf(answer.item)}
              onChange={(event) => setIndex(Number(event.target.value))}
            >
              {reading.items.map((item, i) => (
                <option key={i} value={i}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <strong>{answer.item.title}</strong>
        ))}
      <div aria-live="polite">
        <p className="rg-lead">{answer.lead}</p>
        {answer.steps.length > 0 && (
          <>
            <strong>{labels[question]}</strong>
            <EvidenceList lines={answer.steps} />
          </>
        )}
        {answer.sources.map((source) => (
          <div className="rg-source" key={source.id}>
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.title} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <small>{source.scope}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReadingGuide({ reading }: { reading: Reading }) {
  const answerId = useId();
  const [question, setQuestion] = useState<GuideQuestion>();
  return (
    <section className="reading-guide" aria-label="解读追问">
      <div className="rg-top">
        <h4>
          <MessagesSquare size={17} aria-hidden="true" />
          继续追问
        </h4>
        <a href="#/space/learn">
          <BookOpenText size={15} aria-hidden="true" />
          去学习室
        </a>
      </div>
      <p className="rg-caption">选一个问题，从这份解读里找线索。回答在本机整理。</p>
      <div className="rg-questions">
        {guideQuestions.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-expanded={question === id}
            aria-controls={answerId}
            onClick={() => setQuestion(question === id ? undefined : id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div id={answerId}>
        {question === 'compare' ? (
          <Comparison key={reading.toolId} reading={reading} />
        ) : (
          question && <FollowUp key={question} reading={reading} question={question} />
        )}
      </div>
      <LocalAsk reading={reading} />
    </section>
  );
}
