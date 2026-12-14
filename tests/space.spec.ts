import { expect, test } from '@playwright/test';
const key = 'arcanaverse.profiles.v1';
test('profile from a lunar date, compare unknown hours and explicitly reuse in a daily chart', async ({
  page,
}) => {
  await page.goto('/#/space/profiles');
  await page.getByRole('button', { name: '新建档案' }).click();
  await page.getByLabel('档案名称').fill('阿宁');
  await page.getByLabel('日期类型').selectOption('lunar');
  await page.getByLabel('农历年').fill('2000');
  await page.getByLabel('出生城市').selectOption({ label: '四川 · 成都' });
  await page.getByLabel('排盘钟点').selectOption('apparentSolar');
  await page.getByRole('button', { name: '保存档案' }).click();
  await expect(page.getByText(/2000-02-05/)).toBeVisible();
  await page.getByRole('button', { name: '比较候选时刻' }).click();
  await expect(page.getByRole('table', { name: '候选时刻四柱' }).locator('tbody tr')).toHaveCount(25);
  await page.getByRole('button', { name: '隐藏档案资料' }).click();
  await expect(page.locator('main')).not.toContainText('阿宁');
  await page.getByRole('button', { name: '显示档案资料' }).click();
  await page.getByRole('button', { name: '编辑档案' }).click();
  await page.getByLabel('出生时刻未知').uncheck();
  await page.getByLabel('当地出生时间').fill('00:05');
  await page.getByRole('button', { name: '保存档案' }).click();
  await page.goto('/#/today?date=2025-01-06');
  await expect(page.locator('#daily-date')).toHaveValue('2025-01-06');
  await page.getByRole('button', { name: '八字看今日' }).click();
  await page.getByLabel('带入档案').selectOption({ index: 1 });
  await page.getByRole('button', { name: '排出八字，看今日' }).click();
  await expect(page.locator('.dm-boundary').first()).toBeVisible();
  await expect(page.locator('main')).toContainText('校正');
  await page.goto('/#/space/profiles');
  await page.getByRole('button', { name: '删除档案' }).click();
  await page.getByRole('button', { name: '确认删除档案' }).click();
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).profiles, key)).toEqual([]);
});
test('broken profiles stay intact and can be recovered as raw data', async ({ page }) => {
  await page.addInitScript((k) => localStorage.setItem(k, '{broken'), key);
  await page.goto('/#/space/profiles');
  await expect(page.getByRole('alert')).toContainText('已暂停写入');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出档案原文' }).click();
  expect((await download).suggestedFilename()).toContain('raw');
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe('{broken');
});
test('scenario question is handed off once without appearing in location or drawing automatically', async ({
  page,
}) => {
  await page.goto('/#/ask/relationship');
  await page.getByLabel('想讨论的问题').fill('怎样沟通下个月的搬家？');
  await page.getByRole('button', { name: /带去塔罗/ }).click();
  await expect(page).toHaveURL(/#\/workshop\/tarot$/);
  await expect(page.locator('.west-tool textarea').first()).toHaveValue('怎样沟通下个月的搬家？');
  await expect(page.locator('.west-tool select').first()).toHaveValue('relationships');
  await expect(
    page.locator('.west-tool select[value="relationship"], .west-tool option[value="relationship"]:checked'),
  ).toHaveCount(1);
  await expect(page.locator('.west-tool .reading-result')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.west-tool textarea').first()).toHaveValue('');
});
