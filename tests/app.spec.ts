import { test, expect } from '@playwright/test';
test('exploration, search and bookmarks work and persist', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /万象有序，\s*探索有据。/ })).toBeVisible();
  await page.goto('/#/library');
  const input = page.getByRole('textbox', { name: '检索知识库' });
  await input.fill('四化');
  await expect(page.locator('.knowledge-card').filter({ hasText: '紫微斗数' })).toBeVisible();
  await page.getByRole('button', { name: '收藏紫微斗数', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: '取消收藏紫微斗数', exact: true })).toBeVisible();
  await page.goto('/#/records');
  await page.getByRole('button', { name: /知识收藏/ }).click();
  await expect(page.locator('.knowledge-card').filter({ hasText: '紫微斗数' })).toBeVisible();
});
test('bazi calculates, saves a rule snapshot and deletes explicitly', async ({ page }) => {
  await page.goto('/#/workshop/bazi');
  await page.getByRole('button', { name: '生成命盘', exact: true }).click();
  await expect(page.locator('.cn-results')).toBeVisible();
  await page.getByRole('button', { name: '保存此盘', exact: true }).click();
  await page.goto('/#/records');
  await expect(page.locator('.record-card')).toHaveCount(1);
  await page.getByRole('button', { name: '查看完整记录' }).click();
  await expect(page.locator('.record-detail')).toContainText('2000-08-16');
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出全部记录' }).click();
  expect((await downloadEvent).suggestedFilename()).toMatch(/ArcanaVerse-records/);
  await page.getByRole('button', { name: /^删除四柱八字/ }).click();
  await page.getByRole('button', { name: '确认删除', exact: true }).click();
  await expect(page.locator('.record-card')).toHaveCount(0);
});
test('knowledge articles retain source links and core entry point', async ({ page }) => {
  await page.goto('/#/library/bazi');
  await expect(page.getByRole('heading', { name: '八字命理', exact: true })).toBeVisible();
  await expect(page.locator('.article-source')).toHaveCount(4);
  await expect(page.locator('.article-source').first()).toHaveAttribute('href', /^https:/);
  await page.getByRole('link', { name: '打开八字命理工具' }).click();
  await expect(page.getByRole('button', { name: '生成命盘' })).toBeVisible();
});
test('all tool routes load without page errors or horizontal overflow', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const externalRequests: string[] = [];
  const baseOrigin = new URL(test.info().project.use.baseURL as string).origin;
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== baseOrigin) externalRequests.push(request.url());
  });
  for (const tool of [
    'bazi',
    'ziwei',
    'calendar',
    'time',
    'foundations',
    'iching',
    'liuyao',
    'meihua',
    'qimen',
    'fengshui',
    'date-selection',
    'name',
    'astrology',
    'natal',
    'transit',
    'synastry',
    'composite',
    'vedic',
    'tarot',
    'numerology',
    'dice',
    'runes',
    'kabbalah',
    'crystals',
  ]) {
    await page.goto(`/#/workshop/${tool}`);
    await expect(page.locator('.tool-panel')).toBeVisible();
    await expect(page.locator('.tool-reading-guide')).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      `${tool} horizontal overflow`,
    ).toBe(true);
  }
  expect(errors).toEqual([]);
  expect(externalRequests, 'tools load without external APIs, fonts or trackers').toEqual([]);
});
test('foundations switches diagrams, inspects correspondences and saves an observation', async ({ page }) => {
  await page.goto('/#/workshop/foundations');
  await page.getByRole('button', { name: '火', exact: true }).click();
  await expect(page.locator('.fd-element-readout h3')).toContainText('火');
  await page.getByRole('tab', { name: '先后天八卦' }).click();
  await page.getByRole('button', { name: '后天 · 文王方位' }).click();
  await expect(page.locator('.fd-trigram-detail')).toContainText('后天方位：西北');
  await page.getByRole('tab', { name: '生肖与时辰' }).click();
  await page.getByRole('combobox', { name: '地支一', exact: true }).selectOption('子');
  await page.getByRole('combobox', { name: '地支二', exact: true }).selectOption('丑');
  await expect(page.locator('.fd-relation-result')).toContainText('六合');
  await page.getByRole('tab', { name: '五运六气索引' }).click();
  await expect(page.locator('.result-grid')).toContainText('少阴君火');
  await page.getByRole('button', { name: '保存此刻的观察' }).click();
  await page.goto('/#/records');
  await page.getByRole('button', { name: '查看完整记录' }).click();
  await expect(page.locator('.record-detail')).toContainText('甲子');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
test('skip navigation focuses content and preserves the current tool', async ({ page }) => {
  await page.goto('/#/workshop/bazi');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: '跳至主要内容' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
  await expect(page).toHaveURL(/#\/workshop\/bazi$/);
  await expect(page.getByRole('button', { name: '生成命盘' })).toBeVisible();
});
test('home desktop and mobile layout fits the viewport', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.locator('.tool-card')).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
  const main = page.getByRole('main');
  await expect(main.locator('a[href="#/today"]')).toHaveCount(1);
  const nav = main.getByRole('navigation', { name: '个人探索入口' });
  for (const href of ['#/ask', '#/space/profiles']) {
    const link = nav.locator(`a[href="${href}"]`);
    await expect(link).toBeInViewport({ ratio: 1 });
    const box = await link.boundingBox();
    const bar = await page.locator('.bottom-nav').boundingBox();
    if (bar && box) expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await page.screenshot({
    path: `test-results/home-${testInfo.project.name}.png`,
    fullPage: true,
    animations: 'disabled',
  });
});
