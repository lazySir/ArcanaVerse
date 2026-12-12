import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const baseUrl = process.env.ARCANA_TEST_URL || 'http://127.0.0.1:4174';
await mkdir('.local/readings', { recursive: true });
const browser = await chromium.launch();
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 950 }, reducedMotion: 'reduce' });
    await page.goto(`${baseUrl}/#/today`);
    await expect(page.locator('.today-profile-form')).toBeVisible();
    await page.screenshot({ path: `.local/readings/today-public-${width}.png`, fullPage: true });
    await page.getByLabel('出生日期 · 公历东八区').fill('2000-01-07');
    await page.getByRole('button', { name: '生成我的流日解读' }).click();
    await page.getByRole('button', { name: '关系与沟通', exact: true }).click();
    await page.getByRole('button', { name: '抽取这一天的一张牌' }).click();
    await expect(page.locator('.result-reading')).toBeVisible();
    await page.screenshot({ path: `.local/readings/today-personal-${width}.png`, fullPage: true });
    await page.locator('.today-personal').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `.local/readings/today-theme-${width}.png` });
    await page.getByRole('button', { name: '放进我的今日行动' }).click();
    await expect(page.getByLabel('我准备做的一件事')).not.toHaveValue('');
    await page.locator('.today-journal').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `.local/readings/today-action-${width}.png` });
    for (const tool of ['iching', 'bazi', 'tarot']) {
      await page.goto(`${baseUrl}/#/workshop/${tool}`);
      await page
        .getByRole('button', {
          name: tool === 'iching' ? '排出卦象' : tool === 'bazi' ? '生成命盘' : '静心，抽取牌面',
          exact: true,
        })
        .click();
      await expect(page.locator('.result-reading')).toBeVisible();
      await page.locator('.result-reading').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `.local/readings/${tool}-reading-${width}.png` });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
    await page.close();
  }
  console.log('21 reading screenshots created; 3 viewport flows passed.');
} finally {
  await browser.close();
}
