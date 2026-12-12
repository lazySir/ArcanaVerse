import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const ENTRIES_KEY = 'arcanaverse.daily-entries.v1';
const DRAFT_KEY = 'arcanaverse.daily-draft.v1';
const PROFILE_KEY = 'arcanaverse.daily-profile.v1';
const NOW = new Date('2026-12-12T04:00:00Z');

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: NOW });
});

test('editing a different date and saving preserve newer drafts from another tab', async ({
  page,
  context,
}) => {
  await page.goto('/#/today');
  await page.getByLabel('查看日期 · UTC+08:00').fill('2026-12-10');
  await page.getByLabel('我准备做的一件事').fill('日期X原先的行动');

  const second = await context.newPage();
  await second.clock.install({ time: NOW });
  await second.goto('/#/today');
  await second.getByLabel('查看日期 · UTC+08:00').fill('2026-12-10');
  await expect(second.getByLabel('我准备做的一件事')).toHaveValue('日期X原先的行动');
  await second.getByLabel('我准备做的一件事').fill('日期X由另一页更新后的行动');

  await page.getByLabel('查看日期 · UTC+08:00').fill('2026-12-11');
  await page.getByLabel('我准备做的一件事').fill('日期Y独立的行动');
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), DRAFT_KEY)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ date: '2026-12-10', action: '日期X由另一页更新后的行动' }),
    ]),
  );
  await second.reload();
  await second.getByLabel('查看日期 · UTC+08:00').fill('2026-12-10');
  await expect(second.getByLabel('我准备做的一件事')).toHaveValue('日期X由另一页更新后的行动');
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), ENTRIES_KEY)).toEqual(
    expect.arrayContaining([expect.objectContaining({ date: '2026-12-11', action: '日期Y独立的行动' })]),
  );
});

test('another tab reuses the already drawn daily card without clearing the saved draft action', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Crypto.prototype, 'getRandomValues', {
      value: (values: Uint32Array) => values.fill(0),
    });
  });
  await page.goto('/#/today');
  const second = await context.newPage();
  await second.clock.install({ time: NOW });
  await second.addInitScript(() => {
    Object.defineProperty(Crypto.prototype, 'getRandomValues', {
      value: (values: Uint32Array) => values.fill(1),
    });
  });
  await second.goto('/#/today');
  await expect(second.getByRole('button', { name: '抽取这一天的一张牌', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '抽取这一天的一张牌', exact: true }).click();
  await expect(page.locator('.today-tarot')).toHaveAttribute('data-card-id', 'major-0');
  await page.getByLabel('我准备做的一件事').fill('抽牌后已经写好的真实行动');
  await second.getByRole('button', { name: '抽取这一天的一张牌', exact: true }).click();
  await expect(second.locator('.today-tarot')).toHaveAttribute('data-card-id', 'major-0');
  await expect(second.getByLabel('我准备做的一件事')).toHaveValue('抽牌后已经写好的真实行动');
  await page.reload();
  await expect(page.locator('.today-tarot')).toHaveAttribute('data-card-id', 'major-0');
  await expect(page.getByLabel('我准备做的一件事')).toHaveValue('抽牌后已经写好的真实行动');
});

for (const key of [ENTRIES_KEY, DRAFT_KEY]) {
  test(`malformed ${key} remains unchanged through editing, save and raw export`, async ({ page }) => {
    const broken = '{broken-original-data-with-important-notes';
    await page.goto('/#/today');
    await page.evaluate(({ key, broken }) => localStorage.setItem(key, broken), { key, broken });
    await page.reload();
    await expect(page.getByRole('alert')).toContainText('原数据已保留');
    await page.getByLabel('我准备做的一件事').fill('出错之后也要保留的新行动');
    await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(broken);
    await expect(page.getByLabel('我准备做的一件事')).toHaveValue('出错之后也要保留的新行动');
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: '导出全部', exact: true }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toContain('ArcanaVerse-daily-2026-12-12');
    const path = await download.path();
    expect(path).not.toBeNull();
    const exported = JSON.parse(await readFile(path!, 'utf8'));
    expect(exported.raw[key]).toBe(broken);
    expect(exported.current.action).toBe('出错之后也要保留的新行动');
  });
}

test('deleting the current birth profile keeps the personal theme saved with a past entry', async ({
  page,
}) => {
  await page.goto('/#/today');
  await page.getByLabel('出生日期 · 公历东八区').fill('2000-01-07');
  await page.getByRole('button', { name: '生成我的流日解读', exact: true }).click();
  await page.getByLabel('查看日期 · UTC+08:00').fill('2000-01-09');
  await expect(page.locator('.today-theme-label')).toContainText('食神主题');
  await page.getByRole('button', { name: '关系与沟通', exact: true }).click();
  await page.getByRole('button', { name: '放进我的今日行动', exact: true }).click();
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), ENTRIES_KEY);
  expect(saved[0].reading).toMatchObject({
    birthDate: '2000-01-07',
    dayMaster: '甲',
    god: '食神',
    focus: 'relationships',
  });
  expect(saved[0].reading.title).toBeTruthy();
  expect(saved[0].reading.version).toBeTruthy();
  await page.getByRole('button', { name: '删除当前出生档案', exact: true }).click();
  expect(await page.evaluate((key) => localStorage.getItem(key), PROFILE_KEY)).toBeNull();
  await expect(page.locator('.today-theme-label')).toHaveCount(0);
  await expect(page.locator('.today-saved-context')).toContainText('食神');
  await expect(page.locator('.today-saved-context')).toContainText('2000-01-07');
  await page.reload();
  await page.getByRole('button', { name: /2000-01-09.*待回顾/ }).click();
  await expect(page.getByLabel('出生日期 · 公历东八区')).toHaveValue('');
  await expect(page.locator('.today-saved-context')).toContainText(saved[0].reading.title);
  expect(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0].reading, ENTRIES_KEY),
  ).toEqual(saved[0].reading);
});
