import { dateInDailyZone } from '../engine/daily';
import {
  DAILY_DRAFT_KEY,
  DAILY_ENTRIES_KEY,
  DAILY_PROFILE_KEY,
  parseDailyEntries,
  parseDailyProfile,
} from './daily';
import {
  DECISION_DRAFT_KEY,
  DECISION_KEY,
  DECISION_RECOVERY_KEY,
  DECISION_STORE_MAX,
  decisionStoreNeedsRecovery,
  parseDecision,
  type DecisionNote,
} from './decisions';
import { FEEDBACK_KEY, parseFeedback } from './month-review';
import { PROFILE_KEY, parseProfiles } from './profiles';
import { planRecordImport, sameSnapshot } from './record-transfer';
import { BOOKMARK_KEY, parseBookmarks, parseRecords, STORAGE_KEY } from './storage';

// Version 1 is a compact JSON envelope. Untrusted input never selects a cipher or work factor.
const header = {
  format: 'ArcanaVerse-Vault',
  version: 1,
  cipher: 'AES-256-GCM',
  kdf: 'PBKDF2-SHA256',
  iterations: 600_000,
} as const;
const encoder = new TextEncoder();
const additionalData = encoder.encode(JSON.stringify(header));
const PLAIN_LIMIT = 16_000_000;
export const VAULT_FILE_LIMIT = 24_000_000;
const labels = {
  [STORAGE_KEY]: '探索记录',
  [BOOKMARK_KEY]: '知识收藏',
  [DAILY_ENTRIES_KEY]: '今日记录',
  [DAILY_DRAFT_KEY]: '今日草稿',
  [DAILY_PROFILE_KEY]: '旧版生日资料',
  [DECISION_KEY]: '决策手记',
  [DECISION_DRAFT_KEY]: '手记草稿',
  [DECISION_RECOVERY_KEY]: '手记原始副本',
  [PROFILE_KEY]: '个人档案',
  [FEEDBACK_KEY]: '复盘反馈',
};
type Key = keyof typeof labels;
const keys = Object.keys(labels) as Key[];
type Snapshot = Record<Key, string | null>;
type LocalStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Counts = { added: number; duplicates: number; conflicts: number };
export type VaultPreview = Counts & {
  createdAt: string;
  items: (Counts & { label: string })[];
  restore: () => void;
};

function localStore(): LocalStore {
  try {
    return window.localStorage;
  } catch {
    throw new Error('无法读取本机数据，请检查浏览器的存储权限。');
  }
}

function readSnapshot(storage: LocalStore): Snapshot {
  try {
    return Object.fromEntries(keys.map((key) => [key, storage.getItem(key)])) as Snapshot;
  } catch {
    throw new Error('无法读取本机数据，请检查浏览器的存储权限。');
  }
}

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('格式无效');
}

function decisions(raw: string | null): DecisionNote[] {
  if (raw === null) return [];
  // The editor's tolerant reader can discard invalid items. Validate the entire array first.
  check(!decisionStoreNeedsRecovery(raw));
  const notes: DecisionNote[] = JSON.parse(raw);
  check(new Set(notes.map((note) => note.id)).size === notes.length);
  return notes;
}

function days(raw: string | null) {
  const parsed = parseDailyEntries(raw);
  // Keep original snapshots and any historical metadata when adding other dates.
  return raw === null ? parsed : (JSON.parse(raw) as typeof parsed);
}

// One parser per store, shared by inventory, export, preview and the final merged snapshot.
const readers = {
  [STORAGE_KEY]: (raw: string | null) => {
    const result = parseRecords(raw);
    check(result.status === 'ok');
    return result.records;
  },
  [BOOKMARK_KEY]: parseBookmarks,
  [DAILY_ENTRIES_KEY]: days,
  [DAILY_DRAFT_KEY]: days,
  [DAILY_PROFILE_KEY]: (raw: string | null) => {
    if (raw === null) return null;
    const date = parseDailyProfile(raw);
    check(date && date <= dateInDailyZone());
    return date;
  },
  [DECISION_KEY]: decisions,
  [DECISION_DRAFT_KEY]: (raw: string | null) => {
    if (raw === null) return null;
    check(raw.length < 200_000);
    const draft = parseDecision(JSON.parse(raw), true);
    check(draft);
    return draft;
  },
  // This slot intentionally preserves a damaged original, never live decision data.
  [DECISION_RECOVERY_KEY]: (raw: string | null) => {
    check(raw === null || raw.length <= DECISION_STORE_MAX);
    return raw;
  },
  [PROFILE_KEY]: parseProfiles,
  [FEEDBACK_KEY]: parseFeedback,
} satisfies Record<Key, (raw: string | null) => unknown>;

function validate(stores: Snapshot, source: '本机' | '备份' | '合并后') {
  function read<K extends Key>(key: K) {
    try {
      return readers[key](stores[key]) as ReturnType<(typeof readers)[K]>;
    } catch {
      throw new Error(
        `${source}的「${labels[key]}」格式损坏或超出上限，已停止操作。请先检查并保留原始数据。`,
      );
    }
  }
  return {
    records: read(STORAGE_KEY),
    bookmarks: read(BOOKMARK_KEY),
    entries: read(DAILY_ENTRIES_KEY),
    drafts: read(DAILY_DRAFT_KEY),
    birthDate: read(DAILY_PROFILE_KEY),
    decisions: read(DECISION_KEY),
    decisionDraft: read(DECISION_DRAFT_KEY),
    recovery: read(DECISION_RECOVERY_KEY),
    profiles: read(PROFILE_KEY),
    feedback: read(FEEDBACK_KEY),
  };
}

export type InventoryItem = { key: Key; label: string; count: number | null };
type Inventory = { status: 'ok'; items: InventoryItem[] } | { status: 'unavailable' };

/** A damaged store cannot provide a count. Keep inspecting the other independent stores. */
export function inspectVault(storage?: LocalStore): Inventory {
  let snapshot: Snapshot;
  try {
    snapshot = readSnapshot(storage ?? localStore());
  } catch {
    return { status: 'unavailable' };
  }
  const items: InventoryItem[] = [];
  for (const key of keys) {
    const label = labels[key];
    try {
      const value = readers[key](snapshot[key]);
      if (value && typeof value === 'object' && 'profiles' in value) {
        items.push({ key, label, count: value.profiles.length });
        items.push({
          key,
          label: '人生事件',
          count: value.profiles.reduce((n, p) => n + p.events.length, 0),
        });
      } else {
        items.push({ key, label, count: Array.isArray(value) ? value.length : Number(value !== null) });
      }
    } catch {
      items.push({ key, label, count: null });
    }
  }
  return { status: 'ok', items };
}

/** Never expose a healthy collection through a stale recovery button. */
export function readDamagedStore(key: Key, storage = localStore()) {
  check(Object.hasOwn(readers, key));
  const raw = storage.getItem(key);
  try {
    readers[key](raw);
  } catch {
    return { key, raw };
  }
  throw new Error('这项数据已恢复正常，请重新检查清单。');
}

function verifyPassword(password: string) {
  if (!globalThis.crypto?.subtle)
    throw new Error('当前环境不支持本机加密，请使用支持 Web Crypto 的安全页面。');
  if (
    password.length > 512 ||
    !password.trim() ||
    /[\uD800-\uDFFF]/u.test(password) ||
    [...password].length < 8 ||
    [...password].length > 256
  )
    throw new Error('备份密码需要 8 至 256 个字符，不能全为空格。');
}

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>, usage: 'encrypt' | 'decrypt') {
  const bytes = encoder.encode(password);
  try {
    const base = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveKey']);
    return await crypto.subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: header.iterations },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      [usage],
    );
  } catch {
    throw new Error('无法使用本机加密功能，请检查浏览器支持情况。');
  } finally {
    bytes.fill(0);
  }
}

function base64(bytes: Uint8Array) {
  // Encode complete triples in small chunks to stay below the JS function argument limit.
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 24576)
    chunks.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24576))));
  return chunks.join('');
}

function decode(text: string) {
  const binary = atob(text);
  check(btoa(binary) === text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function parseEnvelope(text: string) {
  if (text.length > VAULT_FILE_LIMIT) throw new Error('备份文件过大，请选择 24 MB 以内的文件。');
  try {
    const { salt, iv, ciphertext } = JSON.parse(text);
    check(typeof salt === 'string' && salt.length === 24 && typeof iv === 'string' && iv.length === 16);
    check(typeof ciphertext === 'string' && ciphertext.length <= Math.ceil((PLAIN_LIMIT + 16) / 3) * 4);
    // Exact serialization also rules out duplicate fields and ambiguous encodings.
    check(JSON.stringify({ ...header, salt, iv, ciphertext }) === text);
    const saltBytes = decode(salt),
      ivBytes = decode(iv),
      encrypted = decode(ciphertext);
    check(
      saltBytes.length === 16 &&
        ivBytes.length === 12 &&
        encrypted.length > 16 &&
        encrypted.length <= PLAIN_LIMIT + 16,
    );
    return { salt: saltBytes, iv: ivBytes, encrypted };
  } catch {
    throw new Error('无法识别备份格式或版本。请选择本页导出的完整加密文件。');
  }
}

function parsePayload(plaintext: Uint8Array) {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(plaintext);
    const { createdAt, stores } = JSON.parse(text);
    check(
      typeof createdAt === 'string' &&
        createdAt.length === 24 &&
        new Date(createdAt).toISOString() === createdAt,
    );
    check(
      stores &&
        typeof stores === 'object' &&
        !Array.isArray(stores) &&
        Object.keys(stores).length === keys.length,
    );
    for (const key of keys)
      check(Object.hasOwn(stores, key) && (stores[key] === null || typeof stores[key] === 'string'));
    check(JSON.stringify({ createdAt, stores }) === text);
    return { createdAt, stores: stores as Snapshot };
  } catch {
    throw new Error('备份内容不完整或含有无法识别的数据，已停止恢复。');
  } finally {
    plaintext.fill(0);
  }
}

export async function exportVault(password: string, storage = localStore()): Promise<string> {
  verifyPassword(password);
  const stores = readSnapshot(storage);
  validate(stores, '本机');
  const text = JSON.stringify({ createdAt: new Date().toISOString(), stores });
  const tooLarge = '本机数据超过 16 MB 备份上限，请先分项导出留存。';
  if (text.length > PLAIN_LIMIT) throw new Error(tooLarge);
  const plaintext = encoder.encode(text);
  try {
    if (plaintext.length > PLAIN_LIMIT) throw new Error(tooLarge);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt, 'encrypt');
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData, tagLength: 128 },
      key,
      plaintext,
    );
    return JSON.stringify({
      ...header,
      salt: base64(salt),
      iv: base64(iv),
      ciphertext: base64(new Uint8Array(encrypted)),
    });
  } finally {
    plaintext.fill(0);
  }
}

const counts = (): Counts => ({ added: 0, duplicates: 0, conflicts: 0 });

function appendMissing<T>(local: T[], incoming: T[], identify: (item: T) => string, stats: Counts): T[] {
  const byId = new Map(local.map((value) => [identify(value), value]));
  const result = [...local];
  for (const item of incoming) {
    const match = byId.get(identify(item));
    if (match === undefined) {
      result.push(item);
      stats.added++;
    } else if (sameSnapshot(match, item)) stats.duplicates++;
    else stats.conflicts++;
  }
  return result;
}

function planMerge(before: Snapshot, incoming: Snapshot) {
  const local = validate(before, '本机');
  const backup = validate(incoming, '备份');
  const after = { ...before };
  const items: VaultPreview['items'] = [];
  function row(label: string) {
    const item = { label, ...counts() };
    items.push(item);
    return item;
  }
  function collection<T>(key: Key, current: T[], entries: T[], identify: (item: T) => string) {
    const stats = row(labels[key]);
    const merged = appendMissing(current, entries, identify, stats);
    if (stats.added) after[key] = before[key] === null ? incoming[key] : JSON.stringify(merged);
  }
  function single(key: Key, current: unknown, entry: unknown) {
    const stats = row(labels[key]);
    if (incoming[key] === null) return;
    if (before[key] === null) {
      after[key] = incoming[key];
      stats.added++;
    } else if (sameSnapshot(current, entry)) stats.duplicates++;
    else stats.conflicts++;
  }

  const { records, added, duplicates, conflicts } = planRecordImport(local.records, backup.records);
  items.push({ label: labels[STORAGE_KEY], added, duplicates, conflicts });
  if (added)
    after[STORAGE_KEY] = before[STORAGE_KEY] === null ? incoming[STORAGE_KEY] : JSON.stringify(records);
  collection(BOOKMARK_KEY, local.bookmarks, backup.bookmarks, (id) => id);
  collection(DAILY_ENTRIES_KEY, local.entries, backup.entries, (entry) => entry.date);
  collection(DAILY_DRAFT_KEY, local.drafts, backup.drafts, (entry) => entry.date);
  single(DAILY_PROFILE_KEY, local.birthDate, backup.birthDate);
  collection(DECISION_KEY, local.decisions, backup.decisions, (note) => note.id);
  single(DECISION_DRAFT_KEY, local.decisionDraft, backup.decisionDraft);
  single(DECISION_RECOVERY_KEY, local.recovery, backup.recovery);

  const profileStats = row(labels[PROFILE_KEY]),
    eventStats = row('人生事件');
  const profiles = [...local.profiles.profiles];
  for (const profile of backup.profiles.profiles) {
    const index = profiles.findIndex((p) => p.id === profile.id);
    if (index < 0) {
      profiles.push(profile);
      profileStats.added++;
      eventStats.added += profile.events.length;
      continue;
    }
    const current = profiles[index];
    const { events, ...fields } = current;
    const { events: incomingEvents, ...incomingFields } = profile;
    if (sameSnapshot(fields, incomingFields)) profileStats.duplicates++;
    else profileStats.conflicts++;
    profiles[index] = {
      ...current,
      events: appendMissing(events, incomingEvents, (item) => item.id, eventStats),
    };
  }
  if (profileStats.added || eventStats.added) {
    const activeId = local.profiles.activeId || backup.profiles.activeId;
    after[PROFILE_KEY] =
      before[PROFILE_KEY] === null
        ? incoming[PROFILE_KEY]
        : JSON.stringify({ ...local.profiles, profiles, activeId });
  }
  // A record ID can collide across devices. Only attach its feedback to the same snapshot.
  // Daily feedback already carries a reading key and stays detached if that key changes.
  const feedbackStats = row(labels[FEEDBACK_KEY]);
  const existing = new Map(local.records.map((record) => [record.id, record]));
  const sources = new Map(backup.records.map((record) => [record.id, record]));
  const eligible = backup.feedback.filter(({ target }) => {
    if (!target.startsWith('record:')) return true;
    const id = target.slice('record:'.length);
    if (!existing.has(id) || sameSnapshot(existing.get(id), sources.get(id))) return true;
    feedbackStats.conflicts++;
    return false;
  });
  const feedback = appendMissing(local.feedback, eligible, (item) => item.target, feedbackStats);
  if (feedbackStats.added)
    after[FEEDBACK_KEY] =
      before[FEEDBACK_KEY] === null && eligible.length === backup.feedback.length
        ? incoming[FEEDBACK_KEY]
        : JSON.stringify(feedback);

  // Check final collection sizes and nested limits with the same parsers as the app, before any write.
  validate(after, '合并后');
  const total = counts();
  for (const item of items) {
    total.added += item.added;
    total.duplicates += item.duplicates;
    total.conflicts += item.conflicts;
  }
  return { after, items, ...total };
}

function rollback(storage: LocalStore, attempted: Key[], before: Snapshot, after: Snapshot) {
  let complete = true;
  for (const key of attempted.reverse()) {
    try {
      const current = storage.getItem(key);
      const original = before[key];
      if (current === original) continue;
      // Do not clobber another tab's later change while unwinding this restore.
      if (current !== after[key]) {
        complete = false;
        continue;
      }
      if (original === null) storage.removeItem(key);
      else storage.setItem(key, original);
      if (storage.getItem(key) !== original) complete = false;
    } catch {
      complete = false;
    }
  }
  return complete;
}

function commit(storage: LocalStore, before: Snapshot, after: Snapshot) {
  const current = readSnapshot(storage);
  const changed = new Error('本机数据已发生变化，请重新预览后再确认。');
  if (keys.some((key) => current[key] !== before[key])) throw changed;
  const attempted: Key[] = [];
  try {
    for (const key of keys) {
      const value = after[key];
      if (value === before[key] || value === null) continue;
      if (storage.getItem(key) !== before[key]) throw changed;
      attempted.push(key);
      storage.setItem(key, value);
      if (storage.getItem(key) !== value) throw new Error();
    }
    if (keys.some((key) => storage.getItem(key) !== after[key])) throw changed;
  } catch (error) {
    if (!rollback(storage, attempted, before, after))
      throw new Error('恢复中断，未能完全撤回写入。部分数据可能已更改，请保留备份并逐项核对本机数据。');
    if (error === changed) throw changed;
    throw new Error('恢复未完成，已撤回本次写入。请检查浏览器存储权限和可用空间，再重新预览。');
  }
  if (attempted.length && typeof window !== 'undefined')
    window.dispatchEvent(new Event('arcanaverse:restored'));
}

/** The UI receives counts and a single-use confirmation, never a mutable list of keys to write. */
export async function previewVault(
  text: string,
  password: string,
  storage = localStore(),
): Promise<VaultPreview> {
  verifyPassword(password);
  const { salt, iv, encrypted } = parseEnvelope(text);
  const key = await deriveKey(password, salt, 'decrypt');
  let plaintext: ArrayBuffer;
  try {
    plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData, tagLength: 128 },
      key,
      encrypted,
    );
  } catch {
    throw new Error('密码不正确或备份文件已损坏，请核对密码和文件。');
  }
  const { stores, createdAt } = parsePayload(new Uint8Array(plaintext));
  const before = readSnapshot(storage);
  const { after, ...summary } = planMerge(before, stores);
  let used = false;
  return {
    createdAt,
    ...summary,
    restore() {
      if (used) throw new Error('本次预览已失效，请重新预览。');
      used = true;
      commit(storage, before, after);
    },
  };
}
