import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('saved lower-case names retain their exact text in record details', async ({ page }) => {
  await page.goto('/#/workshop/numerology');
  await page.getByLabel('数秘计算方式').selectOption('expression');
  await page.getByLabel('出生全名', { exact: true }).fill('yang');
  await page.getByRole('button', { name: '计算与展开', exact: true }).click();
  await page.getByRole('button', { name: '收藏这次探索', exact: true }).click();
  await page.goto('/#/records');
  await page.getByRole('button', { name: '查看完整记录' }).click();
  const original = page
    .locator('.snapshot-field')
    .filter({ has: page.locator('dt', { hasText: /^输入的出生全名$/ }) });
  await expect(original.locator('dd')).toHaveText('yang');
});

test('expression reproduces the published example and exports the complete rule snapshot', async ({
  page,
}) => {
  await page.goto('/#/workshop/numerology');
  await page.getByLabel('数秘计算方式').selectOption('expression');
  await page.getByLabel('出生全名', { exact: true }).fill('Nicholas Evan Smith');
  await page.getByRole('button', { name: '计算与展开', exact: true }).click();
  await expect(page.locator('.west-number-orbit')).toHaveText('3');
  await expect(page.locator('.west-number-result')).toContainText('原始总和75');
  await expect(page.locator('.west-letter-values li')).toHaveCount(17);
  await page.getByRole('button', { name: '收藏这次探索', exact: true }).click();
  await expect(page.getByRole('button', { name: '已收藏', exact: true })).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('arcanaverse.records.v1')!)[0]);
  expect(saved.data.kind).toBe('expression');
  expect(saved.data.inputName).toBe('Nicholas Evan Smith');
  expect(saved.data.total).toBe(75);
  expect(saved.data.algorithm).toBe('pythagorean-full-name-total');
  expect(saved.data.provenance.rulesVersion).toBe('numerology-expression-2026.12.03');
  expect(saved.data.provenance.sources).toContain(
    'https://www.numerology.com/articles/your-numerology-chart/expression-number/',
  );
  await page.goto('/#/records');
  await page.getByRole('button', { name: '查看完整记录' }).click();
  await expect(page.locator('.record-detail')).toContainText('输入的出生全名');
  await expect(page.locator('.record-detail')).toContainText('Nicholas Evan Smith');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出全部记录' }).click();
  const download = await downloadEvent;
  const contents = JSON.parse(await readFile((await download.path())!, 'utf8'));
  expect(JSON.stringify(contents)).toContain('pythagorean-full-name-total');
  expect(JSON.stringify(contents)).toContain('Nicholas Evan Smith');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('expression changes invalidate results and unsupported names are rejected explicitly', async ({
  page,
}) => {
  await page.goto('/#/workshop/numerology');
  await page.getByLabel('数秘计算方式').selectOption('expression');
  await page.getByLabel('出生全名', { exact: true }).fill('BBG');
  await page.getByRole('button', { name: '计算与展开', exact: true }).click();
  await expect(page.locator('.west-number-orbit')).toHaveText('11');
  await page.getByLabel('保留主数 11、22、33').uncheck();
  await expect(page.locator('.west-number-result')).toHaveCount(0);
  await page.getByRole('button', { name: '计算与展开', exact: true }).click();
  await expect(page.locator('.west-number-orbit')).toHaveText('2');
  await page.getByLabel('出生全名', { exact: true }).fill('张三');
  await expect(page.locator('.west-number-result')).toHaveCount(0);
  await page.getByRole('button', { name: '计算与展开', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('不支持字符');
  await page.getByLabel('数秘计算方式').selectOption('life-path');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByRole('button', { name: '计算与展开', exact: true }).click();
  await expect(page.locator('.west-number-result')).toBeVisible();
});
