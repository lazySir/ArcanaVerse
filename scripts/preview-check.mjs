import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 1050 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
await page.goto(process.env.ARCANA_TEST_URL || 'http://127.0.0.1:4174');
await page.locator('.tool-card').first().waitFor();
await page.evaluate(() => document.fonts.ready);
await fs.mkdir('.local/screenshots', { recursive: true });
await page.screenshot({
  path: '.local/screenshots/home-desktop.png',
  fullPage: true,
  animations: 'disabled',
});
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: '.local/screenshots/home-mobile.png', fullPage: true, animations: 'disabled' });
console.log(await page.locator('h1').innerText());
await browser.close();
