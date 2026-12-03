import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const baseUrl = process.env.ARCANA_TEST_URL || 'http://127.0.0.1:4174';
const tools = [
  'bazi',
  'ziwei',
  'calendar',
  'time',
  'foundations',
  'iching',
  'liuyao',
  'meihua',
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
];
const browser = await chromium.launch();
const report = [];
await mkdir('.local/screenshots', { recursive: true });
try {
  for (const width of [320, 768]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    for (const route of [
      'explore',
      'library',
      'sources',
      'records',
      ...tools.map((tool) => `workshop/${tool}`),
    ]) {
      await page.goto(`${baseUrl}/#/${route}`);
      await expect(page.locator(route.startsWith('workshop') ? '.tool-panel' : 'main h1')).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `${width}px ${route}`,
      ).toBe(true);
      report.push({ width, route, overflow: false });
    }
    expect(errors).toEqual([]);
    await page.close();
  }
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    for (const tool of ['bazi', 'ziwei', 'foundations']) {
      await page.goto(`${baseUrl}/#/workshop/${tool}`);
      await expect(page.locator('.tool-panel')).toBeVisible();
      if (tool !== 'foundations') {
        await page.getByRole('button', { name: '生成命盘', exact: true }).click();
        await expect(page.locator('.cn-results')).toBeVisible();
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `${width}px ${tool} results`,
      ).toBe(true);
      await page.screenshot({
        path: `.local/screenshots/${tool}-${width}.png`,
        fullPage: true,
        animations: 'disabled',
      });
    }
    await page.close();
  }
  const response = await fetch(`${baseUrl}/THIRD-PARTY-NOTICES.txt`);
  expect(response.ok).toBe(true);
  expect(await response.text()).toContain('MIT License');
  await writeFile('.local/layout-report.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ layouts: report.length, resultScreenshots: 6, notice: 'present' }));
} finally {
  await browser.close();
}
