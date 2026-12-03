import { chromium } from 'playwright';
import { expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const baseUrl = process.env.ARCANA_TEST_URL || 'http://127.0.0.1:5174';
const browser = await chromium.launch({ headless: true }),
  report = [];
await mkdir('test-results', { recursive: true });
try {
  for (const [size, viewport] of [
    ['desktop', { width: 1440, height: 1050 }],
    ['mobile', { width: 390, height: 844 }],
  ]) {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const latest = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0]);
    for (const tool of [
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
      await page.goto(`${baseUrl}/#/workshop/${tool}`);
      const panel = page.locator('.west-tool');
      await expect(panel).toBeVisible();
      const before = await page.evaluate(
        () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]').length,
      );
      if (['astrology', 'natal', 'transit', 'synastry', 'composite', 'vedic'].includes(tool)) {
        await panel.getByRole('button', { name: /^生成/ }).click();
        await expect(panel.locator('.result-panel')).toBeVisible();
        expect(await panel.locator('.west-error').count()).toBe(0);
        if (tool !== 'composite') {
          await expect(panel.locator('.west-house-results')).toContainText('上升 ASC');
          await panel.locator('.west-detail summary').click();
          expect(await panel.locator('.west-detail .data-table').first().locator('tbody tr').count()).toBe(
            12,
          );
        }
        if (tool === 'vedic') expect(await panel.locator('.west-dasha tbody tr').count()).toBe(9);
      } else if (tool === 'tarot') {
        await panel.locator('textarea').fill('抽取时的问题');
        await panel.getByRole('button', { name: '静心，抽取牌面' }).click();
        expect(await panel.locator('.west-tarot-card.revealed').count()).toBe(3);
        await panel.locator('textarea').fill('后改的问题');
        await expect(panel.locator('.west-save-row')).toContainText('抽取时的问题');
      } else if (tool === 'numerology') {
        await panel.getByRole('button', { name: '计算与展开' }).click();
        await expect(panel.locator('.west-number-result')).toBeVisible();
      } else if (tool === 'dice') {
        await panel.getByRole('button', { name: '投掷三枚骰子' }).click();
        await expect(panel.locator('.result-panel')).toBeVisible();
      } else if (tool === 'runes') {
        await panel.getByRole('button', { name: '抽取符文' }).click();
        expect(await panel.locator('.west-rune').count()).toBe(1);
      } else if (tool === 'kabbalah') {
        await panel.locator('.west-sefirot-list button').nth(1).click();
        await panel.locator('textarea').fill('阅读札记：概念与个人联想分别记录。');
      } else if (tool === 'crystals') {
        await panel.locator('.west-mineral-tabs button').nth(1).click();
        await panel.locator('textarea').fill('观察札记：颜色与结构。');
      }
      await panel.getByRole('button', { name: '收藏这次探索', exact: true }).click();
      await expect(panel.getByRole('button', { name: '已收藏', exact: true })).toBeVisible();
      const saved = await latest();
      expect(saved.tool).toBe(tool);
      expect(saved.data.provenance.rulesVersion).toBe('western-2026.12.03');
      expect(saved.data.provenance.sources.length).toBeGreaterThan(0);
      expect(
        await page.evaluate(() => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]').length),
      ).toBe(before + 1);
      if (tool === 'vedic') {
        expect(saved.data.dasha.periods.length).toBe(9);
        expect(saved.data.housesA.cusps.length).toBe(12);
      }
      if (tool === 'tarot') expect(saved.data.question).toBe('抽取时的问题');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        `${size}/${tool} overflow`,
      ).toBe(true);
      await page.screenshot({ path: `test-results/western-${tool}-${size}.png`, fullPage: true });
      if (['astrology', 'natal', 'transit', 'synastry', 'composite', 'vedic'].includes(tool)) {
        await panel.getByLabel('第一时间', { exact: true }).fill('12:01');
        await expect(panel.locator('.result-panel')).toHaveCount(0);
      } else if (tool === 'numerology') {
        await panel.locator('input[type=date]').fill('2000-09-29');
        await expect(panel.locator('.result-panel')).toHaveCount(0);
      } else if (['kabbalah', 'crystals'].includes(tool)) {
        await panel.locator('textarea').fill('修改后的笔记');
        await expect(panel.getByRole('button', { name: '收藏这次探索', exact: true })).toBeVisible();
      }
      report.push({ viewport: size, tool, saved: true, provenance: true, noOverflow: true });
    }
    await page.goto(`${baseUrl}/#/workshop/natal`);
    const panel = page.locator('.west-tool');
    await panel.getByLabel('第一纬度', { exact: true }).fill('88');
    await panel.getByRole('button', { name: /^生成/ }).click();
    await expect(panel.locator('.west-error')).toContainText('66');
    await expect(panel.locator('.result-panel')).toHaveCount(0);
    await panel.getByLabel('宫位计算', { exact: true }).selectOption('none');
    await panel.getByRole('button', { name: /^生成/ }).click();
    await expect(panel.locator('.result-panel')).toBeVisible();
    await expect(panel.locator('.west-house-results')).toHaveCount(0);
    await page.goto(`${baseUrl}/#/workshop/vedic`);
    await panel.getByLabel('岁差基准', { exact: true }).selectOption('manual');
    await panel.getByRole('button', { name: /^生成/ }).click();
    await expect(panel.locator('.result-panel')).toHaveCount(0);
    await panel.getByLabel('手动岁差值', { exact: true }).fill('24');
    await panel.getByLabel('大运年长', { exact: true }).selectOption('360');
    await panel.getByLabel('宫位计算', { exact: true }).selectOption('equal');
    await panel.getByRole('button', { name: /^生成/ }).click();
    await expect(panel.locator('.west-dasha')).toContainText('一约定年 = 360 日');
    await panel.getByRole('button', { name: '收藏这次探索', exact: true }).click();
    const saved = await latest();
    expect(saved.data.ayanamsa).toBe(24);
    expect(saved.data.housesA.cusps[0]).toBe(saved.data.housesA.ascendant);
    expect(saved.data.dasha.yearDays).toBe(360);
    expect(errors).toEqual([]);
    report.push({
      viewport: size,
      validation: 'polar rejected; no-house fallback; required manual value; equal houses; 360-day year',
      pageErrors: errors,
    });
    await context.close();
  }
  await writeFile('test-results/western-smoke-report.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ passed: report.length, report: 'test-results/western-smoke-report.json' }));
} finally {
  await browser.close();
}
