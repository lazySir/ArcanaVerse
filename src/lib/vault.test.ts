import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { DAILY_DRAFT_KEY, DAILY_ENTRIES_KEY, DAILY_PROFILE_KEY, emptyDay } from './daily';
import { createDecision, DECISION_DRAFT_KEY, DECISION_KEY, DECISION_RECOVERY_KEY } from './decisions';
import { FEEDBACK_KEY } from './month-review';
import { PROFILE_KEY } from './profiles';
import { BOOKMARK_KEY, STORAGE_KEY } from './storage';
import { exportVault, previewVault, inspectVault, VAULT_FILE_LIMIT } from './vault';

const password = '本机测试 🔐 keep these spaces ';
const stamp = '2026-01-01T00:00:00.000Z';
const record = { id: 'r1', title: '探索快照', tool: 'tarot', createdAt: stamp, data: { text: '原文' } };
const day = { ...emptyDay('2026-01-01'), action: '散步', updatedAt: stamp };
const note = { ...createDecision(), id: 'n1', title: '搬家', createdAt: stamp, updatedAt: stamp };
const event = { id: 'life', date: '2020-04-03', title: '毕业' };
const profile = {
  id: 'one',
  name: '一',
  tag: '自己',
  date: '2000-01-01',
  time: '10:00',
  gender: 'male',
  daySect: 2,
  luckSect: 2,
  timeZone: 'Asia/Shanghai',
  longitude: 120,
  latitude: 30,
  clockBasis: 'utc8',
  disambiguation: 'reject',
  city: '杭州',
  events: [event],
};
const feedback = {
  target: 'record:r1',
  rating: 'helpful',
  followUp: '已核实',
  actionDone: true,
  updatedAt: stamp,
};
const stores = {
  [STORAGE_KEY]: JSON.stringify([record]),
  [BOOKMARK_KEY]: JSON.stringify(['tarot', 'bazi']),
  [DAILY_ENTRIES_KEY]: JSON.stringify([day]),
  [DAILY_DRAFT_KEY]: JSON.stringify([{ ...day, date: '2026-01-02' }]),
  [DAILY_PROFILE_KEY]: JSON.stringify({ birthDate: '2000-01-01' }),
  [DECISION_KEY]: JSON.stringify([note]),
  [DECISION_DRAFT_KEY]: JSON.stringify({ ...note, id: 'draft', title: '' }),
  [DECISION_RECOVERY_KEY]: '{此处保留损坏手记的原文',
  [PROFILE_KEY]: JSON.stringify({ profiles: [profile], activeId: 'one' }),
  [FEEDBACK_KEY]: JSON.stringify([feedback]),
};

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      data.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      data.delete(key);
    }),
  };
}

let file: string;
beforeAll(async () => {
  const source = memory({ ...stores, 'arcanaverse.unknown': '未授权', other: 'private' });
  file = await exportVault(password, source);
  expect(new Set(source.getItem.mock.calls.flat())).toEqual(new Set(Object.keys(stores)));
  expect(source.setItem).not.toHaveBeenCalled();
});
afterEach(() => vi.unstubAllGlobals());

describe('encrypted local vault', () => {
  it('uses fresh salt and IV, previews counts only and signals once after all stores are restored', async () => {
    const second = JSON.parse(await exportVault(password, memory(stores)));
    const first = JSON.parse(file);
    expect(first).toMatchObject({
      version: 1,
      cipher: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: 600_000,
    });
    expect(atob(first.salt)).toHaveLength(16);
    expect(atob(first.iv)).toHaveLength(12);
    for (const field of ['iv', 'salt', 'ciphertext']) expect(first[field]).not.toBe(second[field]);
    const dest = memory({ other: 'untouched' });
    const dispatchEvent = vi.fn(() => true);
    vi.stubGlobal('window', { dispatchEvent });
    const preview = await previewVault(file, password, dest);
    for (const text of [
      password,
      record.title,
      day.action,
      event.title,
      profile.city,
      feedback.followUp,
      '未授权',
    ]) {
      expect(file).not.toContain(text);
      expect(JSON.stringify(preview)).not.toContain(text);
    }
    expect(preview).toMatchObject({ added: 12, conflicts: 0, duplicates: 0 });
    expect(preview.items).toContainEqual(expect.objectContaining({ label: '人生事件', added: 1 }));
    expect(dest.setItem).not.toHaveBeenCalled();
    expect(dispatchEvent).not.toHaveBeenCalled();
    preview.restore();
    expect(Object.fromEntries(dest.data)).toEqual({ ...stores, other: 'untouched' });
    expect(dispatchEvent).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: 'arcanaverse:restored' }),
    );
    expect(() => preview.restore()).toThrow();
    dest.setItem.mockClear();
    const again = await previewVault(file, password, dest);
    expect(again).toMatchObject({ added: 0, duplicates: 12, conflicts: 0 });
    again.restore();
    expect(dest.setItem).not.toHaveBeenCalled();
    expect(dispatchEvent).toHaveBeenCalledTimes(1);
  });

  it('fails closed on wrong passwords, tampering, unusable passwords and unavailable crypto', async () => {
    const dest = memory();
    await expect(previewVault(file, password.trim(), dest)).rejects.toThrow(/密码.*损坏/);
    const envelope = JSON.parse(file);
    envelope.ciphertext = (envelope.ciphertext.startsWith('A') ? 'B' : 'A') + envelope.ciphertext.slice(1);
    await expect(previewVault(JSON.stringify(envelope), password, dest)).rejects.toThrow(/密码.*损坏/);
    for (const invalid of ['', '短', ' '.repeat(16), 'a'.repeat(257)])
      await expect(exportVault(invalid, dest)).rejects.toThrow(/密码/);
    vi.stubGlobal('crypto', undefined);
    await expect(exportVault(password, dest)).rejects.toThrow(/加密/);
    await expect(previewVault(file, password, dest)).rejects.toThrow(/加密/);
    expect(dest.setItem).not.toHaveBeenCalled();
  });

  it('rejects invalid envelopes and oversized files before any key derivation or local reads', async () => {
    const dest = memory();
    const derive = vi.spyOn(crypto.subtle, 'deriveKey');
    try {
      const base = JSON.parse(file);
      for (const patch of [
        { format: 'other' },
        { version: 2 },
        { cipher: 'AES-CBC' },
        { kdf: 'other' },
        { iterations: 1 },
        { iterations: 1e10 },
        { salt: 'AAAA' },
        { iv: '!!!!' },
        { ciphertext: 'AAAA' },
        { ciphertext: base.ciphertext + ' ' },
        { extra: true },
        { ciphertext: null },
      ])
        await expect(previewVault(JSON.stringify({ ...base, ...patch }), password, dest)).rejects.toThrow();
      for (const text of ['{', 'null', '[]', JSON.stringify(stores), '{"version":1,' + file.slice(1)])
        await expect(previewVault(text, password, dest)).rejects.toThrow();
      await expect(previewVault(' '.repeat(VAULT_FILE_LIMIT + 1), password, dest)).rejects.toThrow(
        /上限|过大/,
      );
      expect(derive).not.toHaveBeenCalled();
      expect(dest.getItem).not.toHaveBeenCalled();
    } finally {
      derive.mockRestore();
    }
  });
});

describe('local-first restore', () => {
  it('adds missing IDs, dates, bookmarks and events while preserving conflicts and active selection', async () => {
    const localRecord = { ...record, title: '本机版本' };
    const localDay = { ...day, action: '早睡' };
    const localProfile = { ...profile, name: '本机', events: [{ ...event, id: 'before' }] };
    const active = { ...profile, id: 'active', events: [] };
    const dest = memory({
      [STORAGE_KEY]: JSON.stringify([localRecord]),
      [BOOKMARK_KEY]: '["bazi","ziwei"]',
      [DAILY_ENTRIES_KEY]: JSON.stringify([localDay]),
      [DAILY_DRAFT_KEY]: JSON.stringify([day]),
      [DAILY_PROFILE_KEY]: '{"birthDate":"1990-11-30"}',
      [DECISION_KEY]: JSON.stringify([{ ...note, id: 'n2' }]),
      [DECISION_DRAFT_KEY]: JSON.stringify(note),
      [DECISION_RECOVERY_KEY]: '本机恢复副本',
      [PROFILE_KEY]: JSON.stringify({ profiles: [active, localProfile], activeId: 'active' }),
      [FEEDBACK_KEY]: JSON.stringify([{ ...feedback, followUp: '本机反馈' }]),
    });
    const before = new Map(dest.data);
    const plan = await previewVault(file, password, dest);
    expect(plan).toMatchObject({ added: 4, conflicts: 7, duplicates: 1 });
    expect(dest.data).toEqual(before);
    plan.restore();
    expect(JSON.parse(dest.data.get(BOOKMARK_KEY)!)).toEqual(['bazi', 'ziwei', 'tarot']);
    expect(JSON.parse(dest.data.get(PROFILE_KEY)!)).toEqual({
      activeId: 'active',
      profiles: [active, { ...localProfile, events: [...localProfile.events, event] }],
    });
    expect(JSON.parse(dest.data.get(DAILY_DRAFT_KEY)!)).toHaveLength(2);
    expect(JSON.parse(dest.data.get(DECISION_KEY)!)).toHaveLength(2);
    for (const key of [
      STORAGE_KEY,
      DAILY_ENTRIES_KEY,
      DAILY_PROFILE_KEY,
      DECISION_DRAFT_KEY,
      DECISION_RECOVERY_KEY,
      FEEDBACK_KEY,
    ])
      expect(dest.data.get(key)).toBe(before.get(key));
    expect(dest.setItem).toHaveBeenCalledTimes(4);
  });

  it('accepts missing stores but never substitutes empty arrays for damaged stores, even outside the merge', async () => {
    const onlyBookmarks = await exportVault(password, memory({ [BOOKMARK_KEY]: '["tarot"]' }));
    const dest = memory();
    const plan = await previewVault(onlyBookmarks, password, dest);
    plan.restore();
    expect(Object.fromEntries(dest.data)).toEqual({ [BOOKMARK_KEY]: '["tarot"]' });
    for (const [key, raw] of [
      [STORAGE_KEY, JSON.stringify([record, {}])],
      [BOOKMARK_KEY, '["bazi",1]'],
      [BOOKMARK_KEY, '["a","a"]'],
      [DAILY_ENTRIES_KEY, ''],
      [DAILY_DRAFT_KEY, '[null]'],
      [DAILY_PROFILE_KEY, '{}'],
      [DECISION_KEY, JSON.stringify([note, {}])],
      [DECISION_KEY, JSON.stringify([note, note])],
      [DECISION_DRAFT_KEY, 'null'],
      [DECISION_DRAFT_KEY, JSON.stringify({ ...note, baseVersion: false })],
      [DAILY_DRAFT_KEY, JSON.stringify([{ ...day, baseVersion: 42 }])],
      [PROFILE_KEY, '{'],
      [FEEDBACK_KEY, '[{}]'],
    ]) {
      const damaged = memory({ [key]: raw });
      await expect(exportVault(password, damaged)).rejects.toThrow(/本机/);
    }
    const damaged = memory({ [DECISION_KEY]: JSON.stringify([note, {}]) });
    await expect(previewVault(onlyBookmarks, password, damaged)).rejects.toThrow(/本机/);
    expect(damaged.setItem).not.toHaveBeenCalled();
    damaged.getItem.mockImplementation(() => {
      throw Error('blocked');
    });
    await expect(exportVault(password, damaged)).rejects.toThrow(/读取/);
    await expect(previewVault(file, password, damaged)).rejects.toThrow(/读取/);
  });

  it('refuses overflow in the merged stores before writing anything', async () => {
    const profiles = Array.from({ length: 30 }, (_, i) => ({ ...profile, id: `p${i}` }));
    const events = Array.from({ length: 120 }, (_, i) => ({ ...event, id: `e${i}` }));
    const fullStores: Record<string, string>[] = [
      { [STORAGE_KEY]: JSON.stringify(Array.from({ length: 200 }, (_, i) => ({ ...record, id: `s${i}` }))) },
      { [DECISION_KEY]: JSON.stringify(Array.from({ length: 100 }, (_, i) => ({ ...note, id: `d${i}` }))) },
      { [PROFILE_KEY]: JSON.stringify({ profiles, activeId: 'p0' }) },
      { [PROFILE_KEY]: JSON.stringify({ profiles: [{ ...profile, events }], activeId: 'one' }) },
    ];
    for (const full of fullStores) {
      const dest = memory(full);
      await expect(previewVault(file, password, dest)).rejects.toThrow(/合并|上限/);
      expect(dest.setItem).not.toHaveBeenCalled();
    }
  });

  it('checks all original bytes again, including a store with no planned change', async () => {
    const dest = memory({ [FEEDBACK_KEY]: stores[FEEDBACK_KEY] });
    const plan = await previewVault(file, password, dest);
    dest.data.set(FEEDBACK_KEY, '[]');
    expect(() => plan.restore()).toThrow(/变化|重新预览/);
    expect(dest.setItem).not.toHaveBeenCalled();
    const next = await previewVault(file, password, dest);
    dest.data.set(DECISION_KEY, '{broken');
    expect(() => next.restore()).toThrow();
    expect(dest.setItem).not.toHaveBeenCalled();
  });

  it('rolls back both existing and absent keys on quota failure without a success event', async () => {
    const dest = memory({ [STORAGE_KEY]: ' [ ] ', other: 'keep' });
    const original = new Map(dest.data);
    const dispatchEvent = vi.fn();
    vi.stubGlobal('window', { dispatchEvent });
    const plan = await previewVault(file, password, dest);
    let writes = 0;
    dest.setItem.mockImplementation((key, raw) => {
      if (++writes === 4) throw new DOMException('quota', 'QuotaExceededError');
      dest.data.set(key, raw);
    });
    expect(() => plan.restore()).toThrow(/空间|容量/);
    expect(dest.data).toEqual(original);
    expect(dispatchEvent).not.toHaveBeenCalled();
  });

  it('does not overwrite concurrent changes and reports incomplete rollback or ignored writes', async () => {
    const dest = memory();
    const plan = await previewVault(file, password, dest);
    dest.setItem.mockImplementationOnce((key) => {
      dest.data.set(key, 'changed by another tab');
      dest.data.set(FEEDBACK_KEY, '[]');
    });
    expect(() => plan.restore()).toThrow(/核对|回退|回滚/);
    expect([...dest.data.values()]).toContain('changed by another tab');
    expect(dest.data.get(FEEDBACK_KEY)).toBe('[]');
    const blocked = memory();
    const another = await previewVault(file, password, blocked);
    blocked.setItem.mockImplementationOnce(() => {});
    expect(() => another.restore()).toThrow();
    expect(blocked.data.size).toBe(0);
  });
});

it('rejects even authenticated partial, malformed or unlisted data as a unit', async () => {
  const { salt: _salt, iv: _iv, ciphertext: _ciphertext, ...header } = JSON.parse(file);
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const base = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 600_000, salt },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  );
  const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
  const dest = memory({ other: 'keep' });
  for (const patch of [
    { other: 'unlisted' },
    { [PROFILE_KEY]: undefined },
    { [BOOKMARK_KEY]: ['tarot'] },
    { [DECISION_KEY]: JSON.stringify([note, {}]) },
    { [FEEDBACK_KEY]: '[{}]' },
  ]) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = JSON.stringify({ createdAt: stamp, stores: { ...stores, ...patch } });
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', additionalData: encoder.encode(JSON.stringify(header)), iv },
      key,
      encoder.encode(plaintext),
    );
    const text = JSON.stringify({
      ...header,
      salt: base64(salt),
      iv: base64(iv),
      ciphertext: base64(new Uint8Array(ciphertext)),
    });
    await expect(previewVault(text, password, dest)).rejects.toThrow(/备份/);
  }
  expect(dest.setItem).not.toHaveBeenCalled();
  expect(dest.data).toEqual(new Map([['other', 'keep']]));
});

describe('backup inventory', () => {
  it('reports the same counts as a clean restore without including private values', async () => {
    const source = memory({ ...stores, other: 'not part of the vault' });
    const inventory = inspectVault(source);
    expect(inventory.status).toBe('ok');
    if (inventory.status !== 'ok') throw Error('No inventory');
    const plan = await previewVault(file, password, memory());
    expect(inventory.items).toHaveLength(11);
    expect(inventory.items.map(({ label, count }) => ({ label, count }))).toEqual(
      plan.items.map(({ label, added }) => ({ label, count: added })),
    );
    expect(new Set(source.getItem.mock.calls.flat())).toEqual(new Set(Object.keys(stores)));
    for (const value of [
      record.title,
      day.action,
      event.title,
      feedback.followUp,
      profile.city,
      'not part of the vault',
    ])
      expect(JSON.stringify(inventory)).not.toContain(value);
    expect(source.setItem).not.toHaveBeenCalled();
  });
  it('lists every broken area while keeping independent counts and never treating the damage as empty', () => {
    const source = memory({
      ...stores,
      [BOOKMARK_KEY]: '["a",null]',
      [PROFILE_KEY]: '{broken',
      [DAILY_ENTRIES_KEY]: '',
    });
    const inventory = inspectVault(source);
    expect(inventory.status).toBe('ok');
    if (inventory.status !== 'ok') throw Error('No inventory');
    expect(inventory.items.filter((row) => row.count === null).map((item) => item.label)).toEqual([
      '知识收藏',
      '今日记录',
      '个人档案',
    ]);
    expect(inventory.items).toContainEqual(expect.objectContaining({ label: '探索记录', count: 1 }));
    expect(inventory.items.some((item) => item.label === '人生事件')).toBe(false);
    expect(JSON.stringify(inventory)).not.toContain('{broken');
    expect(source.setItem).not.toHaveBeenCalled();
  });
  it('distinguishes blocked browser data from a legitimately empty backup', () => {
    const source = memory();
    const empty = inspectVault(source);
    expect(empty.status === 'ok' && empty.items.every((item) => item.count === 0)).toBe(true);
    source.getItem.mockImplementation(() => {
      throw Error('unavailable');
    });
    expect(inspectVault(source)).toEqual({ status: 'unavailable' });
  });
});

it('does not attach feedback to a different local reading with the same ID when restoring a mixed backup', async () => {
  const second = { ...record, id: 'r2' };
  const secondFeedback = { ...feedback, target: 'record:r2' };
  const mixed = await exportVault(
    password,
    memory({
      [STORAGE_KEY]: JSON.stringify([record, second]),
      [FEEDBACK_KEY]: JSON.stringify([feedback, secondFeedback]),
    }),
  );
  const localRecord = { ...record, data: { text: '本机的另一份结果' } };
  const dest = memory({ [STORAGE_KEY]: JSON.stringify([localRecord]) });
  const plan = await previewVault(mixed, password, dest);
  expect(plan.items).toContainEqual({ label: '复盘反馈', added: 1, conflicts: 1, duplicates: 0 });
  plan.restore();
  expect(JSON.parse(dest.data.get(FEEDBACK_KEY)!)).toEqual([secondFeedback]);
  expect(JSON.parse(dest.data.get(STORAGE_KEY)!)).toContainEqual(localRecord);
  const matching = memory({
    [STORAGE_KEY]: JSON.stringify([
      {
        data: record.data,
        tool: record.tool,
        id: record.id,
        title: record.title,
        createdAt: record.createdAt,
      },
    ]),
  });
  const again = await previewVault(mixed, password, matching);
  again.restore();
  expect(JSON.parse(matching.data.get(FEEDBACK_KEY)!)).toEqual([feedback, secondFeedback]);
});
