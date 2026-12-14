import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const key = 'arcanaverse.profiles.v1';
const one = {
  id: 'one',
  name: '小宁',
  tag: '自己',
  date: '2000-01-07',
  time: '12:00',
  city: '北京',
  longitude: 116.4,
  latitude: 39.9,
  timeZone: 'Asia/Shanghai',
  daySect: 2,
  luckSect: 2,
  clockBasis: 'utc8',
  gender: 'female',
  disambiguation: 'reject',
  events: [],
};
const two = { ...one, name: '小禾', tag: '朋友', id: 'two', gender: 'male', date: '2000-01-13' };
const profiles = { profiles: [one, two], activeId: 'one' };
async function seed(page: Page) {
  await page.goto('/#/explore');
  await page.evaluate(({ key, profiles }) => localStorage.setItem(key, JSON.stringify(profiles)), {
    key,
    profiles,
  });
}

test('paired reading checks both charts and carries a selected communication topic to three empty positions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await seed(page);
  await page.goto('/#/space/relationships');
  const report = page.locator('.pair-report');
  const run = report.getByRole('button', { name: '生成关系分析' });
  await report.getByLabel('乙方档案').selectOption('one');
  await run.click();
  await expect(report.getByRole('alert')).toContainText('不同');
  await report.getByLabel('乙方档案').selectOption('two');
  await report.getByLabel('关系类型').selectOption('friends');
  await run.click();
  const output = report.locator('.pair-results');
  for (const text of ['甲子', '庚午', '六冲', '紫微', '生命路径数', '组合盘', '双向落宫'])
    await expect(output).toContainText(text);
  await expect(output.locator('.pair-list').first().locator('li').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const question = await output.locator('blockquote').innerText();
  await output.getByRole('button', { name: /关系塔罗/ }).click();
  await expect(page.locator('.tarot-setup select').first()).toHaveValue('relationship');
  await expect(page.locator('.card-back')).toHaveCount(3);
  await expect(page.locator('.west-tool textarea')).toHaveValue(question.slice(1, -1));
  await page.goto('/#/workshop/synastry');
  await page.getByLabel('第一张星盘 · 带入档案').selectOption('one');
  await page.getByLabel('第二张星盘 · 带入档案').selectOption('two');
  await expect(page.getByLabel('第一日期')).toHaveValue(one.date);
  await expect(page.getByLabel('第二日期')).toHaveValue(two.date);
});
test('encrypted file restores missing profiles only after confirmation and leaves conflicting snapshots unchanged', async ({
  page,
}) => {
  await seed(page);
  await page.goto('/#/space/backup');
  const password = '只用于测试 123456';
  await page.getByLabel('设置备份密码').fill(password);
  await page.getByLabel('再次输入密码').fill(password);
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: '生成并下载加密备份' }).click();
  const path = await (await downloaded).path();
  const data = await readFile(path, 'utf8');
  expect(data).not.toContain('小宁');
  expect(data).not.toContain(password);
  const local = { profiles: [{ ...one, name: '本机名称' }], activeId: one.id };
  await page.evaluate(({ key, local }) => localStorage.setItem(key, JSON.stringify(local)), { key, local });
  const file = page.locator('.backup-vault input[type=file]');
  await page.getByLabel('备份文件密码').fill('错误的测试密码12345');
  await file.setInputFiles(path);
  await expect(page.locator('.backup-vault [role=alert]')).toContainText('密码不正确');
  await page.getByLabel('备份文件密码').fill(password);
  await file.setInputFiles(path);
  await expect(page.locator('.backup-vault-preview')).toContainText('冲突 1');
  const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), key);
  expect(await read()).toEqual(local);
  await page.getByRole('button', { name: '确认合并到本机' }).click();
  await expect(page.locator('.backup-vault [role=status]')).toContainText('已安全补入');
  expect(await read()).toEqual({ ...local, profiles: [...local.profiles, two] });
  await page.goto('/#/space/profiles');
  await expect(page.locator('.space-profile')).toHaveCount(2);
});
test('month review links directly to saved diary and leaves its historical snapshot untouched', async ({
  page,
}) => {
  await page.goto('/#/today?date=2024-02-06');
  await page.locator('#daily-action').fill('散步');
  await page.getByRole('button', { name: '保存这一天的记录' }).click();
  const raw = () => page.evaluate(() => localStorage.getItem('arcanaverse.daily-entries.v1'));
  const before = await raw();
  const section = page.locator('.reading-feedback');
  await section.getByText('有帮助', { exact: true }).click();
  await section.getByLabel(/后来发生了什么/).fill('走了半小时');
  await section.getByRole('checkbox').check();
  await section.getByRole('button', { name: '保存反馈' }).click();
  await expect(section).toContainText('已保存到本机反馈');
  expect(await raw()).toBe(before);
  await page.goto('/#/space/review');
  await page.locator('.month-review-picker input').fill('2024-02');
  await expect(page.locator('.month-review-items').first()).toContainText('有帮助');
  await page.locator('.month-review-item-link').first().click();
  await expect(page.locator('#daily-date')).toHaveValue('2024-02-06');
  await expect(section.locator('textarea')).toHaveValue('走了半小时');
  expect(await raw()).toBe(before);
});
test('structured questions, concise/pro views, snapshot comparison and learning exercises work locally', async ({
  page,
}) => {
  await page.goto('/#/workshop/iching');
  await page.getByRole('button', { name: '排出卦象', exact: true }).click();
  const reading = page.locator('.result-reading');
  await reading.getByRole('button', { name: '精简', exact: true }).click();
  await expect(reading.locator('.rr-evidence')).toHaveCount(0);
  await reading.getByRole('button', { name: '专业', exact: true }).click();
  await expect(reading.locator('.rr-evidence').first()).toBeVisible();
  await page.getByRole('button', { name: '保存记录', exact: true }).click();
  await reading.getByRole('button', { name: '为什么这样解读？' }).click();
  await expect(reading.locator('.rg-lead')).toBeVisible();
  await reading.getByRole('button', { name: '和上次有何不同？' }).click();
  await reading.locator('.rg-picker select').selectOption({ index: 1 });
  await expect(reading.locator('.rg-sides')).toContainText('所选记录');
  await reading.getByRole('link', { name: '去学习室' }).click();
  await expect(page.locator('.learn-subjects button')).toHaveCount(5);
  for (const button of await page.locator('.learn-subjects button').all()) {
    await button.click();
    await expect(page.locator('#learn-topic-title')).toHaveText((await button.innerText()).trim());
  }
  const exercise = page.locator('.learn-exercise');
  const original = await exercise.locator('p').first().innerText();
  await exercise.getByRole('group').getByRole('button').first().click();
  await expect(exercise.getByRole('status')).toBeVisible();
  await exercise.getByRole('button', { name: '换一道练习' }).click();
  await expect(exercise.locator('p').first()).not.toHaveText(original);
});
test('new questions preserve active decisions, and a daily question never draws on navigation', async ({
  page,
}) => {
  await page.goto('/#/decisions');
  await page.locator('#dn-title').fill('现有草稿');
  await page.goto('/#/ask/choice');
  await page.getByLabel('想讨论的问题').fill('新问题');
  await page.getByRole('button', { name: '带去决策手记' }).click();
  await expect(page.locator('#dn-title')).toHaveValue('现有草稿');
  await page.getByRole('button', { name: '替换为带来的问题' }).click();
  await expect(page.locator('#dn-title')).toHaveValue('新问题');
  await page.goto('/#/ask/recent');
  await page.getByLabel('想讨论的问题').fill('明天如何沟通？');
  await page.getByRole('button', { name: '带去今日梅花' }).click();
  await expect(page.locator('.dm-form textarea')).toHaveValue('明天如何沟通？');
  await expect(page.locator('.dm-boundary')).toHaveCount(0);
});
test('local AI requires explicit consent, sends exactly the preview and cannot change stored results', async ({
  page,
}) => {
  const payloads: unknown[] = [];
  let mode = 'ok';
  await page.route('http://127.0.0.1:11434/api/**', async (route) => {
    const req = route.request();
    payloads.push(req.postDataJSON());
    if (mode === 'error') return route.abort();
    if (req.url().endsWith('/show'))
      return route.fulfill({ json: { model_info: { 'general.architecture': 'test' } } });
    if (mode === 'pause') await new Promise((resolve) => setTimeout(resolve, 1700));
    return route.fulfill({ json: { message: { content: '先问对方什么时候有空。' } } });
  });
  await page.goto('/#/workshop/iching');
  await page.getByRole('button', { name: '排出卦象', exact: true }).click();
  const verdict = await page.locator('.rr-verdict').innerText();
  await page.getByRole('button', { name: '本机 AI 追问（可选）' }).click();
  await page.getByLabel('本地模型名称').fill('test:7b');
  await page.getByLabel('阅读摘要（可删改）').fill('只发送这一句。');
  await page.getByLabel('我的追问').fill('我该怎么做？');
  const preview = await page.locator('.local-preview p').textContent();
  expect(payloads).toEqual([]);
  const send = page.getByRole('button', { name: '确认发送给本机模型' });
  await send.click();
  await expect(page.locator('.local-answer')).toContainText('先问对方');
  expect(payloads).toEqual([
    { model: 'test:7b' },
    { model: 'test:7b', stream: false, messages: [{ role: 'user', content: preview }] },
  ]);
  mode = 'pause';
  await send.click();
  await page.getByRole('button', { name: '取消等待' }).click();
  await expect(page.locator('.local-session [role=alert]')).toContainText('已停止等待');
  mode = 'error';
  await send.click();
  await expect(page.locator('.local-session [role=alert]')).toContainText('无法连接');
  await expect(page.locator('.rr-verdict')).toHaveText(verdict);
});
