import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const baseUrl = process.env.ARCANA_TEST_URL || 'http://127.0.0.1:4174';
await mkdir('.local/readings', { recursive: true });
const browser = await chromium.launch();
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 950 }, reducedMotion: 'reduce' });
    await page.goto(`${baseUrl}/#/today`);
    await expect(page.getByRole('group', { name: '选择测算方式' })).toBeVisible();
    await page.screenshot({ path: `.local/readings/today-public-${width}.png`, fullPage: true });
    await page.getByRole('button', { name: '八字看今日', exact: true }).click();
    await page.getByLabel('出生日期 · 公历东八区').fill('2000-01-07');
    await page.getByLabel('出生时间 · 东八区').fill('04:00');
    await page.getByRole('combobox', { name: '传统排运参数', exact: true }).selectOption('female');
    await page.getByRole('button', { name: '排出八字，看今日' }).click();
    await expect(page.getByRole('region', { name: '今日测算结果' })).toBeVisible();
    await page.screenshot({ path: `.local/readings/today-personal-${width}.png`, fullPage: true });
    await page.locator('.daily-method-result').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `.local/readings/today-theme-${width}.png` });
    await page.getByRole('button', { name: '把本次的宜记下来' }).click();
    await expect(page.getByLabel('我准备做的一件事')).not.toHaveValue('');
    await page.locator('.today-journal').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `.local/readings/today-action-${width}.png` });
    for (const method of ['tarot', 'meihua']) {
      await page
        .getByRole('button', { name: method === 'tarot' ? '塔罗问今日' : '梅花看今日', exact: true })
        .click();
      await page.getByLabel('今天想问什么？').fill('今天怎样推进手头的一件事？');
      if (method === 'meihua') {
        await page.getByLabel('第一个数').fill('7');
        await page.getByLabel('第二个数').fill('12');
      }
      await page
        .getByRole('button', { name: method === 'tarot' ? '抽三张牌，看今日' : '以数起卦，看今日' })
        .click();
      const result = page.getByRole('region', { name: '今日测算结果', exact: true });
      await expect(result).toBeVisible();
      await result.screenshot({ path: '.local/readings/today-' + method + '-' + width + '.png' });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
    await page.evaluate(() =>
      localStorage.setItem(
        'arcanaverse.daily-entries.v1',
        JSON.stringify([
          {
            date: '2026-12-09',
            cardId: '',
            action: '核实会议时间',
            reflection: '已经向组织者确认',
            updatedAt: '2026-12-09T12:00:00.000Z',
            reading: {
              version: 'preview',
              birthDate: '2000-01-07',
              dayMaster: '甲',
              god: '比肩',
              title: '明确分工',
              focus: 'relationships',
            },
          },
          {
            date: '2026-12-11',
            cardId: '',
            action: '整理本周计划',
            reflection: '',
            updatedAt: '2026-12-11T12:00:00.000Z',
          },
        ]),
      ),
    );
    await page.reload();
    await page.locator('.today-weekly').scrollIntoViewIfNeeded();
    await page
      .locator('.today-weekly')
      .screenshot({ path: '.local/readings/today-weekly-' + width + '.png' });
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
  console.log('30 reading screenshots created; 3 methods and 3 viewport flows passed.');
} finally {
  await browser.close();
}
