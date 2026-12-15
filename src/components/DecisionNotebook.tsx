import { useQuestion } from '../lib/question';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Download, FilePenLine, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import type { SavedRecord } from '../lib/storage';
import { downloadJson } from '../lib/storage';
import { toolDefinitions } from '../data/tools';
import {
  createDecision,
  DECISION_DRAFT_KEY,
  DECISION_DRAFT_MAX,
  DECISION_KEY,
  DECISION_LIMIT,
  DECISION_RECOVERY_KEY,
  DECISION_STORE_MAX,
  decisionChecklist,
  decisionStoreNeedsRecovery,
  parseDecisionDraft,
  decisionVersion,
  parseDecision,
  parseDecisions,
  validReviewDate,
} from '../lib/decisions';
import type { DecisionNote, DecisionOption } from '../lib/decisions';
import './decision-notebook.css';

// A storage-blocked browser can still preserve the active draft across SPA routes.
// This deliberately stays in memory only; page reload/close is guarded separately.
type OpenDraft = {
  note: DecisionNote;
  baseVersion: string | null;
  expectedRaw: string | null;
  persisted: boolean;
};
let volatileDraft: OpenDraft | undefined;
function clearDraft() {
  const owned = volatileDraft?.expectedRaw;
  volatileDraft = undefined;
  if (!owned) return;
  try {
    if (localStorage.getItem(DECISION_DRAFT_KEY) === owned) localStorage.removeItem(DECISION_DRAFT_KEY);
  } catch {
    /* The original draft is still available for recovery. */
  }
}
function guardUnpersistedDraft(event: BeforeUnloadEvent) {
  if (!volatileDraft || volatileDraft.persisted) return;
  event.preventDefault();
  event.returnValue = '';
}
if (typeof window !== 'undefined') window.addEventListener('beforeunload', guardUnpersistedDraft);
const hot = (import.meta as ImportMeta & { hot?: { dispose(callback: () => void): void } }).hot;
hot?.dispose(() => window.removeEventListener('beforeunload', guardUnpersistedDraft));

function initialState(toolId?: string, record?: SavedRecord) {
  let notes: DecisionNote[] = [],
    draft = volatileDraft,
    error = '',
    hasRecovery = false;
  try {
    const raw = localStorage.getItem(DECISION_KEY);
    notes = parseDecisions(raw);
    hasRecovery = localStorage.getItem(DECISION_RECOVERY_KEY) !== null;
    if (decisionStoreNeedsRecovery(raw))
      error = '部分本机手记数据格式无法读取。保存前会先保留完整原始备份；也可以先自行导出。';
    const draftRaw = localStorage.getItem(DECISION_DRAFT_KEY);
    if (!draft && draftRaw !== null) {
      try {
        const parsed = parseDecisionDraft(draftRaw);
        const saved = notes.find((item) => item.id === parsed.note.id);
        // A v2.0 draft kept the original timestamp until the note was explicitly saved.
        const legacyBase =
          saved && saved.updatedAt === parsed.note.updatedAt
            ? decisionVersion(saved)
            : !saved && parsed.note.createdAt === parsed.note.updatedAt
              ? null
              : 'unknown';
        draft = {
          note: parsed.note,
          baseVersion: parsed.baseVersion === undefined ? legacyBase : parsed.baseVersion,
          expectedRaw: draftRaw,
          persisted: true,
        };
      } catch {
        error = '原有手记草稿无法读取。已保留原文，请到「备份与恢复」检查。';
      }
    }
  } catch {
    error = '浏览器无法读取本机存储。编辑后请导出手记留存。';
  }
  return {
    notes,
    draft,
    note: draft?.note || createDecision(toolId, record),
    recovered: Boolean(draft),
    error,
    hasRecovery,
  };
}
const dateText = (date: string) =>
  new Date(date).toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export default function DecisionNotebook({
  toolId,
  noteId,
  review,
  recordId,
  records,
}: {
  toolId?: string;
  noteId?: string;
  review?: boolean;
  recordId?: string;
  records: SavedRecord[];
}) {
  const linked = records.find((r) => r.id === recordId);
  const [initial] = useState(() => {
    const initial = initialState(toolId, linked);
    const selected = initial.notes.find((n) => n.id === noteId);
    return {
      ...initial,
      note: (!initial.recovered && selected) || initial.note,
      baseVersion: initial.draft ? initial.draft.baseVersion : decisionVersion(selected),
      requested: initial.recovered && selected?.id !== initial.note.id ? selected : undefined,
    };
  });
  const baseVersion = useRef(initial.baseVersion);
  const [conflict, setConflict] = useState(false);
  const [notes, setNotes] = useState(initial.notes);
  const incoming = useQuestion('decisions');
  const [note, setNote] = useState(() =>
    incoming && !initial.recovered ? { ...initial.note, title: incoming.question } : initial.note,
  );
  const [baseline, setBaseline] = useState(initial.recovered ? '' : JSON.stringify(initial.note));
  const [message, setMessage] = useState('');
  const [error, setError] = useState(initial.error);
  const [draftStatus, setDraftStatus] = useState(initial.recovered ? '已恢复上次未保存的草稿。' : '');
  const [pending, setPending] = useState<DecisionNote | null>(initial.requested ?? null);
  const [deleting, setDeleting] = useState<DecisionNote>();
  const [removingOption, setRemovingOption] = useState<number | null>(null);
  const [draftPersisted, setDraftPersisted] = useState(initial.draft?.persisted ?? false);
  const [leaveHref, setLeaveHref] = useState('');
  const [hasRecovery, setHasRecovery] = useState(initial.hasRecovery);
  const titleInput = useRef<HTMLInputElement>(null);
  const formTop = useRef<HTMLHeadingElement>(null);
  const leaveDialog = useRef<HTMLDivElement>(null);
  const switchDialog = useRef<HTMLDivElement>(null);
  const saveError = useRef<HTMLDivElement>(null);
  const optionDialog = useRef<HTMLDivElement>(null);
  const serialized = JSON.stringify(note),
    dirty = serialized !== baseline;
  const currentNote = notes.find((item) => item.id === note.id);
  const existing = !!currentNote;
  const currentVersion = useMemo(() => decisionVersion(currentNote), [currentNote]);
  const stale = currentVersion !== baseVersion.current;
  const inReview = review && noteId === note.id && existing;
  const needsReviewFocus = useRef(!!review);
  useEffect(() => {
    if (!inReview || pending || !needsReviewFocus.current) return;
    const frame = requestAnimationFrame(() => {
      needsReviewFocus.current = false;
      const field = document.getElementById(note.reviewDate ? 'dn-review' : 'dn-review-date');
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [inReview, pending, note.reviewDate]);
  const sourceTool = toolDefinitions.find((tool) => tool.id === note.toolId);
  useEffect(() => {
    if (!leaveHref) return;
    const frame = requestAnimationFrame(() => {
      leaveDialog.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
      leaveDialog.current?.querySelector<HTMLButtonElement>('button')?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [leaveHref]);
  useEffect(() => {
    const current = pending ? switchDialog.current : removingOption !== null ? optionDialog.current : null;
    if (!current) return;
    current.scrollIntoView({ block: 'center', behavior: 'instant' });
    current.querySelector<HTMLButtonElement>('button')?.focus();
  }, [pending, removingOption]);
  useEffect(() => {
    if (!leaveHref && !pending && removingOption === null) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setLeaveHref('');
      setPending(null);
      setRemovingOption(null);
      titleInput.current?.focus();
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [leaveHref, pending, removingOption]);

  useEffect(() => {
    if (!dirty) {
      if (volatileDraft?.note.id === note.id) clearDraft();
      setDraftStatus('');
      setDraftPersisted(false);
      return;
    }
    const previous = volatileDraft ?? (initial.draft?.note === note ? initial.draft : undefined);
    const expectedRaw = previous?.expectedRaw ?? null;
    volatileDraft = { note, baseVersion: baseVersion.current, expectedRaw, persisted: false };
    try {
      const current = localStorage.getItem(DECISION_DRAFT_KEY);
      if (current !== expectedRaw) {
        setDraftPersisted(false);
        setDraftStatus('本机草稿已有变化。当前修改只在本页保留，请保存手记或导出。');
        return;
      }
      // Opening a recovered draft is read-only, including legacy backups with additional fields.
      const raw =
        previous?.note === note && current !== null && previous.persisted
          ? current
          : JSON.stringify({ ...note, baseVersion: baseVersion.current });
      if (raw.length >= DECISION_DRAFT_MAX) throw new Error('草稿过大');
      if (current !== raw) localStorage.setItem(DECISION_DRAFT_KEY, raw);
      volatileDraft = { note, baseVersion: baseVersion.current, expectedRaw: raw, persisted: true };
      setDraftPersisted(true);
      setDraftStatus(
        previous?.note === note && initial.recovered
          ? '已恢复上次未保存的草稿。'
          : '未正式保存的内容已暂存本机，返回此页可继续。',
      );
    } catch {
      setDraftPersisted(false);
      setDraftStatus('草稿暂存失败。内容只在本次打开的页面内保留，关闭或刷新前请导出。');
      setError('当前浏览器无法保存草稿，请先导出当前手记。');
    }
  }, [serialized, dirty, note, initial]);
  useEffect(() => {
    if (!dirty || draftPersisted) return;
    const guard = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest('a');
      const href = anchor?.getAttribute('href');
      if (!href?.startsWith('#/') || href === window.location.hash) return;
      event.preventDefault();
      event.stopPropagation();
      window.dispatchEvent(new Event('arcanaverse:request-navigation-confirm'));
      setLeaveHref(href);
    };
    document.addEventListener('click', guard, true);
    return () => document.removeEventListener('click', guard, true);
  }, [dirty, draftPersisted]);
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (
        (event.key === DECISION_DRAFT_KEY || event.key === null) &&
        volatileDraft &&
        volatileDraft.expectedRaw !== event.newValue
      ) {
        volatileDraft.persisted = false;
        setDraftPersisted(false);
        setDraftStatus('本机草稿已在其他页面更改。当前修改只在本页保留，请保存手记或导出。');
      }
      if (event.key === DECISION_KEY || event.key === null) {
        setNotes(parseDecisions(event.newValue));
        setMessage('已同步此浏览器其他页面保存的手记；当前编辑内容已保留。');
      }
    };
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);

  function update<K extends keyof DecisionNote>(key: K, value: DecisionNote[K]) {
    setNote((previous) => ({ ...previous, [key]: value }));
    setMessage('');
  }
  function updateOption(index: number, key: keyof DecisionOption, value: string) {
    update(
      'options',
      note.options.map((option, i) => (i === index ? { ...option, [key]: value } : option)),
    );
  }
  function open(next: DecisionNote) {
    clearDraft();
    baseVersion.current = next.title ? decisionVersion(next) : null;
    setConflict(false);
    setNote(next);
    setBaseline(JSON.stringify(next));
    setPending(null);
    setError('');
    setMessage('');
    setDraftStatus('');
    setRemovingOption(null);
    setDraftPersisted(false);
    requestAnimationFrame(() => formTop.current?.focus());
  }
  function requestOpen(next: DecisionNote) {
    if (dirty) setPending(next);
    else open(next);
  }
  function save(mode: 'save' | 'copy' | 'review' = 'save'): boolean {
    const asCopy = mode === 'copy';
    const markReviewed = mode === 'review';
    if (!note.title.trim()) {
      setError('请先填写决策问题，再保存手记。');
      titleInput.current?.focus();
      return false;
    }
    if (!validReviewDate(note.reviewDate)) {
      setError('请填写有效的复盘日期。');
      return false;
    }
    try {
      const now = new Date().toISOString();
      const saved: DecisionNote = {
        ...note,
        status: markReviewed ? 'reviewed' : note.status,
        title: note.title.trim(),
        updatedAt: now,
        ...(asCopy ? { id: crypto.randomUUID(), createdAt: now } : {}),
      };
      if (!parseDecision(saved)) {
        setError('手记中有无法保存的字段，请检查资料或导出当前手记。');
        return false;
      }
      const raw = localStorage.getItem(DECISION_KEY);
      const latest = parseDecisions(raw);
      if (new Set(latest.map((item) => item.id)).size !== latest.length) {
        setError('手记编号重复，已暂停保存。请到「备份与恢复」导出原文。');
        return false;
      }
      const original = latest.find((item) => item.id === saved.id);
      if (decisionVersion(original) !== (asCopy ? null : baseVersion.current)) {
        setNotes(latest);
        setConflict(true);
        setError('这条手记已在其他页面修改或删除。当前编辑内容已保留，未覆盖本机版本。');
        return false;
      }
      if (!original && latest.length >= DECISION_LIMIT) {
        setError('本机已保留 100 条手记。请导出并删除不再需要的手记后再保存。');
        return false;
      }
      if (decisionStoreNeedsRecovery(raw)) {
        const previousBackup = localStorage.getItem(DECISION_RECOVERY_KEY);
        if (previousBackup !== null && previousBackup !== raw) {
          setError(
            '已有一份不同的原始备份。为保留两份数据，当前内容暂不覆盖旧库；请导出当前手记和原始备份。',
          );
          setHasRecovery(true);
          return false;
        }
        localStorage.setItem(DECISION_RECOVERY_KEY, raw!);
        setHasRecovery(true);
      }
      const next = [saved, ...latest.filter((item) => item.id !== saved.id)];
      const payload = JSON.stringify(next);
      if (payload.length > DECISION_STORE_MAX) {
        setError(
          '手记总内容已超过本机读取上限。此次未保存，原有手记仍保留。请先导出当前手记，再整理旧手记。',
        );
        return false;
      }
      if (localStorage.getItem(DECISION_KEY) !== raw) {
        setError('手记库刚刚发生变化，请核对后再保存。');
        return false;
      }
      localStorage.setItem(DECISION_KEY, payload);
      baseVersion.current = decisionVersion(saved);
      setConflict(false);
      setPending(null);
      setNotes(next);
      setNote(saved);
      setBaseline(JSON.stringify(saved));
      clearDraft();
      setError('');
      setDraftStatus('');
      setMessage(
        asCopy
          ? '已另存为新手记。'
          : markReviewed
            ? '已保存复盘并移出待回顾清单。'
            : '手记已保存到本机。你可以随时补充和复盘。',
      );
      return true;
    } catch {
      setError('保存未成功，当前内容仍在编辑器中。请导出当前手记，避免丢失。');
      return false;
    }
  }
  function quickSave(mode: 'save' | 'review') {
    if (save(mode)) return;
    requestAnimationFrame(() => {
      saveError.current?.focus({ preventScroll: true });
      saveError.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    save();
  }
  function remove(expected: DecisionNote) {
    const { id } = expected;
    try {
      const raw = localStorage.getItem(DECISION_KEY);
      if (decisionStoreNeedsRecovery(raw)) {
        setError('原有手记库含无法读取的数据，删除可能丢失其他内容。请先导出原始备份。');
        return;
      }
      const current = parseDecisions(raw);
      if (decisionVersion(current.find((item) => item.id === id)) !== decisionVersion(expected)) {
        setNotes(current);
        setDeleting(undefined);
        setError('这条手记有变化，删除已取消。请核对最新内容。');
        return;
      }
      if (localStorage.getItem(DECISION_KEY) !== raw) {
        setDeleting(undefined);
        setError('手记库刚刚发生变化，请核对后再删除。');
        return;
      }
      const next = current.filter((item) => item.id !== id);
      localStorage.setItem(DECISION_KEY, JSON.stringify(next));
      setNotes(next);
      setDeleting(undefined);
      if (note.id === id) open(createDecision(toolId, linked));
      setMessage('这条手记已从本机删除。');
    } catch {
      setError('删除未成功，原手记仍然保留。');
    }
  }
  function exportCurrent() {
    downloadJson(`ArcanaVerse-decision-${note.id.slice(0, 8)}.json`, {
      version: 1,
      exportedAt: new Date().toISOString(),
      decision: note,
    });
  }
  function leave() {
    clearDraft();
    window.location.hash = leaveHref;
  }
  const checklist = decisionChecklist(note);

  return (
    <div className="decision-page page-in">
      <div className="page-heading">
        <div>
          <span className="eyebrow">FROM EXPLORATION TO ACTION</span>
          <h1>
            决策手记<span className="heading-en">Decision notebook</span>
          </h1>
          <p>把探索带回现实：核实信息、比较方案，再决定自己的下一步。</p>
        </div>
        <FilePenLine size={32} className="page-seal" />
      </div>
      <div className="dn-intro">
        <ShieldCheck size={20} />
        <p>
          手记只记录你提供的信息。卦象、牌面和传统排盘可以作为思考提示，不能充当现实事实、成功概率或替你作出选择。
        </p>
      </div>
      {review && !initial.notes.some((item) => item.id === noteId) && (
        <p className="dn-recovery">
          原手记已删除或无法读取。
          <a className="text-link" href="#/space/actions">
            返回行动回顾
          </a>
        </p>
      )}
      <div className="dn-layout">
        <aside className="dn-shelf" aria-labelledby="dn-list-title">
          <div className="dn-shelf-heading">
            <h2 id="dn-list-title">
              我的手记 <span>{notes.length}</span>
            </h2>
            <button
              type="button"
              className="button secondary compact"
              onClick={() => requestOpen(createDecision(toolId, linked))}
            >
              <Plus size={15} />
              新建手记
            </button>
          </div>
          {notes.length ? (
            <>
              <ul className="dn-notes">
                {notes.map((item, index) => (
                  <li key={`${item.id}-${index}`} className={item.id === note.id ? 'is-current' : ''}>
                    <button
                      type="button"
                      className="dn-note-open"
                      onClick={() => requestOpen(item)}
                      aria-current={item.id === note.id ? 'true' : undefined}
                    >
                      <span className="dn-note-status">
                        {item.status === 'reviewed' ? '已复盘' : '待行动 / 复盘'}
                      </span>
                      <strong>{item.title}</strong>
                      <small>
                        {dateText(item.updatedAt)}
                        {item.reviewDate ? ` · 复盘 ${item.reviewDate}` : ''}
                      </small>
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`删除手记：${item.title}`}
                      onClick={() => setDeleting(item)}
                    >
                      <Trash2 size={16} />
                    </button>
                    {deleting?.id === item.id && (
                      <div className="dn-confirm" role="alert">
                        <p>删除后无法恢复。如果正在编辑此手记，未保存的内容也会一并移除。</p>
                        <button
                          type="button"
                          className="button danger compact"
                          onClick={() => remove(deleting)}
                        >
                          确认删除手记
                        </button>
                        <button
                          type="button"
                          className="button secondary compact"
                          onClick={() => setDeleting(undefined)}
                        >
                          保留手记
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="button secondary dn-export-all"
                onClick={() =>
                  downloadJson('ArcanaVerse-decisions.json', {
                    version: 1,
                    exportedAt: new Date().toISOString(),
                    decisions: notes,
                  })
                }
              >
                <Download size={15} />
                导出全部手记
              </button>
            </>
          ) : (
            <div className="dn-shelf-empty">
              <FilePenLine size={24} />
              <p>从一个正在考虑的问题开始。无需填完所有内容，也可以保存后再补充。</p>
            </div>
          )}
          <p className="dn-local-note">手记仅保存在此浏览器，最多 100 条。清除浏览器数据前请导出备份。</p>
        </aside>
        <div className="dn-editor">
          <div className="dn-editor-title">
            <div>
              <span className="eyebrow">YOUR REASONING, IN YOUR WORDS</span>
              <h2 ref={formTop} tabIndex={-1}>
                {existing ? '继续这份手记' : '写下一个决策'}
              </h2>
            </div>
            <span className="dn-save-state">
              {stale ? '本机版本有变' : dirty ? '有未保存修改' : existing ? '已保存' : '新手记'}
            </span>
          </div>
          {initial.recovered && draftStatus.startsWith('已恢复') && (
            <p className="dn-recovery">{draftStatus}</p>
          )}
          {recordId && !linked && <p className="dn-recovery">关联的探索记录已不存在。你仍可独立填写手记。</p>}
          {linked && note.linkedRecord?.id !== linked.id && (
            <div className="dn-context">
              <p>本次来自「{linked.title}」。当前显示的是此前的手记。</p>
              <button
                type="button"
                className="button secondary compact"
                onClick={() => requestOpen(createDecision(toolId, linked))}
              >
                为这次探索新建手记
              </button>
            </div>
          )}
          {pending && (
            <div className="dn-confirm dn-leave-confirm" role="alert" ref={switchDialog}>
              <p>当前手记有未保存内容。先保存，或明确放弃后再切换。</p>
              <button
                type="button"
                className="button primary compact"
                onClick={() => {
                  if (save() && pending.id !== note.id) open(pending);
                }}
              >
                保存并继续
              </button>
              <button type="button" className="button secondary compact" onClick={() => setPending(null)}>
                继续编辑
              </button>
              <button type="button" className="button secondary compact" onClick={() => open(pending)}>
                放弃修改并继续
              </button>
            </div>
          )}
          {leaveHref && (
            <div
              className="dn-confirm dn-navigation-confirm"
              role="alertdialog"
              aria-label="离开未保存的手记"
              aria-describedby="dn-leave-message"
              ref={leaveDialog}
            >
              <p id="dn-leave-message">
                草稿未能保存在本机，内容只在本次打开的页面内保留。关闭或刷新可能丢失修改，请先导出或继续编辑。
              </p>
              <button
                type="button"
                className="button primary compact"
                onClick={() => {
                  exportCurrent();
                  leave();
                }}
              >
                导出并离开
              </button>
              <button type="button" className="button secondary compact" onClick={() => setLeaveHref('')}>
                继续编辑此页
              </button>
              <button type="button" className="button secondary compact" onClick={leave}>
                放弃修改并离开
              </button>
            </div>
          )}
          <form onSubmit={submit} className="dn-form" autoComplete="off">
            <section className="dn-section">
              <div className="dn-section-heading">
                <span>01</span>
                <h3>明确问题与资料</h3>
              </div>
              {initial.recovered && incoming && note.title !== incoming.question && (
                <div className="dn-context-controls">
                  <p>已保留原草稿。新问题为“{incoming.question}”</p>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => update('title', incoming.question)}
                  >
                    替换为带来的问题
                  </button>
                </div>
              )}
              <label htmlFor="dn-title">
                决策问题 <span>必填</span>
              </label>
              <input
                ref={titleInput}
                id="dn-title"
                name="decision-title"
                required
                maxLength={160}
                value={note.title}
                onChange={(e) => update('title', e.target.value)}
                placeholder="例如：下个月是否调整通勤方式？"
              />
              <div className="dn-context-controls">
                <label htmlFor="dn-source-tool">
                  参考工具（可选）
                  <select
                    id="dn-source-tool"
                    value={note.toolId || ''}
                    onChange={(e) => update('toolId', e.target.value || undefined)}
                  >
                    <option value="">独立手记</option>
                    {toolDefinitions.map((tool) => (
                      <option key={tool.id} value={tool.id}>
                        {tool.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label htmlFor="dn-linked-record">
                  关联探索记录（可选）
                  <select
                    id="dn-linked-record"
                    value={note.linkedRecord?.id || ''}
                    onChange={(e) => {
                      const record = records.find((r) => r.id === e.target.value);
                      update(
                        'linkedRecord',
                        record ? { id: record.id, title: record.title, tool: record.tool } : undefined,
                      );
                    }}
                  >
                    <option value="">不关联记录</option>
                    {note.linkedRecord && !records.some((r) => r.id === note.linkedRecord?.id) && (
                      <option value={note.linkedRecord.id}>{note.linkedRecord.title}（原记录已移除）</option>
                    )}
                    {records.map((record) => (
                      <option key={record.id} value={record.id}>
                        {record.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {(sourceTool || note.linkedRecord) && (
                <p className="dn-help">
                  参考：{sourceTool?.title || note.linkedRecord?.title}
                  。这里只保留工具与记录标识，不把探索结果写入事实栏。
                </p>
              )}
              <label htmlFor="dn-facts">已知事实与出处</label>
              <textarea
                id="dn-facts"
                value={note.facts}
                maxLength={4000}
                onChange={(e) => update('facts', e.target.value)}
                placeholder="写下可核实的信息，并注明来源、日期。例如：本周实际通勤耗时记录。"
              />
              <label htmlFor="dn-unknowns">还不知道、需要核实什么？</label>
              <textarea
                id="dn-unknowns"
                value={note.unknowns}
                maxLength={4000}
                onChange={(e) => update('unknowns', e.target.value)}
                placeholder="把猜测、担心和待查证的信息放在这里。"
              />
              <label htmlFor="dn-priorities">我最看重的条件</label>
              <textarea
                id="dn-priorities"
                value={note.priorities}
                maxLength={4000}
                onChange={(e) => update('priorities', e.target.value)}
                placeholder="例如：时间、费用、家人的需要，以及自己能接受的代价。"
              />
            </section>
            <section className="dn-section">
              <div className="dn-section-heading">
                <span>02</span>
                <h3>并排比较可行方案</h3>
              </div>
              <p className="dn-help">
                至少保留两个方案，也可以把「暂不改变」作为一个选择。由你填写收益和代价，系统不打分或排名。
              </p>
              <div className="dn-options">
                {note.options.map((option, index) => (
                  <fieldset key={index} className="dn-option">
                    <legend>方案 {index + 1}</legend>
                    <label htmlFor={`dn-option-${index}`}>方案名称</label>
                    <input
                      id={`dn-option-${index}`}
                      value={option.name}
                      maxLength={160}
                      onChange={(e) => updateOption(index, 'name', e.target.value)}
                      placeholder={index === 0 ? '例如：维持现状' : '例如：试行新的方式'}
                    />
                    <label htmlFor={`dn-benefits-${index}`}>可能收益及其依据</label>
                    <textarea
                      id={`dn-benefits-${index}`}
                      value={option.benefits}
                      maxLength={4000}
                      onChange={(e) => updateOption(index, 'benefits', e.target.value)}
                    />
                    <label htmlFor={`dn-costs-${index}`}>代价、风险与限制</label>
                    <textarea
                      id={`dn-costs-${index}`}
                      value={option.costs}
                      maxLength={4000}
                      onChange={(e) => updateOption(index, 'costs', e.target.value)}
                    />
                    {note.options.length > 2 && (
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => {
                          if (Object.values(option).some((value) => value.trim())) setRemovingOption(index);
                          else
                            update(
                              'options',
                              note.options.filter((_, i) => i !== index),
                            );
                        }}
                      >
                        移除方案 {index + 1}
                      </button>
                    )}
                    {removingOption === index && (
                      <div className="dn-confirm" role="alert" ref={optionDialog}>
                        <p>方案 {index + 1} 已填写内容，移除后这些内容不会保留。</p>
                        <button
                          type="button"
                          className="button danger compact"
                          onClick={() => {
                            update(
                              'options',
                              note.options.filter((_, i) => i !== index),
                            );
                            setRemovingOption(null);
                          }}
                        >
                          确认移除方案
                        </button>
                        <button
                          type="button"
                          className="button secondary compact"
                          onClick={() => setRemovingOption(null)}
                        >
                          保留方案
                        </button>
                      </div>
                    )}
                  </fieldset>
                ))}
              </div>
              {note.options.length < 6 && (
                <button
                  type="button"
                  className="button secondary compact"
                  onClick={() => update('options', [...note.options, { name: '', benefits: '', costs: '' }])}
                >
                  <Plus size={15} />
                  添加方案
                </button>
              )}
            </section>
            <section className="dn-section">
              <div className="dn-section-heading">
                <span>03</span>
                <h3>安排可执行的下一步</h3>
              </div>
              <label htmlFor="dn-action">下一步行动</label>
              <textarea
                id="dn-action"
                value={note.nextAction}
                maxLength={4000}
                onChange={(e) => update('nextAction', e.target.value)}
                placeholder="写一个能执行和核对的动作：做什么、何时做、向谁核实？"
              />
              <div className="dn-context-controls">
                <label htmlFor="dn-review-date">
                  复盘日期
                  <input
                    id="dn-review-date"
                    type="date"
                    value={note.reviewDate}
                    onChange={(e) => update('reviewDate', e.target.value)}
                  />
                </label>
                <label htmlFor="dn-status">
                  手记状态
                  <select
                    id="dn-status"
                    value={note.status}
                    onChange={(e) => update('status', e.target.value as DecisionNote['status'])}
                  >
                    <option value="open">待行动 / 复盘</option>
                    <option value="reviewed">已复盘</option>
                  </select>
                </label>
              </div>
              <p className="dn-help">
                {inReview ? (
                  `正在回顾「${note.title}」`
                ) : (
                  <>
                    在
                    <a href="#/space/actions" className="text-link">
                      行动回顾
                    </a>
                    中查看所有复盘日期。本页不会发送提醒。
                  </>
                )}
              </p>
              <label htmlFor="dn-review">复盘：实际发生了什么？</label>
              <textarea
                id="dn-review"
                value={note.reviewNotes}
                maxLength={4000}
                onChange={(e) => update('reviewNotes', e.target.value)}
                placeholder="记录结果、与预想的差异，以及接下来会调整什么。"
              />
              {inReview && (
                <div className="dn-review-actions">
                  {note.status === 'open' && note.reviewDate !== currentNote?.reviewDate && (
                    <button
                      type="button"
                      className="button secondary compact"
                      onClick={() => quickSave('save')}
                    >
                      保存复盘日期
                    </button>
                  )}
                  {note.status === 'open' && note.reviewDate === currentNote?.reviewDate && (
                    <button
                      type="button"
                      className="button primary compact"
                      onClick={() => quickSave('review')}
                    >
                      保存并标为已复盘
                    </button>
                  )}
                  {note.status === 'reviewed' && dirty && (
                    <button
                      type="button"
                      className="button primary compact"
                      onClick={() => quickSave('save')}
                    >
                      保存复盘
                    </button>
                  )}
                  <a className="text-link" href="#/space/actions">
                    返回行动回顾
                  </a>
                  {!dirty && !stale && message && (
                    <span>{note.status === 'reviewed' ? '已复盘 · 已保存到本机' : '修改已保存到本机'}</span>
                  )}
                </div>
              )}
            </section>
            <div className="dn-checklist">
              <h3>保存前可以再看一眼</h3>
              <ul>
                {checklist.map((item) => (
                  <li key={item.label} className={item.done ? 'done' : ''}>
                    <span aria-label={item.done ? '已填写' : '待补充'}>
                      {item.done ? <Check size={14} /> : '○'}
                    </span>
                    {item.label}
                  </li>
                ))}
              </ul>
              <p>这是内容检查，不代表决策质量或成功概率。未填完也可以保存。</p>
            </div>
            {error && (
              <div className="dn-error" role="alert" tabIndex={-1} ref={saveError}>
                <p>{error}</p>
                {conflict && (
                  <div className="dn-conflict-actions">
                    <button className="button secondary compact" type="button" onClick={() => save('copy')}>
                      另存为新手记
                    </button>
                    {currentNote && (
                      <details>
                        <summary>查看本机版本</summary>
                        <strong>
                          {currentNote.title} · {currentNote.status === 'reviewed' ? '已复盘' : '待复盘'}
                        </strong>
                        {currentNote.facts && <p>事实 · {currentNote.facts}</p>}
                        {currentNote.unknowns && <p>待核实 · {currentNote.unknowns}</p>}
                        {currentNote.priorities && <p>考虑条件 · {currentNote.priorities}</p>}
                        {currentNote.options.map((option, index) => (
                          <p key={index}>
                            方案 {index + 1} ·{' '}
                            {[option.name, option.benefits, option.costs].filter(Boolean).join(' / ') ||
                              '未填写'}
                          </p>
                        ))}
                        {currentNote.nextAction && <p>下一步 · {currentNote.nextAction}</p>}
                        {currentNote.reviewDate && <p>复盘日期 · {currentNote.reviewDate}</p>}
                        {currentNote.reviewNotes && <p>复盘 · {currentNote.reviewNotes}</p>}
                      </details>
                    )}
                  </div>
                )}
                {(initial.error.includes('格式') || hasRecovery) && (
                  <button
                    type="button"
                    className="button secondary compact"
                    onClick={() => {
                      try {
                        downloadJson('ArcanaVerse-decisions-raw.json', {
                          raw:
                            localStorage.getItem(DECISION_RECOVERY_KEY) ?? localStorage.getItem(DECISION_KEY),
                        });
                      } catch {
                        setError('无法读取原始数据，请导出当前手记。');
                      }
                    }}
                  >
                    导出原始备份
                  </button>
                )}
              </div>
            )}
            {hasRecovery && !error && (
              <p className="dn-recovery">
                已保留旧手记库的完整原始备份。
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    try {
                      downloadJson('ArcanaVerse-decisions-recovery.json', {
                        raw: localStorage.getItem(DECISION_RECOVERY_KEY),
                      });
                    } catch {
                      setError('无法读取备份，请检查浏览器存储。');
                    }
                  }}
                >
                  导出保留的原始备份
                </button>
              </p>
            )}
            <div className="dn-save-bar">
              <button type="submit" className="button primary">
                <Check size={16} />
                保存手记
              </button>
              <button type="button" className="button secondary" onClick={exportCurrent}>
                <Download size={16} />
                导出当前手记
              </button>
              {message && <p role="status">{message}</p>}
              {dirty && (
                <p className="dn-draft-status" role="status">
                  {draftStatus}
                </p>
              )}
            </div>
          </form>
        </div>
      </div>
      <p className="dn-method">
        设计参考：
        <a href="https://decisionaid.ohri.ca/decguide.html" target="_blank" rel="noreferrer">
          Ottawa Personal Decision Guide <ArrowRight size={12} />
        </a>{' '}
        关于澄清选择与个人偏好的通用思路。本页是独立编写的记录工具，未经决策效果验证。
      </p>
    </div>
  );
}
