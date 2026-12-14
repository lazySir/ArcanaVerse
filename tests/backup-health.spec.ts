import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const bookmarks = 'arcanaverse.bookmarks.v1';
const broken = '["ziwei", null, "请保留这个原文"]';

test('damaged bookmarks cannot be overwritten and can be exported without touching other data', async ({
  page,
}) => {
  await page.goto('/#/library');
  await page.evaluate(({ bookmarks, broken }) => localStorage.setItem(bookmarks, broken), {
    bookmarks,
    broken,
  });
  await page.getByRole('button', { name: '收藏紫微斗数', exact: true }).click();
  expect(await page.evaluate((key) => localStorage.getItem(key), bookmarks)).toBe(broken);
  await expect(page.getByRole('status')).toContainText('已暂停');
  await page.goto('/#/records');
  await page.getByRole('button', { name: /知识收藏/ }).click();
  await expect(page.getByText('为你的知识地图，留下第一枚书签。')).toHaveCount(0);
  const alert = page.getByRole('region', { name: '知识收藏读取异常' });
  await expect(alert).toContainText('原始数据');
  const download = page.waitForEvent('download');
  await alert.getByRole('button', { name: '导出收藏原文' }).click();
  expect(JSON.parse(await readFile(await (await download).path(), 'utf8'))).toEqual({
    key: bookmarks,
    raw: broken,
  });
  await page.evaluate((key) => localStorage.setItem(key, '["ziwei"]'), bookmarks);
  await alert.getByRole('button', { name: '重新读取收藏' }).click();
  await expect(page.locator('.knowledge-card').filter({ hasText: '紫微斗数' })).toBeVisible();
});

test('backup counts follow other tabs, flag damaged sources and only export the chosen raw data', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 840 });
  await page.goto('/#/space/backup');
  const inventory = page.getByRole('region', { name: '本机数据清单' });
  await expect(inventory).toContainText('暂无可备份内容');
  const other = await context.newPage();
  await other.goto('/#/library');
  await other.getByRole('button', { name: '收藏紫微斗数', exact: true }).click();
  await expect(inventory).toContainText('共 1 项');
  await inventory.getByRole('button', { name: '查看明细' }).click();
  await expect(inventory.locator('li').filter({ hasText: '知识收藏' })).toContainText('1');
  await other.evaluate(({ bookmarks, broken }) => localStorage.setItem(bookmarks, broken), {
    bookmarks,
    broken,
  });
  await expect(inventory.getByRole('alert')).toContainText('知识收藏');
  await expect(inventory).not.toContainText('请保留这个原文');
  await page.getByLabel('设置备份密码').fill('备份测试 1234');
  await page.getByLabel('再次输入密码').fill('备份测试 1234');
  await expect(page.getByRole('button', { name: '生成并下载加密备份' })).toBeDisabled();
  const download = page.waitForEvent('download');
  await inventory.getByRole('button', { name: '导出知识收藏原文' }).click();
  expect(JSON.parse(await readFile(await (await download).path(), 'utf8'))).toEqual({
    key: bookmarks,
    raw: broken,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await other.evaluate((key) => localStorage.setItem(key, '["ziwei","iching"]'), bookmarks);
  await expect(inventory).toContainText('共 2 项');
  await expect(page.getByRole('button', { name: '生成并下载加密备份' })).toBeEnabled();
});

test('unsaved feedback stays with the original daily reading and can be recovered after a new reading', async ({
  page,
}) => {
  await page.goto('/#/today?date=2026-02-06');
  await page.locator('#daily-action').fill('确认行程');
  const save = page.getByRole('button', { name: '保存这一天的记录' });
  await save.click();
  const feedback = page.locator('.reading-feedback');
  const field = feedback.getByLabel(/后来发生了什么/);
  await field.fill('这段话只属于第一次回顾');
  await page.locator('#daily-action').fill('确认行程并核对车票');
  await save.click();
  await expect(field).toHaveValue('这段话只属于第一次回顾');
  await page.getByRole('button', { name: '塔罗问今日', exact: true }).click();
  await page.getByLabel('今天想问什么？').fill('新的问题');
  await page.getByRole('combobox', { name: '这次关注的方面', exact: true }).selectOption('work');
  await page.getByRole('button', { name: '抽三张牌，看今日', exact: true }).click();
  await save.click();
  await expect(feedback).toContainText('上一次测算的反馈草稿');
  await expect(feedback.getByRole('button', { name: '保存反馈' })).toHaveCount(0);
  await feedback.getByText('查看旧草稿', { exact: true }).click();
  await expect(feedback).toContainText('这段话只属于第一次回顾');
  await feedback.getByRole('button', { name: '放弃旧草稿' }).click();
  await expect(field).toHaveValue('');
  expect(await page.evaluate(() => localStorage.getItem('arcanaverse.feedback.v1'))).toBeNull();
});
