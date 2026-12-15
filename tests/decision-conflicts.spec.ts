import { test, expect, type Page } from '@playwright/test';

const notesKey = 'arcanaverse.decisions.v1';
const draftKey = 'arcanaverse.decisions.draft.v1';
const saved = {
  id: 'route',
  title: '早高峰改走哪条路线？',
  reviewDate: '2026-12-14',
  status: 'open',
  nextAction: '试走一次',
  facts: '',
  unknowns: '',
  priorities: '',
  reviewNotes: '',
  createdAt: '2026-11-30T00:00:00.000Z',
  updatedAt: '2026-11-30T00:00:00.000Z',
  options: Array.from({ length: 2 }, () => ({ name: '', costs: '', benefits: '' })),
};
async function openSaved(page: Page) {
  await page.goto('/');
  await page.evaluate(({ key, saved }) => localStorage.setItem(key, JSON.stringify([saved])), {
    key: notesKey,
    saved,
  });
  await page.goto('/#/decisions?note=route');
  await expect(page.locator('#dn-title')).toHaveValue(saved.title);
}
const save = (page: Page) => page.getByRole('button', { name: '保存手记', exact: true }).click();
const readNotes = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), notesKey);
const readDraft = (page: Page) => page.evaluate((key) => localStorage.getItem(key), draftKey);

test('a stale editor cannot undo another tab’s review and can save its changes as a separate note', async ({
  page,
  context,
}) => {
  await openSaved(page);
  const second = await context.newPage();
  await second.goto('/#/decisions?note=route');
  await expect(second.locator('#dn-title')).toHaveValue(saved.title);
  await page.locator('#dn-review').fill('已经实测，全程 38 分钟');
  await page.locator('#dn-status').selectOption('reviewed');
  await save(page);
  const reviewed = await readNotes(page);
  await second.locator('#dn-facts').fill('另一页的资料');
  await save(second);
  expect(await readNotes(second)).toEqual(reviewed);
  await expect(second.getByRole('alert')).toContainText('已在其他页面');
  await expect(second.locator('#dn-facts')).toHaveValue('另一页的资料');
  await second.getByText('查看本机版本', { exact: true }).click();
  await expect(second.locator('.dn-conflict-actions details')).toContainText('已经实测，全程 38 分钟');
  await expect(second.locator('#dn-facts')).toHaveValue('另一页的资料');
  await second.getByRole('button', { name: '另存为新手记' }).click();
  const notes = await readNotes(page);
  expect(notes).toHaveLength(2);
  expect(notes[1]).toEqual(reviewed[0]);
  expect(notes[0]).toMatchObject({ facts: '另一页的资料', status: 'open' });
  expect(notes[0].id).not.toBe('route');
});

test('a competing editor neither replaces nor clears another new draft on save', async ({
  page,
  context,
}) => {
  await page.goto('/#/decisions');
  await expect(page.locator('#dn-title')).toBeVisible();
  const second = await context.newPage();
  await second.goto('/#/decisions');
  await expect(second.locator('#dn-title')).toBeVisible();
  await page.locator('#dn-title').fill('在第一个页面写到一半');
  await expect.poll(() => readDraft(page)).toContain('在第一个页面写到一半');
  const before = await readDraft(page);
  await second.locator('#dn-title').fill('另一件事');
  await expect(second.locator('.dn-draft-status')).toContainText('只在本页');
  expect(await readDraft(second)).toBe(before);
  await save(second);
  expect((await readNotes(second))[0].title).toBe('另一件事');
  expect(await readDraft(page)).toBe(before);
  await save(page);
  expect((await readNotes(page)).map((n: typeof saved) => n.title)).toEqual([
    '在第一个页面写到一半',
    '另一件事',
  ]);
  expect(await readDraft(page)).toBeNull();
});

test('deletion confirmation applies only to the snapshot originally displayed', async ({ page }) => {
  await openSaved(page);
  await page.getByRole('button', { name: /删除手记：早高峰/ }).click();
  const next = { ...saved, reviewNotes: '刚刚补上的实测内容' };
  await page.evaluate(({ key, next }) => localStorage.setItem(key, JSON.stringify([next])), {
    key: notesKey,
    next,
  });
  await page.getByRole('button', { name: '确认删除手记' }).click();
  expect(await readNotes(page)).toEqual([next]);
  await expect(page.getByRole('alert')).toContainText('删除已取消');
});

test('an unreadable draft survives opening, editing and saving another note', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((key) => localStorage.setItem(key, '{保留这份草稿'), draftKey);
  await page.goto('/#/decisions');
  await page.locator('#dn-title').fill('新笔记');
  await save(page);
  expect((await readNotes(page))[0].title).toBe('新笔记');
  expect(await readDraft(page)).toBe('{保留这份草稿');
});

test('a deleted note is not silently recreated by an older editor', async ({ page }) => {
  await openSaved(page);
  await page.locator('#dn-action').fill('整理时刻表');
  await page.evaluate((key) => localStorage.removeItem(key), notesKey);
  await save(page);
  expect(await readNotes(page)).toEqual([]);
  await expect(page.getByRole('button', { name: '另存为新手记' })).toBeVisible();
});

test('a recovered edit remembers its original note across reloads, even after deletion elsewhere', async ({
  page,
}) => {
  await openSaved(page);
  await page.locator('#dn-unknowns').fill('仍需查证');
  await expect.poll(() => readDraft(page)).toContain('仍需查证');
  await page.evaluate((key) => localStorage.removeItem(key), notesKey);
  await page.reload();
  await expect(page.locator('#dn-unknowns')).toHaveValue('仍需查证');
  await save(page);
  expect(await readNotes(page)).toEqual([]);
  await expect(page.getByRole('button', { name: '另存为新手记' })).toBeVisible();
});

test('saving an unrelated edit cannot keep a duplicate-ID collection in live storage', async ({ page }) => {
  await page.goto('/');
  const broken = JSON.stringify([saved, { ...saved, title: '重复的另一份' }]);
  await page.evaluate(({ key, broken }) => localStorage.setItem(key, broken), { key: notesKey, broken });
  await page.goto('/#/decisions');
  await page.locator('#dn-title').fill('新笔记');
  await save(page);
  expect(await page.evaluate((key) => localStorage.getItem(key), notesKey)).toBe(broken);
  await expect(page.getByRole('alert')).toContainText('编号重复');
});
