import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

const entriesKey = 'arcanaverse.daily-entries.v1';
const recordsKey = 'arcanaverse.records.v1';
const currentResult = (page: Page) => page.getByRole('region', { name: '今日测算结果', exact: true });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-12T04:00:00Z'));
});

async function openDailyTarot(page: Page) {
  await page.goto('/#/today');
  await page.getByRole('button', { name: '塔罗问今日', exact: true }).click();
  await page.getByLabel('今天想问什么？').fill('今天这件事可以怎样推进？');
}

async function chooseManualCards(page: Page, ids: string[]) {
  for (const [index, id] of ids.entries()) {
    await page.getByRole('combobox', { name: new RegExp(`^第${index + 1}张牌 ·`) }).selectOption(id);
  }
}

test('daily single-card spread uses the selected count and upright-only rule', async ({ page }) => {
  await openDailyTarot(page);
  await page.getByRole('combobox', { name: '牌阵', exact: true }).selectOption('single');
  await page.getByRole('checkbox', { name: '包含逆位', exact: true }).uncheck();
  await expect(currentResult(page)).toHaveCount(0);
  await page.getByRole('button', { name: '抽一张牌，看今日', exact: true }).click();
  await expect(currentResult(page).locator('.dm-cards > div[data-card-id]')).toHaveCount(1);
  await expect(currentResult(page)).toContainText('当下提醒');
  await expect(currentResult(page)).toContainText('正位');
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0], entriesKey);
  expect(saved.methodReading.raw).toMatchObject({
    spreadId: 'single',
    drawMode: 'random',
    allowReversed: false,
    cards: [expect.objectContaining({ reversed: false })],
  });
  await page.getByRole('combobox', { name: '牌阵', exact: true }).selectOption('relationship');
  await expect(currentResult(page)).toHaveCount(0);
});

test('physical relationship cards preserve positions, orientation and their original snapshot', async ({
  page,
}) => {
  await openDailyTarot(page);
  await page.getByRole('combobox', { name: '牌阵', exact: true }).selectOption('relationship');
  await page.getByRole('combobox', { name: '抽牌方式', exact: true }).selectOption('manual');
  await chooseManualCards(page, ['major-0', 'major-18', 'major-19']);
  await page.getByRole('combobox', { name: '第2张朝向', exact: true }).selectOption('reversed');
  await page.getByRole('button', { name: '解读这组牌，看今日', exact: true }).click();
  const result = currentResult(page);
  await expect(result.locator('.dm-cards > div[data-card-id]')).toHaveCount(3);
  await expect(result).toContainText('我的表达');
  await expect(result).toContainText('需要核实');
  await expect(result).toContainText('沟通行动');
  await expect(result.locator('.dm-cards > div[data-card-id]').nth(1)).toContainText('逆位');
  const verdict = await result.locator('.dm-verdict').innerText();
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0], entriesKey);
  expect(saved.methodReading.raw).toMatchObject({ spreadId: 'relationship', drawMode: 'manual' });
  expect(saved.methodReading.raw.cards.map((card: { id: string }) => card.id)).toEqual([
    'major-0',
    'major-18',
    'major-19',
  ]);
  expect(saved.methodReading.raw.cards[1].reversed).toBe(true);
  expect(
    saved.methodReading.raw.spread.positions.map((position: { label: string }) => position.label),
  ).toEqual(['我的表达', '需要核实', '沟通行动']);
  await page.reload();
  await expect(currentResult(page)).toHaveCount(0);
  await page.getByText('回看已保存的测算', { exact: true }).click();
  const historical = page.locator('.today-saved-method');
  await expect(historical.locator('.dm-verdict')).toHaveText(verdict);
  await expect(historical).toContainText('沟通行动');
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0], entriesKey)).toEqual(
    saved,
  );
});

test('two-path spread requires two real options and saves five distinct physical cards', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openDailyTarot(page);
  await page.getByRole('combobox', { name: '牌阵', exact: true }).selectOption('two-path');
  await page.getByRole('button', { name: '抽五张牌，看今日', exact: true }).click();
  await expect(currentResult(page)).toHaveCount(0);
  await page.getByRole('textbox', { name: '方案 A', exact: true }).fill('先沟通分工');
  await page.getByRole('textbox', { name: '方案 B', exact: true }).fill('先整理书面计划');
  await page.getByRole('combobox', { name: '抽牌方式', exact: true }).selectOption('manual');
  await chooseManualCards(page, ['major-0', 'major-1', 'major-2', 'major-18', 'major-19']);
  await page.getByRole('button', { name: '解读这组牌，看今日', exact: true }).click();
  const result = currentResult(page);
  await expect(result.locator('.dm-cards > div[data-card-id]')).toHaveCount(5);
  await expect(result).toContainText('先沟通分工');
  await expect(result).toContainText('先整理书面计划');
  await expect(result).toContainText('共同下一步');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0], entriesKey);
  expect(saved.methodReading.raw.options).toEqual({ a: '先沟通分工', b: '先整理书面计划' });
  expect(new Set(saved.methodReading.raw.cards.map((card: { id: string }) => card.id)).size).toBe(5);
  await page.getByRole('textbox', { name: '方案 A', exact: true }).fill('改为先确认期限');
  await expect(result).toHaveCount(0);
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  expect(
    (await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0], entriesKey))
      .methodReading,
  ).toEqual(saved.methodReading);
});

test('physical input rejects incomplete draws and resets mismatched cards when changing spread', async ({
  page,
}) => {
  await openDailyTarot(page);
  await page.getByRole('combobox', { name: '抽牌方式', exact: true }).selectOption('manual');
  await page.getByRole('button', { name: '解读这组牌，看今日', exact: true }).click();
  await expect(currentResult(page)).toHaveCount(0);
  await page.getByRole('combobox', { name: /^第1张牌 ·/ }).selectOption('major-19');
  await expect(
    page.getByRole('combobox', { name: /^第2张牌 ·/ }).locator('option[value="major-19"]'),
  ).toBeDisabled();
  await page.getByRole('combobox', { name: '牌阵', exact: true }).selectOption('single');
  await expect(page.getByRole('combobox', { name: /^第1张牌 ·/ })).toHaveValue('');
  await expect(page.getByRole('combobox', { name: /^第2张牌 ·/ })).toHaveCount(0);
  await chooseManualCards(page, ['major-19']);
  await page.getByRole('combobox', { name: '第1张朝向', exact: true }).selectOption('reversed');
  await page.getByRole('checkbox', { name: '包含逆位', exact: true }).uncheck();
  await page.getByRole('button', { name: '解读这组牌，看今日', exact: true }).click();
  await expect(currentResult(page).locator('.dm-cards')).toContainText('正位');
  await expect(currentResult(page).locator('.dm-cards')).not.toContainText('逆位');
});

test('workshop uses the same relationship spread and preserves submitted data in saved records', async ({
  page,
}) => {
  await page.goto('/#/workshop/tarot');
  const form = page.locator('.west-tool form');
  await form.locator('textarea').fill('我可以怎样表达这次安排？');
  await form.getByRole('combobox', { name: /生活角度/ }).selectOption('relationships');
  await form.getByRole('combobox', { name: '牌阵', exact: true }).selectOption('relationship');
  await form.getByRole('combobox', { name: '抽牌方式', exact: true }).selectOption('manual');
  await chooseManualCards(page, ['major-0', 'major-18', 'major-19']);
  await page.getByRole('button', { name: '解读录入的牌面', exact: true }).click();
  const reading = page.getByRole('region', { name: '结果解读', exact: true });
  await expect(reading).toContainText('我的表达');
  await expect(reading).toContainText('需要核实');
  await expect(reading).toContainText('沟通行动');
  await page.getByRole('button', { name: '收藏这次探索', exact: true }).click();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0], recordsKey);
  expect(saved.data).toMatchObject({
    question: '我可以怎样表达这次安排？',
    focus: 'relationships',
    spreadId: 'relationship',
    drawMode: 'manual',
  });
  await form.getByRole('combobox', { name: /生活角度/ }).selectOption('study');
  await expect(reading).toHaveCount(0);
  await expect(page.getByRole('button', { name: '收藏这次探索', exact: true })).toHaveCount(0);
  await page.goto('/#/records');
  await page.getByRole('button', { name: '查看完整记录', exact: true }).click();
  const restored = page.locator('.record-detail').getByRole('region', { name: '结果解读', exact: true });
  await expect(restored).toContainText('关系与沟通（由你选择）');
  await expect(restored).toContainText('沟通行动');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
