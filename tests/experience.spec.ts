import { test, expect } from '@playwright/test';

test('primary workshop navigation opens a chooser instead of assuming a chart', async ({ page }, info) => {
  await page.goto('/');
  const navigation = page.getByRole('navigation', {
    name: info.project.name === 'mobile' ? '手机导航' : '主导航',
    exact: true,
  });
  await navigation.getByRole('link', { name: '工具工坊', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('#/workshop$'));
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('.tool-panel')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /八字命理/ }).first()).toBeVisible();
});

test('saved exploration has a direct handoff to a linked decision note', async ({ page }) => {
  await page.goto('/#/workshop/bazi');
  await page.getByRole('button', { name: '生成命盘', exact: true }).click();
  await page.getByRole('button', { name: '保存此盘', exact: true }).click();
  await page.getByRole('link', { name: '用这条记录整理决策', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('决策手记');
  const recordSelect = page.getByLabel('关联探索记录（可选）');
  await expect(recordSelect).not.toHaveValue('');
  await expect(page.getByLabel('已知事实与出处')).toHaveValue('');
  await expect(page.getByLabel('参考工具（可选）')).toHaveValue('bazi');
});

test('record disclosures expose their state and control the saved detail', async ({ page }) => {
  await page.goto('/#/workshop/bazi');
  await page.getByRole('button', { name: '生成命盘', exact: true }).click();
  await page.getByRole('button', { name: '保存此盘', exact: true }).click();
  await page.goto('/#/records');
  const disclosure = page.getByRole('button', { name: '查看完整记录' });
  await expect(disclosure).toHaveAttribute('aria-expanded', 'false');
  const targetId = await disclosure.getAttribute('aria-controls');
  await disclosure.click();
  await expect(page.getByRole('button', { name: '收起记录' })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator(`[id="${targetId}"]`)).toBeVisible();
  await page.getByRole('button', { name: '收起记录' }).click();
  await expect(disclosure).toHaveAttribute('aria-expanded', 'false');
});

test('astrology mode switching keeps the title, guide, URL and saved tool consistent', async ({ page }) => {
  await page.goto('/#/workshop/natal');
  await page.locator('.west-mode-tabs').getByRole('button', { name: '组合盘', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('#/workshop/composite$'));
  await expect(page.locator('main h1')).toContainText('中点组合盘');
  await expect(page.getByRole('region', { name: '中点组合盘使用指引' })).toBeVisible();
  await page.getByRole('button', { name: '生成组合盘', exact: true }).click();
  await page.getByRole('button', { name: '收藏这次探索', exact: true }).click();
  const record = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(record.tool).toBe('composite');
  expect(record.data.mode).toBe('composite');
});

test('mobile navigation hides offscreen links, traps focus, closes with Escape and restores focus', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'Mobile drawer only');
  await page.goto('/#/workshop/iching');
  await expect(page.getByRole('navigation', { name: '主导航', exact: true })).not.toBeVisible();
  const open = page.getByRole('button', { name: '打开导航', exact: true });
  await open.click();
  const drawer = page.getByRole('dialog', { name: '网站导航' });
  await expect(drawer).toBeVisible();
  await expect(open).toHaveAttribute('aria-expanded', 'true');
  const close = drawer.getByRole('button', { name: '关闭导航', exact: true });
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(drawer.locator('a').last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drawer).not.toBeVisible();
  await expect(open).toBeFocused();
  await expect(open).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(new RegExp('#/workshop/iching$'));
});

test('mobile drawer navigation focuses the new page and fits a short screen', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'Mobile drawer only');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  await page.getByRole('button', { name: '打开导航', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: '网站导航' });
  await drawer.getByRole('link', { name: '规则与来源', exact: true }).click();
  await expect(page.getByRole('heading', { name: /规则与来源/ })).toBeVisible();
  await expect(page.locator('#main-content')).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('source filter exposes its selection to assistive technology', async ({ page }) => {
  await page.goto('/#/sources');
  const filter = page.getByRole('button', { name: '机构资料', exact: true });
  await filter.click();
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '全部来源', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(page.locator('.sources-list')).toContainText('Ottawa');
});

test('space charts work without birth data and personal gua is explicitly optional', async ({ page }) => {
  await page.goto('/#/workshop/fengshui');
  await expect(page.getByRole('spinbutton', { name: '出生公历年', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '排三盘与八宅', exact: true }).click();
  await expect(page.locator('.dv-flight-grid > div')).toHaveCount(9);
  await expect(page.locator('.result-panel')).toContainText('本次未启用个人命卦');
  await page.getByRole('button', { name: '保存记录', exact: true }).click();
  const snapshot = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(snapshot.data.gua).toBeNull();
  expect(snapshot.data.provenance.methodNotes.join(' ')).toContain('不使用出生资料');
  await page.getByRole('checkbox', { name: /加算个人命卦/ }).check();
  await expect(page.getByRole('button', { name: '保存记录', exact: true })).toBeDisabled();
  await page.getByRole('spinbutton', { name: '出生公历年', exact: true }).fill('1991');
  await page.getByRole('button', { name: '排三盘与八宅', exact: true }).click();
  await expect(page.locator('.result-panel')).toContainText('命卦计算年 1991');
});
