import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const key = 'arcanaverse.records.v1';
const records = [
  {
    id: 'before-midnight',
    title: '工作选择',
    tool: 'tarot',
    createdAt: '2026-12-10T15:59:00Z',
    data: { question: '怎样准备面试', cards: ['愚者'], provenance: { ruleVersion: 'saved-old' } },
  },
  {
    id: 'after-midnight',
    title: '关系沟通',
    tool: 'iching',
    createdAt: '2026-12-10T16:01:00Z',
    data: { question: '怎样安排会面', original: { name: '乾为天' } },
  },
  {
    id: 'next-day',
    title: '工作复盘',
    tool: 'tarot',
    createdAt: '2026-12-11T16:00:00Z',
    data: { question: '准备下一次面试' },
  },
];
const backup = (items: unknown[]) => ({
  name: 'ArcanaVerse-backup.json',
  mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify({ version: 1, records: items })),
});
async function seed(page: import('@playwright/test').Page, items = records) {
  await page.goto('/#/records');
  await page.evaluate(({ key, items }) => localStorage.setItem(key, JSON.stringify(items)), { key, items });
  await page.reload();
}

test('find saved questions with combined tool, date and sort controls', async ({ page }) => {
  await seed(page);
  await page.getByRole('searchbox', { name: '搜索探索记录' }).fill('面试');
  await expect(page.locator('.record-card')).toHaveCount(2);
  await page.getByLabel('记录工具').selectOption('tarot');
  await page.getByLabel('保存日期从').fill('2026-12-10');
  await page.getByLabel('保存日期至').fill('2026-12-10');
  await expect(page.locator('.record-card')).toHaveCount(1);
  await expect(page.locator('.record-card')).toContainText('工作选择');
  await page.getByRole('button', { name: '清除记录筛选' }).click();
  await page.getByLabel('记录排序').selectOption('oldest');
  await expect(page.locator('.record-card h3').first()).toHaveText('工作选择');
  await page.getByRole('searchbox', { name: '搜索探索记录' }).fill('没有这个问题');
  await expect(page.getByText('没有找到符合条件的记录', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '导出全部记录', exact: true })).toBeVisible();
});

test('import previews duplicates and conflicts, then merges without changing snapshots', async ({ page }) => {
  await seed(page, [records[0]]);
  const incoming = [records[0], { ...records[0], title: '冲突标题' }, records[1]];
  await page.getByLabel('选择探索记录备份').setInputFiles(backup(incoming));
  const preview = page.getByRole('region', { name: '导入预览' });
  await expect(preview).toContainText('新增 1 条');
  await expect(preview).toContainText('重复 1 条');
  await expect(preview).toContainText('冲突 1 条');
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).length, key)).toBe(1);
  await preview.getByRole('button', { name: '确认导入记录', exact: true }).click();
  await expect(page.locator('.record-card')).toHaveCount(2);
  await page.reload();
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
  expect(stored.find((item: { id: string }) => item.id === records[0].id)).toEqual(records[0]);
  expect(stored.find((item: { id: string }) => item.id === records[1].id)).toEqual(records[1]);
});

test('exported records restore into an empty browser without recalculating', async ({ page }) => {
  await seed(page, [records[0]]);
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出全部记录', exact: true }).click();
  const download = await downloaded;
  const path = await download.path();
  expect(path).toBeTruthy();
  await page.evaluate((key) => localStorage.removeItem(key), key);
  await page.reload();
  await page.getByLabel('选择探索记录备份').setInputFiles(path!);
  await page.getByRole('button', { name: '确认导入记录', exact: true }).click();
  await expect(page.locator('.record-card')).toHaveCount(1);
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key)).toEqual([records[0]]);
});

test('invalid backup is rejected in full and canceling a preview writes nothing', async ({ page }) => {
  await seed(page, [records[0]]);
  await page.getByLabel('选择探索记录备份').setInputFiles(backup([records[1], { id: 'broken' }]));
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('button', { name: '确认导入记录', exact: true })).toHaveCount(0);
  await page.getByLabel('选择探索记录备份').setInputFiles(backup([records[1]]));
  await page.getByRole('button', { name: '取消导入', exact: true }).click();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key)).toEqual([records[0]]);
});

test('import merges the latest cross-tab records before writing', async ({ page }) => {
  await seed(page, [records[0]]);
  await page.getByLabel('选择探索记录备份').setInputFiles(backup([records[1]]));
  await page.evaluate(({ key, items }) => localStorage.setItem(key, JSON.stringify(items)), {
    key,
    items: [records[0], records[2]],
  });
  await page.getByRole('button', { name: '确认导入记录', exact: true }).click();
  await expect(
    page.getByText('本机记录刚刚发生变化，已更新导入预览。请核对后重新确认导入。', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.record-card')).toHaveCount(2);
  await page.getByRole('button', { name: '确认导入记录', exact: true }).click();
  await expect(page.locator('.record-card')).toHaveCount(3);
  const ids = await page.evaluate(
    (key) =>
      JSON.parse(localStorage.getItem(key)!)
        .map((item: { id: string }) => item.id)
        .sort(),
    key,
  );
  expect(ids).toEqual(['after-midnight', 'before-midnight', 'next-day']);
});

test('failed storage keeps the import preview and original records for retry', async ({ page }) => {
  await seed(page, [records[0]]);
  await page.getByLabel('选择探索记录备份').setInputFiles(backup([records[1]]));
  await page.evaluate((key) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('full', 'QuotaExceededError');
      return original.call(this, name, value);
    };
  }, key);
  await page.getByRole('button', { name: '确认导入记录', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('导入未保存');
  await expect(page.getByRole('region', { name: '导入预览' })).toBeVisible();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key)).toEqual([records[0]]);
});

test('corrupt local data blocks a restore and remains available to export', async ({ page }) => {
  await page.goto('/#/records');
  await page.evaluate((key) => localStorage.setItem(key, '{damaged'), key);
  await page.reload();
  const recovery = page.getByRole('region', { name: '探索记录读取异常' });
  const restore = page.getByRole('region', { name: '探索记录备份恢复' });
  await expect(recovery.getByRole('alert')).toContainText('已暂停保存和删除');
  await restore.getByLabel('选择探索记录备份').setInputFiles(backup([records[1]]));
  await expect(restore.getByRole('alert')).toContainText('本次导入已停止');
  await expect(restore.getByRole('region', { name: '导入预览' })).toHaveCount(0);
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出本机原始数据', exact: true }).click();
  const download = await downloaded;
  expect(download.suggestedFilename()).toBe('ArcanaVerse-records-raw.json');
  expect(JSON.parse(await readFile(await download.path(), 'utf8'))).toEqual({ key, raw: '{damaged' });
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe('{damaged');
});

test('record filters and import preview fit a 320px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 750 });
  await seed(page);
  await page.getByLabel('选择探索记录备份').setInputFiles(backup([{ ...records[0], id: 'new-file' }]));
  await expect(page.getByRole('region', { name: '导入预览' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: 'test-results/record-import-320.png', fullPage: true });
});

test('keyboard navigation skips the visually hidden file picker', async ({ page }) => {
  await seed(page);
  await page.getByRole('button', { name: '导入探索记录', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: '清除记录筛选', exact: true })).toBeFocused();
});

test('deleting the last record of a selected tool keeps the visible filter truthful', async ({ page }) => {
  await seed(page);
  await page.getByLabel('记录工具').selectOption('iching');
  await page.getByRole('button', { name: '删除关系沟通', exact: true }).click();
  await page.getByRole('button', { name: '确认删除', exact: true }).click();
  await expect(page.getByLabel('记录工具')).toHaveValue('iching');
  await expect(page.getByText('没有找到符合条件的记录', { exact: true })).toBeVisible();
  await page
    .getByRole('region', { name: '筛选探索记录' })
    .getByRole('button', { name: '清除记录筛选', exact: true })
    .click();
  await expect(page.locator('.record-card')).toHaveCount(2);
});
