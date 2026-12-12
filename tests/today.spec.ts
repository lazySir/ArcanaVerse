import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-12T04:00:00Z') });
});
test('today has an honest public state then a date-driven personal reading with actionable focus', async ({
  page,
}) => {
  await page.goto('/#/today');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今日解读');
  await expect(page.getByLabel('查看日期 · UTC+08:00')).toHaveValue('2026-12-12');
  await expect(page.getByLabel('出生日期 · 公历东八区')).toHaveValue('');
  await expect(page.locator('.today-theme-label')).toHaveCount(0);
  await page.getByLabel('出生日期 · 公历东八区').fill('2000-01-07');
  await page.getByRole('button', { name: '生成我的流日解读' }).click();
  await page.getByLabel('查看日期 · UTC+08:00').fill('2000-01-07');
  await expect(page.locator('.today-theme-label')).toContainText('比肩主题');
  await page.getByRole('button', { name: '关系与沟通', exact: true }).click();
  await expect(page.locator('.today-action')).toContainText('具体请求');
  await page.getByRole('button', { name: '放进我的今日行动' }).click();
  await expect(page.getByLabel('我准备做的一件事')).toHaveValue(/具体请求/);
  await page.getByText('为什么是这个主题？', { exact: true }).click();
  await expect(page.locator('.today-reason').first()).toContainText('甲子');
  await page.getByLabel('查看日期 · UTC+08:00').fill('2000-01-09');
  await expect(page.locator('.today-theme-label')).toContainText('食神主题');
  await expect(page.locator('.today-action')).not.toContainText('具体请求');
  await page.reload();
  await expect(page.locator('.today-theme-label')).toContainText('日干 甲');
  await page.getByRole('button', { name: '删除当前出生档案' }).click();
  await expect(page.getByLabel('出生日期 · 公历东八区')).toHaveValue('');
});
test('daily card persists per date and day notes survive refresh, can be reviewed and exported', async ({
  page,
}) => {
  await page.goto('/#/today');
  await page.getByRole('button', { name: '抽取这一天的一张牌' }).click();
  const cardId = await page.locator('.today-tarot').getAttribute('data-card-id');
  await expect(page.getByRole('region', { name: '结果解读' })).toBeVisible();
  await page.getByLabel('我准备做的一件事').fill('确认一个真实的截止日期。');
  await page.getByRole('button', { name: '保存这一天的记录' }).click();
  await page.reload();
  await expect(page.locator('.today-tarot')).toHaveAttribute('data-card-id', cardId!);
  await expect(page.getByLabel('我准备做的一件事')).toHaveValue('确认一个真实的截止日期。');
  await page.getByLabel('回过头看，实际怎样？').fill('已经向同事核实，截止是周五。');
  await page.getByRole('button', { name: '保存这一天的记录' }).click();
  await expect(page.locator('.today-history-open')).toContainText('已填写回顾');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出当前内容', exact: true }).click();
  expect((await downloading).suggestedFilename()).toContain('ArcanaVerse-day-2026-12-12');
  await page.getByRole('button', { name: '删除2026-12-12的回顾记录' }).click();
  await page.getByRole('button', { name: '保留记录', exact: true }).click();
  await expect(page.locator('.today-history-open')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
test('blocked storage preserves editing across routes and corrupted stores are never overwritten', async ({
  page,
}) => {
  await page.goto('/#/today');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.getByLabel('我准备做的一件事').fill('留在页面内的行动');
  await page.getByRole('button', { name: '保存这一天的记录' }).click();
  await expect(page.getByRole('alert')).toContainText('保存未成功');
  await page.evaluate(() => {
    window.location.hash = '/workshop';
  });
  await page.evaluate(() => {
    window.location.hash = '/today';
  });
  await expect(page.getByLabel('我准备做的一件事')).toHaveValue('留在页面内的行动');
  expect(
    await page.evaluate(() => window.dispatchEvent(new Event('beforeunload', { cancelable: true }))),
  ).toBe(false);
});
test('today refreshes at Shanghai midnight while leaving an intentionally selected past date alone', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-12T15:59:50Z'));
  await page.goto('/#/today');
  await expect(page.getByLabel('查看日期 · UTC+08:00')).toHaveValue('2026-12-12');
  await page.clock.setFixedTime(new Date('2026-12-12T16:00:10Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByLabel('查看日期 · UTC+08:00')).toHaveValue('2026-12-13');
  await page.getByLabel('查看日期 · UTC+08:00').fill('2026-12-01');
  await page.clock.setFixedTime(new Date('2026-12-13T16:00:10Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByLabel('查看日期 · UTC+08:00')).toHaveValue('2026-12-01');
});
