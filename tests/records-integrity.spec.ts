import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const key = 'arcanaverse.records.v1';
const original = {
  id: 'saved-before',
  title: '原有探索',
  tool: 'tarot',
  createdAt: '2026-12-12T10:00:00Z',
  data: { cards: ['愚者'] },
};
const newer = { ...original, id: 'another-tab', title: '另一个标签页的探索' };

for (const [name, raw] of [
  ['damaged JSON', '{damaged'],
  ['partly invalid collection', JSON.stringify([original, { id: 'broken' }])],
]) {
  test('preserves ' + name + ' when saving and exposes a raw backup immediately', async ({ page }) => {
    await page.goto('/#/workshop/bazi');
    await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key, raw });
    await page.reload();
    await page.getByRole('button', { name: '生成命盘', exact: true }).click();
    await page.getByRole('button', { name: '保存此盘', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('已暂停写入');
    await expect(page.getByRole('button', { name: '已存入记录', exact: true })).toHaveCount(0);
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(raw);
    await page.goto('/#/records');
    const recovery = page.getByRole('region', { name: '探索记录读取异常' });
    await expect(recovery).toContainText('已暂停保存和删除');
    await expect(page.getByText('还没有留下探索记录', { exact: true })).toHaveCount(0);
    const downloaded = page.waitForEvent('download');
    await recovery.getByRole('button', { name: '导出本机原始数据', exact: true }).click();
    const download = await downloaded;
    const path = await download.path();
    expect(path).toBeTruthy();
    expect(JSON.parse(await readFile(path!, 'utf8'))).toEqual({ key, raw });
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(raw);
    await page.evaluate((key) => localStorage.setItem(key, '[]'), key);
    await recovery.getByRole('button', { name: '重新读取记录', exact: true }).click();
    await expect(recovery).toHaveCount(0);
  });

  test('downloads the current calculation when ' + name + ' blocks the record save', async ({ page }) => {
    await page.goto('/#/workshop/bazi');
    await page.evaluate(({ key, raw }) => localStorage.setItem(key, raw), { key, raw });
    await page.reload();
    await page.getByRole('button', { name: '生成命盘', exact: true }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: '保存此盘', exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('ArcanaVerse-result.json');
    const path = await download.path();
    expect(path).toBeTruthy();
    const snapshot = JSON.parse(await readFile(path!, 'utf8'));
    expect(snapshot.title).toContain('八字');
    expect(snapshot.tool).toBe('bazi');
    expect(snapshot.id).toBeTruthy();
    expect(Number.isFinite(Date.parse(snapshot.createdAt))).toBe(true);
    expect(snapshot.data.pillars).toHaveLength(4);
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(raw);
    await expect(page.getByRole('status')).toContainText('已暂停写入');
    await expect(page.getByRole('status')).toContainText('当前测算已导出');
  });
}

test('does not delete when records become damaged after the page loads', async ({ page }) => {
  await page.goto('/#/records');
  await page.evaluate(({ key, original }) => localStorage.setItem(key, JSON.stringify([original])), {
    key,
    original,
  });
  await page.reload();
  await page.getByRole('button', { name: '删除原有探索', exact: true }).click();
  await page.evaluate((key) => localStorage.setItem(key, '{damaged-after-open'), key);
  await page.getByRole('button', { name: '确认删除', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('删除已停止');
  await expect(page.getByRole('region', { name: '探索记录读取异常' })).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe('{damaged-after-open');
});

test('save reads the latest records even before a storage event updates the page', async ({ page }) => {
  await page.goto('/#/workshop/bazi');
  await page.getByRole('button', { name: '生成命盘', exact: true }).click();
  // Same-tab writes do not dispatch storage events, reproducing a stale React snapshot.
  await page.evaluate(({ key, newer }) => localStorage.setItem(key, JSON.stringify([newer])), { key, newer });
  await page.getByRole('button', { name: '保存此盘', exact: true }).click();
  const records = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
  expect(records).toHaveLength(2);
  expect(records[1]).toEqual(newer);
});

test('delete preserves new records and does not revive records removed since the page loaded', async ({
  page,
}) => {
  await page.goto('/#/records');
  const removedElsewhere = { ...original, id: 'removed-elsewhere', title: '已在别处删除' };
  await page.evaluate(
    ({ key, original, removedElsewhere }) =>
      localStorage.setItem(key, JSON.stringify([original, removedElsewhere])),
    { key, original, removedElsewhere },
  );
  await page.reload();
  await page.getByRole('button', { name: '删除原有探索', exact: true }).click();
  await page.evaluate(
    ({ key, original, newer }) => localStorage.setItem(key, JSON.stringify([original, newer])),
    {
      key,
      original,
      newer,
    },
  );
  await page.getByRole('button', { name: '确认删除', exact: true }).click();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key)).toEqual([newer]);
  await expect(page.locator('.record-card')).toHaveCount(1);
  await expect(page.locator('.record-card')).toContainText(newer.title);
});

test('unavailable storage is shown as a read problem instead of an empty collection', async ({ page }) => {
  await page.addInitScript(() => {
    const getItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      if (key === 'arcanaverse.records.v1') throw new DOMException('blocked', 'SecurityError');
      return getItem.call(this, key);
    };
  });
  await page.goto('/#/records');
  const recovery = page.getByRole('region', { name: '探索记录读取异常' });
  await expect(recovery).toContainText('不允许读取记录');
  await expect(recovery.getByRole('button', { name: '导出本机原始数据', exact: true })).toHaveCount(0);
});

test('a full collection preserves all 200 records and exports a restorable single result', async ({
  page,
}) => {
  await page.goto('/#/workshop/bazi');
  const before = JSON.stringify(
    Array.from({ length: 200 }, (_, index) => ({ ...original, id: `r${index}` })),
  );
  await page.evaluate(({ key, before }) => localStorage.setItem(key, before), { key, before });
  await page.getByRole('button', { name: '生成命盘', exact: true }).click();
  const downloaded = page.waitForEvent('download', { timeout: 6000 });
  await page.getByRole('button', { name: '保存此盘', exact: true }).click();
  const path = await (await downloaded).path();
  await expect(page.getByRole('status')).toContainText('200 条');
  await expect(page.getByRole('button', { name: '保存此盘', exact: true })).toBeEnabled();
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(before);
  const result = JSON.parse(await readFile(path, 'utf8'));
  expect(result.tool).toBe('bazi');
  expect(result.data.pillars).toHaveLength(4);
  // In this isolated browser, simulate opening the backup on a new device.
  await page.evaluate((key) => localStorage.removeItem(key), key);
  await page.goto('/#/records');
  await page.getByLabel('选择探索记录备份').setInputFiles(path);
  await page.getByRole('button', { name: '确认导入记录', exact: true }).click();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key)).toEqual([result]);
});
