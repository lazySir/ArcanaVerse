import { test, expect, type Page } from '@playwright/test';

const notesKey = 'arcanaverse.decisions.v1';
const daysKey = 'arcanaverse.daily-entries.v1';
const draftKey = 'arcanaverse.decisions.draft.v1';
const date = '2026-12-15';
const stamp = '2026-11-28T05:30:00.000Z';
const note = {
  id: 'a&b# 1',
  title: '周末去哪里读书？',
  reviewDate: '2026-11-30',
  status: 'open',
  nextAction: '比较两个图书馆',
  facts: '私人材料',
  unknowns: '',
  priorities: '',
  reviewNotes: '',
  createdAt: stamp,
  updatedAt: stamp,
  options: Array.from({ length: 2 }, () => ({ name: '', costs: '', benefits: '' })),
};
const day = { date, cardId: '', action: '晨跑十分钟', reflection: '', updatedAt: stamp };
async function start(page: Page, values: Record<string, string> = {}) {
  await page.clock.setFixedTime(new Date('2026-12-14T16:00:00.000Z'));
  await page.goto('/');
  await page.evaluate((data) => {
    for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value);
  }, values);
  await page.goto('/#/space/actions');
  await expect(page.getByRole('heading', { name: '行动回顾', exact: true })).toBeVisible();
  return page.locator('.action-review');
}

test('review a cross-month decision and a daily action, then return to a cleared list', async ({ page }) => {
  const panel = await start(page, { [notesKey]: JSON.stringify([note]), [daysKey]: JSON.stringify([day]) });
  await expect(panel.getByRole('button', { name: /待回顾\s*2/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.locator('li').first()).toContainText(note.title);
  await expect(panel).not.toContainText(note.facts);
  await panel.getByRole('link', { name: new RegExp(note.title) }).click();
  await expect(page.locator('#dn-review')).toBeFocused();
  await expect(page.locator('#dn-review')).toBeInViewport();
  await page.locator('#dn-review').fill('北馆有安静的阅览室');
  await page.getByRole('button', { name: '保存并标为已复盘' }).click();
  await expect(page.locator('#dn-status')).toHaveValue('reviewed');
  await page.getByRole('link', { name: '返回行动回顾' }).click();
  await expect(panel.locator('li')).toHaveCount(1);
  await panel.getByRole('link', { name: /晨跑十分钟/ }).click();
  await expect(page.locator('#daily-reflection')).toBeFocused();
  await expect(page.locator('#daily-reflection')).toBeInViewport();
  await page.locator('#daily-reflection').fill('跑完精神不错');
  await page.getByRole('button', { name: '保存这一天的记录' }).click();
  await page.getByRole('link', { name: '返回行动回顾' }).click();
  await expect(panel.getByRole('button', { name: /待回顾\s*0/ })).toBeVisible();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), notesKey)).toMatchObject(
    [{ ...note, updatedAt: expect.any(String), reviewNotes: '北馆有安静的阅览室', status: 'reviewed' }],
  );
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), daysKey)).toMatchObject([
    { ...day, updatedAt: expect.any(String), reflection: '跑完精神不错' },
  ]);
});

test('date groups, a private search and a draft switch work on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 650 });
  const draft = { ...note, id: 'draft', title: '草稿里的问题' };
  const panel = await start(page, {
    [notesKey]: JSON.stringify([
      note,
      { ...note, id: 'two', title: '下月的活动', reviewDate: '2027-01-05' },
      { ...note, id: 'three', title: '待定的活动', reviewDate: '', nextAction: 'A'.repeat(4000) },
    ]),
    [draftKey]: JSON.stringify(draft),
  });
  await expect(panel).not.toContainText(draft.title);
  await panel.getByRole('button', { name: /已排期\s*1/ }).click();
  await expect(panel).toContainText('下月的活动');
  await panel.getByRole('button', { name: /未定日期\s*1/ }).click();
  await expect(panel).toContainText('待定的活动');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const search = panel.getByRole('searchbox');
  await search.fill('图书馆');
  await expect(panel).toContainText('没有匹配');
  await expect(page).toHaveURL(/#\/space\/actions$/);
  await panel.getByRole('button', { name: /待回顾\s*1/ }).click();
  await panel.getByRole('link', { name: new RegExp(note.title) }).click();
  await expect(page.locator('#dn-title')).toHaveValue(draft.title);
  await expect(page.locator('#dn-review')).not.toBeFocused();
  await page.getByRole('button', { name: '保存并继续' }).click();
  await expect(page.locator('#dn-review')).toBeFocused();
  await expect(page.locator('#dn-title')).toHaveValue(note.title);
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) || '[]').map((item: { id: string }) => item.id),
      notesKey,
    ),
  ).toEqual([draft.id, note.id, 'two', 'three']);
});

test('an unreadable source cannot claim zero, and a repair or another tab updates the list', async ({
  page,
  context,
}) => {
  const panel = await start(page, { [notesKey]: 'bad' });
  await expect(panel.getByRole('alert')).toContainText('手记');
  await expect(panel.getByRole('link', { name: '去备份与恢复' })).toBeVisible();
  await expect(panel.getByRole('button', { name: /待回顾/ })).toHaveCount(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), notesKey)).toBe('bad');
  await page.evaluate((key) => localStorage.removeItem(key), notesKey);
  await panel.getByRole('button', { name: '重新读取' }).click();
  await expect(panel.getByRole('button', { name: /待回顾\s*0/ })).toBeVisible();
  const editor = await context.newPage();
  await editor.goto('/');
  await editor.evaluate(({ key, day }) => localStorage.setItem(key, JSON.stringify([day])), {
    key: daysKey,
    day,
  });
  await expect(panel).toContainText(day.action);
  await editor.evaluate(() => localStorage.clear());
  await expect(panel).not.toContainText(day.action);
});

test('a scheduled note becomes due at midnight in UTC+8 when returning to the page', async ({ page }) => {
  const panel = await start(page, { [notesKey]: JSON.stringify([{ ...note, reviewDate: '2026-12-16' }]) });
  await expect(panel.getByRole('button', { name: /待回顾\s*0/ })).toBeVisible();
  await page.clock.setFixedTime(new Date('2026-12-15T16:00:00.000Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(panel.getByRole('button', { name: /待回顾\s*1/ })).toBeVisible();
  await expect(panel).toContainText(note.title);
});

test('a late review save and a stale deletion cannot erase a newer daily record', async ({
  page,
  context,
}) => {
  const panel = await start(page, { [daysKey]: JSON.stringify([day]) });
  await panel.getByRole('link', { name: /晨跑十分钟/ }).click();
  await expect(page.locator('#daily-reflection')).toBeFocused();
  const other = await context.newPage();
  await other.goto('/');
  const edited = { ...day, reflection: '另一个窗口里已保存的回顾' };
  const change = () =>
    other.evaluate(({ key, edited }) => localStorage.setItem(key, JSON.stringify([edited])), {
      key: daysKey,
      edited,
    });
  const readSaved = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), daysKey);
  await change();
  await page.locator('#daily-reflection').fill('新补充的回顾');
  await page.getByRole('button', { name: '保存这一天的记录' }).click();
  expect(await readSaved()).toEqual([edited]);
  await expect(page.locator('#daily-reflection')).toHaveValue('新补充的回顾');
  await expect(page.getByRole('alert')).toContainText('其他页面');
  await page.getByRole('button', { name: `删除${date}的回顾记录` }).click();
  await page.getByRole('button', { name: '确认删除回顾记录' }).click();
  expect(await readSaved()).toEqual([edited]);
  await page.reload();
  await expect(page.locator('#daily-reflection')).toHaveValue('新补充的回顾');
  await page.getByRole('button', { name: '保存这一天的记录' }).click();
  expect(await readSaved()).toEqual([edited]);
  await page.getByText('查看本机版本', { exact: true }).click();
  await expect(page.locator('.today-error details')).toContainText(edited.reflection);
  await page.getByRole('button', { name: '放弃本页修改并重新读取' }).click();
  await expect(page.locator('#daily-reflection')).toHaveValue(edited.reflection);
  expect(await readSaved()).toEqual([edited]);
});

test('an explicitly selected review stays on its original date across midnight', async ({ page }) => {
  const panel = await start(page, { [daysKey]: JSON.stringify([day]) });
  await panel.getByRole('link', { name: /晨跑十分钟/ }).click();
  await expect(page.locator('#daily-reflection')).toBeFocused();
  await page.locator('#daily-reflection').fill('我还在写昨天的结果');
  await page.clock.setFixedTime(new Date('2026-12-15T16:00:00.000Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByRole('heading', { name: /日期解读/ })).toBeVisible();
  await expect(page.locator('#daily-date')).toHaveValue(date);
  await expect(page.locator('#daily-reflection')).toHaveValue('我还在写昨天的结果');
});

test('schedule an undated decision from its review link without closing it', async ({ page }) => {
  const panel = await start(page, { [notesKey]: JSON.stringify([{ ...note, reviewDate: '' }]) });
  await panel.getByRole('button', { name: /未定日期/ }).click();
  await panel.getByRole('link', { name: /定日期/ }).click();
  await expect(page.locator('#dn-review-date')).toBeFocused();
  await page.locator('#dn-review-date').fill('2027-02-16');
  await page.getByRole('button', { name: '保存复盘日期', exact: true }).click();
  await expect(page.locator('#dn-status')).toHaveValue('open');
  await page.getByRole('link', { name: '返回行动回顾' }).click();
  await panel.getByRole('button', { name: /已排期\s*1/ }).click();
  await expect(panel.locator('.ar-list')).toContainText('2027-02-16');
  await expect(panel.locator('.ar-list')).toContainText(note.title);
});

test('a quick review detects changes to the source and brings the recovery options into view', async ({
  page,
}) => {
  const panel = await start(page, { [notesKey]: JSON.stringify([note]) });
  await panel.getByRole('link', { name: new RegExp(note.title) }).click();
  await page.locator('#dn-review').fill('这一页的笔记');
  const newer = { ...note, reviewNotes: '其他窗口刚刚写下的结果' };
  await page.evaluate(({ notesKey, newer }) => localStorage.setItem(notesKey, JSON.stringify([newer])), {
    notesKey,
    newer,
  });
  await page.getByRole('button', { name: '保存并标为已复盘' }).click();
  await expect(page.getByRole('button', { name: '另存为新手记' })).toBeInViewport();
  await expect(page.locator('#dn-review')).toHaveValue('这一页的笔记');
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), notesKey)).toEqual([
    newer,
  ]);
});
