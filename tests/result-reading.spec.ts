import { test, expect } from '@playwright/test';

test('hexagram readings explain the actual cast and invalidate after changing a line', async ({ page }) => {
  await page.goto('/#/workshop/iching');
  await expect(page.locator('.result-reading')).toHaveCount(0);
  await page.getByRole('button', { name: '排出卦象', exact: true }).click();
  const reading = page.getByRole('region', { name: '结果解读', exact: true });
  await expect(reading).toBeVisible();
  await expect(reading).toContainText('乾');
  await expect(reading.locator('.rr-verdict')).toBeVisible();
  await expect(reading.getByRole('group', { name: '本次宜忌' })).toBeVisible();
  await expect(reading.locator('.rr-next li').first()).toBeVisible();
  const originalReading = await reading.innerText();
  await page.getByRole('combobox', { name: '初爻 · 最下方', exact: true }).selectOption('9');
  await expect(reading).toHaveCount(0);
  await page.getByRole('button', { name: '排出卦象', exact: true }).click();
  await expect(reading).toBeVisible();
  expect(await reading.innerText()).not.toBe(originalReading);
  await reading.getByText('解读依据与适用范围', { exact: true }).click();
  await expect(reading.locator('.rr-source-list a').first()).toHaveAttribute('href', /^https:/);
  await page.getByRole('button', { name: '保存记录', exact: true }).click();
  const snapshot = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(snapshot.data.reading.toolId).toBe('iching');
  expect(snapshot.data.reading.version).toBeTruthy();
  expect(snapshot.data.reading.conclusion.suitable.length).toBeGreaterThan(0);
  expect(snapshot.data.reading.items.some((item: { evidence: string[] }) => item.evidence.length > 0)).toBe(
    true,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('bazi readings use the generated birth chart and keep an interpretation snapshot', async ({ page }) => {
  await page.goto('/#/workshop/bazi');
  await page.getByRole('button', { name: '生成命盘', exact: true }).click();
  const reading = page.locator('.result-reading');
  await expect(reading).toBeVisible();
  await expect(reading.getByRole('group', { name: '本次宜忌' })).toBeVisible();
  await expect(reading.locator('.rr-evidence li').first()).toBeVisible();
  const first = await reading.innerText();
  await page.getByRole('button', { name: '保存此盘', exact: true }).click();
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(saved.data.reading.toolId).toBe('bazi');
  expect(saved.data.reading.conclusion.verdict).toBeTruthy();
  const date = page.locator('.chinese-tools input[type="date"]').first();
  await date.fill('2000-08-17');
  await expect(reading).toHaveCount(0);
  await page.getByRole('button', { name: '生成命盘', exact: true }).click();
  await expect(reading).toBeVisible();
  expect(await reading.innerText()).not.toBe(first);
});

test('natal readings follow calculated positions rather than current editable inputs', async ({ page }) => {
  await page.goto('/#/workshop/natal');
  const panel = page.locator('.west-tool');
  await panel.getByRole('button', { name: /^生成/ }).click();
  const reading = panel.locator('.result-reading');
  await expect(reading).toBeVisible();
  const first = await reading.innerText();
  await panel.locator('input[type="date"]').first().fill('1995-07-15');
  await expect(reading).toHaveCount(0);
  await panel.getByRole('button', { name: /^生成/ }).click();
  await expect(reading).toBeVisible();
  expect(await reading.innerText()).not.toBe(first);
  await panel.getByRole('button', { name: '收藏这次探索', exact: true }).click();
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(saved.data.reading.toolId).toBe('natal');
});

test('tarot reading stays tied to the drawn cards and the original question', async ({ page }) => {
  await page.goto('/#/workshop/tarot');
  const form = page.locator('.west-tool form');
  await form.locator('textarea').fill('如何开始整理工作计划？');
  await page.getByRole('button', { name: '静心，抽取牌面', exact: true }).click();
  const reading = page.locator('.result-reading');
  await expect(reading).toBeVisible();
  await expect(reading).toContainText('你带来的问题');
  await expect(reading).toContainText('如何开始整理工作计划？');
  await expect(reading).toContainText('不会自动理解问题全文');
  await expect(reading.locator('.rr-verdict')).toBeVisible();
  await expect(reading.getByRole('group', { name: '本次宜忌' })).toBeVisible();
  const cardNames = await page.locator('.west-tarot-card.revealed h3').allTextContents();
  for (const name of cardNames) await expect(reading).toContainText(name);
  await page.getByRole('button', { name: '收藏这次探索', exact: true }).click();
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(saved.data.question).toBe('如何开始整理工作计划？');
  expect(saved.data.reading.toolId).toBe('tarot');
  expect(saved.data.reading.items.length).toBeGreaterThan(0);
  expect(saved.data.reading.conclusion.avoid.length).toBeGreaterThan(0);
  await form.locator('textarea').fill('后来编辑的不同问题');
  await expect(reading).toHaveCount(0);
  await expect(page.getByRole('button', { name: '收藏这次探索', exact: true })).toHaveCount(0);
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0]),
  ).toEqual(saved);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('tarot focus edits require a new submission and persist with that reading', async ({ page }) => {
  await page.goto('/#/workshop/tarot');
  const form = page.locator('.west-tool form');
  const focus = form.getByRole('combobox', { name: /生活角度/ });
  await focus.selectOption('relationships');
  await page.getByRole('button', { name: '静心，抽取牌面', exact: true }).click();
  const reading = page.getByRole('region', { name: '结果解读', exact: true });
  await expect(reading.locator('.rr-next li').first()).toContainText('具体请求');
  await expect(reading).toContainText('关系与沟通（由你选择）');

  await focus.selectOption('work');
  await expect(reading).toHaveCount(0);
  await expect(page.locator('.west-tarot-card.revealed')).toHaveCount(0);
  await page.getByRole('button', { name: '静心，抽取牌面', exact: true }).click();
  await expect(reading.locator('.rr-next li').first()).toContainText('30分钟');

  await page.getByRole('button', { name: '收藏这次探索', exact: true }).click();
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(saved.data.focus).toBe('work');
  expect(
    saved.data.reading.items.find((item: { id: string }) => item.id === 'user-focus')?.evidence,
  ).toContain('关注角度：工作与学习（由你选择）');
});

test('hexagram focus is tied to the calculated question and saved snapshot', async ({ page }) => {
  await page.goto('/#/workshop/iching');
  await page.getByLabel('占问记录（选填）').fill('如何安排本周的学习时间？');
  await page.getByLabel('想从哪个生活角度看？（选填）').selectOption('study');
  await page.getByRole('button', { name: '排出卦象', exact: true }).click();
  const reading = page.getByRole('region', { name: '结果解读', exact: true });
  await expect(reading).toContainText('如何安排本周的学习时间？');
  await expect(reading.locator('.rr-next li').first()).toContainText('可靠资料');
  await page.getByRole('button', { name: '保存记录', exact: true }).click();
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(saved.data.focus).toBe('study');
  expect(saved.data.question).toBe('如何安排本周的学习时间？');
  expect(saved.data.reading.items.find((item: { id: string }) => item.id === 'user-focus')).toBeTruthy();
});

test('ziwei reading introduces the real palace structure and changes with the chart', async ({ page }) => {
  await page.goto('/#/workshop/ziwei');
  await page.getByRole('button', { name: '生成命盘', exact: true }).click();
  const reading = page.locator('.result-reading');
  await expect(reading).toBeVisible();
  await expect(reading.locator('.rr-evidence li').first()).toBeVisible();
  await page.getByRole('button', { name: '保存此盘', exact: true }).click();
  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(saved.data.reading.toolId).toBe('ziwei');
  await page.locator('.chinese-tools input[type="date"]').first().fill('2001-08-16');
  await expect(reading).toHaveCount(0);
});
