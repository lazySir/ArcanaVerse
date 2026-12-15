import { snapshotKey } from './snapshot-key';
import type { SavedRecord } from './storage';

export const DECISION_KEY = 'arcanaverse.decisions.v1';
export const DECISION_DRAFT_KEY = 'arcanaverse.decisions.draft.v1';
export const DECISION_RECOVERY_KEY = 'arcanaverse.decisions.recovery.v1';
export const DECISION_LIMIT = 100;
export const DECISION_STORE_MAX = 4_000_000;
export const DECISION_DRAFT_MAX = 200_000;
export type DecisionOption = { name: string; benefits: string; costs: string };
export type DecisionNote = {
  id: string;
  title: string;
  facts: string;
  unknowns: string;
  priorities: string;
  options: DecisionOption[];
  nextAction: string;
  reviewDate: string;
  status: 'open' | 'reviewed';
  reviewNotes: string;
  createdAt: string;
  updatedAt: string;
  toolId?: string;
  linkedRecord?: { id: string; title: string; tool: string };
};

function text(value: unknown, limit = 4000): value is string {
  return typeof value === 'string' && value.length <= limit;
}
function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
export function validReviewDate(value: string): boolean {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
export function parseDecision(value: unknown, draft = false): DecisionNote | undefined {
  if (!object(value)) return;
  if (
    !text(value.id, 100) ||
    !value.id ||
    !text(value.title, 160) ||
    (!draft && !value.title.trim()) ||
    !text(value.facts) ||
    !text(value.unknowns) ||
    !text(value.priorities) ||
    !text(value.nextAction) ||
    !text(value.reviewNotes) ||
    !text(value.reviewDate, draft ? 20 : 10) ||
    (!draft && !validReviewDate(value.reviewDate)) ||
    !text(value.createdAt, 40) ||
    !Number.isFinite(Date.parse(value.createdAt)) ||
    !text(value.updatedAt, 40) ||
    !Number.isFinite(Date.parse(value.updatedAt)) ||
    (value.status !== 'open' && value.status !== 'reviewed') ||
    !Array.isArray(value.options) ||
    value.options.length < 2 ||
    value.options.length > 6 ||
    !value.options.every(
      (option) => object(option) && text(option.name, 160) && text(option.benefits) && text(option.costs),
    ) ||
    (value.toolId !== undefined && !text(value.toolId, 100))
  )
    return;
  let linkedRecord: DecisionNote['linkedRecord'];
  if (value.linkedRecord !== undefined) {
    const linked = value.linkedRecord;
    if (!object(linked) || !text(linked.id, 200) || !text(linked.title, 200) || !text(linked.tool, 100))
      return;
    linkedRecord = { id: linked.id, title: linked.title, tool: linked.tool };
  }
  return {
    id: value.id,
    title: value.title,
    facts: value.facts,
    unknowns: value.unknowns,
    priorities: value.priorities,
    nextAction: value.nextAction,
    reviewNotes: value.reviewNotes,
    reviewDate: value.reviewDate,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    options: value.options.map((option) => ({
      name: option.name,
      benefits: option.benefits,
      costs: option.costs,
    })),
    ...(value.toolId === undefined ? {} : { toolId: value.toolId }),
    ...(linkedRecord ? { linkedRecord } : {}),
  };
}
export function parseDecisions(raw: string | null): DecisionNote[] {
  if (!raw || raw.length > DECISION_STORE_MAX) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value
      .map((item) => parseDecision(item))
      .filter((item): item is DecisionNote => Boolean(item))
      .slice(0, DECISION_LIMIT);
  } catch {
    return [];
  }
}
export function decisionStoreNeedsRecovery(raw: string | null): boolean {
  if (raw === null) return false;
  if (raw.length > DECISION_STORE_MAX) return true;
  try {
    const values: unknown = JSON.parse(raw);
    return (
      !Array.isArray(values) ||
      values.length > DECISION_LIMIT ||
      values.some((value) => !parseDecision(value)) ||
      new Set(values.map((value) => value.id)).size !== values.length
    );
  } catch {
    return true;
  }
}
// parseDecision emits keys in a stable order regardless of how a note was originally serialized.
export function decisionVersion(note?: DecisionNote): string | null {
  return note ? snapshotKey(JSON.stringify(parseDecision(note))) : null;
}

export function parseDecisionDraft(raw: string) {
  if (raw.length >= DECISION_DRAFT_MAX) throw new Error('手记草稿过大。');
  const value = JSON.parse(raw);
  const note = parseDecision(value, true);
  if (!note) throw new Error('无法读取手记草稿。');
  const base: unknown = value.baseVersion;
  if (
    base !== undefined &&
    base !== null &&
    base !== 'unknown' &&
    (typeof base !== 'string' || !/^[a-f0-9]{16}$/.test(base))
  )
    throw new Error('无法识别手记草稿的原始版本。');
  return { note, baseVersion: base };
}

export function createDecision(toolId?: string, record?: SavedRecord): DecisionNote {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: '',
    facts: '',
    unknowns: '',
    priorities: '',
    options: [
      { name: '', benefits: '', costs: '' },
      { name: '', benefits: '', costs: '' },
    ],
    nextAction: '',
    reviewDate: '',
    status: 'open',
    reviewNotes: '',
    createdAt: now,
    updatedAt: now,
    ...(toolId ? { toolId } : {}),
    ...(record ? { linkedRecord: { id: record.id, title: record.title, tool: record.tool } } : {}),
  };
}
export function decisionChecklist(note: DecisionNote) {
  return [
    { label: '写清需要决定的问题', done: Boolean(note.title.trim()) },
    { label: '记录事实与出处', done: Boolean(note.facts.trim()) },
    { label: '列出仍需核实的信息', done: Boolean(note.unknowns.trim()) },
    { label: '说明自己看重的条件', done: Boolean(note.priorities.trim()) },
    {
      label: '为至少两个方案补充名称、收益与代价',
      done: note.options.every((o) => Boolean(o.name.trim() && o.benefits.trim() && o.costs.trim())),
    },
    { label: '安排下一步行动与复盘日期', done: Boolean(note.nextAction.trim() && note.reviewDate) },
  ];
}
