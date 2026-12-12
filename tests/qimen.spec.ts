import { expect, test } from '@playwright/test';

test('qimen reproduces both primary-text examples, saves their method and clears stale results', async ({
  page,
}) => {
  await page.goto('/#/workshop/qimen');
  await expect(page.getByRole('heading', { name: /^奇门遁甲/ })).toBeVisible({ timeout: 4000 });
  await page.getByRole('button', { name: '复算阳遁原例', exact: true }).click();
  await expect(page.locator('.qm-result')).toContainText('阳遁 2 局');
  await expect(page.locator('.qm-chief-star')).toContainText('天心');
  await expect(page.locator('.qm-chief-star')).toContainText('离 9');
  await expect(page.locator('.qm-chief-door')).toContainText('开门');
  await expect(page.locator('.qm-chief-door')).toContainText('艮 8');
  await expect(page.locator('.qm-palace')).toHaveCount(9);
  await page.getByRole('button', { name: '保存奇门记录', exact: true }).click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('arcanaverse.records.v1')!)[0]);
  expect(saved.tool).toBe('qimen');
  expect(saved.data.chiefStar.palace).toBe(9);
  expect(saved.data.provenance.sourceUrls.length).toBeGreaterThan(0);
  expect(saved.data.provenance.ruleVersion).toBeTruthy();
  expect(saved.data.example).toContain('原例');
  await page.goto('/#/records');
  await page.getByRole('button', { name: '查看完整记录' }).click();
  await expect(page.locator('.record-detail')).toContainText('天心');
  await expect(page.locator('.record-detail')).toContainText('阳遁');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出全部记录' }).click();
  expect((await downloadEvent).suggestedFilename()).toContain('ArcanaVerse-records');
  await page.goto('/#/workshop/qimen');

  await page.getByRole('button', { name: '复算阴遁原例', exact: true }).click();
  await expect(page.locator('.qm-chief-star')).toContainText('天英');
  await expect(page.locator('.qm-chief-star')).toContainText('坤 2');
  await expect(page.locator('.qm-chief-door')).toContainText('景门');
  await expect(page.locator('.qm-chief-door')).toContainText('兑 7');
  await page.getByRole('button', { name: /查看坤2宫/ }).click();
  await expect(page.locator('.qm-palace-detail')).toContainText('天英');
  await page.getByLabel('排局时间 · 东八区').fill('13:00');
  await expect(page.locator('.qm-result')).toHaveCount(0);
});

test('qimen selects an automatic ju and permits an explicit manual rule', async ({ page }) => {
  await page.goto('/#/workshop/qimen');
  await page.getByRole('button', { name: '排出奇门局', exact: true }).click();
  await expect(page.locator('.qm-result')).toContainText('符头');
  await expect(page.locator('.qm-result')).toContainText('节气');
  await page.getByLabel('定局方式').selectOption('manual');
  await page.getByLabel('阴阳遁').selectOption('yin');
  await page.getByLabel('局数').selectOption('3');
  await page.getByRole('button', { name: '排出奇门局', exact: true }).click();
  await expect(page.locator('.qm-result')).toContainText('阴遁 3 局');
  await expect(page.locator('.qm-result')).toContainText('手动指定');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
