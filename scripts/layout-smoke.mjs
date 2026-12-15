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
      'today',
      'explore',
      'ask',
      'ask/choice',
      'space/profiles',
      'space/calendar',
      'space/timeline',
      'space/relationships',
      'space/actions',
      'space/review',
      'space/learn',
      'space/backup',
      'library',
      'sources',
      'records',
      'workshop',
      'decisions',
      ...tools.map((tool) => `workshop/${tool}`),
    ]) {
      console.log(`layout ${width}px: ${route}`);
      await page.goto(`${baseUrl}/#/${route}`);
      await expect(page.locator(route.startsWith('workshop/') ? '.tool-panel' : 'main h1')).toBeVisible({
        timeout: 15000,
      });
      const target = {
        'space/learn': '.learning-room',
        'space/actions': '.action-review',
        'space/review': '.month-review',
        'space/relationships': '.pair-report',
        'space/backup': '.backup-vault',
        'space/profiles': '.space-box',
        'space/calendar': '.space-box',
        'space/timeline': '.space-box',
      }[route];
      if (target) await expect(page.locator(target).first()).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `${width}px ${route}`,
      ).toBe(true);
      report.push({ width, route, overflow: false });
    }
    expect(errors).toEqual([]);
    await page.close();
  }
  let resultScreenshots = 0;
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    for (const tool of width === 320
      ? ['qimen', 'numerology']
      : ['bazi', 'ziwei', 'foundations', 'qimen', 'numerology']) {
      await page.goto(`${baseUrl}/#/workshop/${tool}`);
      await expect(page.locator('.tool-panel')).toBeVisible();
      if (['bazi', 'ziwei'].includes(tool)) {
        await page.getByRole('button', { name: '生成命盘', exact: true }).click();
        await expect(page.locator('.cn-results')).toBeVisible();
      }
      if (tool === 'qimen') {
        await page.getByRole('button', { name: '复算阴遁原例', exact: true }).click();
        await expect(page.locator('.qm-result')).toBeVisible();
        await page.locator('.qm-result').scrollIntoViewIfNeeded();
        await page.locator('.qm-palace').last().focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('.qm-palace').last()).toHaveAttribute('aria-pressed', 'true');
        await page.screenshot({
          path: `.local/screenshots/qimen-board-${width}.png`,
          animations: 'disabled',
        });
        resultScreenshots++;
      }
      if (tool === 'numerology') {
        await page.getByLabel('数秘计算方式').selectOption('expression');
        await page.getByLabel('出生全名', { exact: true }).fill('Nicholas Evan Smith');
        await page.getByRole('button', { name: '计算与展开', exact: true }).click();
        await expect(page.locator('.west-number-orbit')).toHaveText('3');
        await page.locator('.west-number-result').scrollIntoViewIfNeeded();
        await page.screenshot({
          path: `.local/screenshots/numerology-result-${width}.png`,
          animations: 'disabled',
        });
        resultScreenshots++;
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
      resultScreenshots++;
    }
    await page.close();
  }
  const response = await fetch(`${baseUrl}/THIRD-PARTY-NOTICES.txt`);
  expect(response.ok).toBe(true);
  expect(await response.text()).toContain('MIT License');
  await writeFile('.local/layout-report.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ layouts: report.length, resultScreenshots, notice: 'present' }));
} finally {
  await browser.close();
}
