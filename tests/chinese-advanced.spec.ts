import { test, expect } from '@playwright/test';

test('lunar conversion validates real leap months and month lengths', async ({ page }) => {
  await page.goto('/#/workshop/calendar');
  await page.getByLabel('转换方向').selectOption('lunar');
  await page.getByLabel('农历年份').fill('2023');
  await page.getByLabel('农历月份').selectOption('2');
  await page.getByLabel('农历日数').fill('1');
  await page.getByLabel('是否闰月').selectOption('true');
  await page.getByRole('button', { name: '转换并查询' }).click();
  await expect(page.locator('.cn-calendar-hero')).toContainText('2023-03-22');
  await expect(page.locator('.cn-results')).toContainText('输入农历 2023 年闰2 月 1 日');

  await page.getByLabel('农历日数').fill('30');
  await expect(page.locator('.cn-results')).toHaveCount(0);
  await page.getByRole('button', { name: '转换并查询' }).click();
  await expect(page.getByRole('alert')).toContainText('只有 29 天');
  await page.getByLabel('农历年份').fill('2024');
  await page.getByLabel('农历日数').fill('1');
  await page.getByRole('button', { name: '转换并查询' }).click();
  await expect(page.getByRole('alert')).toContainText('没有闰2月');

  await page.getByLabel('农历月份').selectOption('1');
  await page.getByLabel('是否闰月').selectOption('false');
  await page.getByRole('button', { name: '转换并查询' }).click();
  await expect(page.locator('.cn-calendar-hero')).toContainText('2024-02-10');
  await page.getByRole('button', { name: '保存此盘' }).click();
  await page.goto('/#/records');
  await expect(page.locator('.record-card')).toHaveCount(1);
  await page.getByRole('button', { name: '查看完整记录' }).click();
  await expect(page.locator('.record-detail')).toContainText('2024-02-10');
});

test('time conversion requires an explicit DST repeated-hour choice', async ({ page }) => {
  await page.goto('/#/workshop/time');
  await page.getByLabel('当地公历日期').fill('2024-11-03');
  await page.getByLabel('当地民用钟点', { exact: true }).fill('01:30');
  await page.getByLabel('IANA 地点时区').fill('America/New_York');
  await page.getByLabel('出生地经度').fill('-74.006');
  await page.getByRole('button', { name: '换算与校正' }).click();
  await expect(page.getByRole('alert')).toContainText('出现两次');
  await page.getByLabel('夏令时回拨的重复钟点').selectOption('earlier');
  await page.getByRole('button', { name: '换算与校正' }).click();
  const utcCard = page.locator('.stat-box').filter({ hasText: '世界协调时 UTC' });
  await expect(utcCard).toContainText('05:30:00');
  await page.getByLabel('夏令时回拨的重复钟点').selectOption('later');
  await expect(page.locator('.cn-results')).toHaveCount(0);
  await page.getByRole('button', { name: '换算与校正' }).click();
  await expect(utcCard).toContainText('06:30:00');
});

test('bazi analysis is opt-in and saves both conditional candidate directions', async ({ page }) => {
  await page.goto('/#/workshop/bazi');
  await page.getByRole('button', { name: '生成命盘', exact: true }).click();
  await expect(page.locator('.cn-analysis')).toHaveCount(0);
  await page.locator('summary').filter({ hasText: '排盘规则' }).click();
  await page.getByLabel('旺衰与格局研究').selectOption('seasonal');
  await expect(page.locator('.cn-results')).toHaveCount(0);
  await page.getByRole('button', { name: '生成命盘', exact: true }).click();
  await expect(page.locator('.cn-analysis')).toContainText('条件性喜向候选');
  await expect(page.locator('.cn-analysis')).toContainText('条件性忌向待审项');
  await expect(page.locator('.cn-analysis')).toContainText('阈值均为教学约定');
  await page.getByRole('button', { name: '保存此盘' }).click();
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(saved.data.analysis.usefulCandidates).toBeInstanceOf(Array);
  expect(saved.data.analysis.destabilizingCandidates).toBeInstanceOf(Array);
  expect(saved.data.analysis.principleSource.title).toBe('《滴天髓·体用》');
  expect(saved.data.provenance.engines['lunar-typescript']).toBe('1.8.7');
});

test('ziwei custom table powers natal and palace flying paths and survives save', async ({ page }) => {
  await page.goto('/#/workshop/ziwei');
  await page.locator('summary').filter({ hasText: '排盘规则' }).click();
  await page.getByLabel('十干四化表').selectOption('custom');
  await page.locator('summary').filter({ hasText: '编辑十干四化' }).click();
  await page.getByLabel('庚干化科星').selectOption('天同');
  await page.getByLabel('庚干化忌星').selectOption('太阴');
  await page.getByRole('button', { name: '生成命盘', exact: true }).click();
  await expect(page.locator('.cn-ziwei-center')).toContainText('天同科');
  await expect(page.locator('.cn-ziwei-center')).toContainText('太阴忌');
  const jiaPalace = await page
    .getByLabel('选择飞化源宫')
    .locator('option')
    .filter({ hasText: '甲' })
    .first()
    .getAttribute('value');
  await page.getByLabel('选择飞化源宫').selectOption(jiaPalace!);
  await expect(page.locator('.cn-flying-path')).toHaveCount(4);
  await expect(page.locator('.cn-flying-paths')).toContainText('廉贞禄');
  await expect(page.locator('.cn-flying-paths')).toContainText('太阳忌');
  await expect(page.locator('.cn-palace-target').first()).toBeVisible();
  await page.getByRole('button', { name: '保存此盘' }).click();
  await page.reload();
  await page.goto('/#/records');
  await expect(page.locator('.record-card')).toHaveCount(1);
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(saved.data.input.mutagenTable.庚).toEqual(['太阳', '武曲', '天同', '太阴']);
  expect(saved.data.flyingTransforms).toHaveLength(48);
  expect(
    saved.data.mutagens.find((row: { transformation: string }) => row.transformation === '科').star,
  ).toBe('天同');
  expect(saved.data.provenance.engines.iztro).toBe('2.6.5');
});
