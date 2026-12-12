import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const ENTRIES_KEY = 'arcanaverse.daily-entries.v1';
const DRAFT_KEY = 'arcanaverse.daily-draft.v1';
const PROFILE_KEY = 'arcanaverse.daily-profile.v1';
const NOW = new Date('2026-12-12T04:00:00Z');

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: NOW });
});

test('editing a different date and saving preserve newer drafts from another tab', async ({
  page,
  context,
}) => {
  await page.goto('/#/today');
  await page.getByLabel('查看日期 · UTC+08:00').fill('2026-12-10');
  await page.getByLabel('我准备做的一件事').fill('日期X原先的行动');

  const second = await context.newPage();
  await second.clock.install({ time: NOW });
  await second.goto('/#/today');
  await second.getByLabel('查看日期 · UTC+08:00').fill('2026-12-10');
  await expect(second.getByLabel('我准备做的一件事')).toHaveValue('日期X原先的行动');
  await second.getByLabel('我准备做的一件事').fill('日期X由另一页更新后的行动');

  await page.getByLabel('查看日期 · UTC+08:00').fill('2026-12-11');
  await page.getByLabel('我准备做的一件事').fill('日期Y独立的行动');
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), DRAFT_KEY)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ date: '2026-12-10', action: '日期X由另一页更新后的行动' }),
    ]),
  );
  await second.reload();
  await second.getByLabel('查看日期 · UTC+08:00').fill('2026-12-10');
  await expect(second.getByLabel('我准备做的一件事')).toHaveValue('日期X由另一页更新后的行动');
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), ENTRIES_KEY)).toEqual(
    expect.arrayContaining([expect.objectContaining({ date: '2026-12-11', action: '日期Y独立的行动' })]),
  );
});

test('an older tab saves the newest same-day draft without requiring another edit', async ({
  page,
  context,
}) => {
  await page.goto('/#/today');
  await page.getByLabel('我准备做的一件事').fill('旧标签页最初的行动');
  const second = await context.newPage();
  await second.clock.install({ time: NOW });
  await second.goto('/#/today');
  await expect(second.getByLabel('我准备做的一件事')).toHaveValue('旧标签页最初的行动');
  await second.getByLabel('我准备做的一件事').fill('另一标签页更新后的真实行动');
  await second.getByLabel('回过头看，实际怎样？').fill('另一标签页补充的实际回顾');
  await expect(page.getByLabel('我准备做的一件事')).toHaveValue('旧标签页最初的行动');
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0], ENTRIES_KEY);
  expect(saved).toMatchObject({
    date: '2026-12-12',
    action: '另一标签页更新后的真实行动',
    reflection: '另一标签页补充的实际回顾',
  });
  expect(saved).not.toHaveProperty('methodReading');
  await expect(page.getByLabel('我准备做的一件事')).toHaveValue('另一标签页更新后的真实行动');
  await page.reload();
  await expect(page.getByLabel('回过头看，实际怎样？')).toHaveValue('另一标签页补充的实际回顾');
});

test('another tab submits its own three-card reading without clearing the latest draft action', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Crypto.prototype, 'getRandomValues', {
      value: (values: Uint32Array) => values.fill(0),
    });
  });
  await page.goto('/#/today');
  const second = await context.newPage();
  await second.clock.install({ time: NOW });
  await second.addInitScript(() => {
    Object.defineProperty(Crypto.prototype, 'getRandomValues', {
      value: (values: Uint32Array) => values.fill(1),
    });
  });
  await second.goto('/#/today');
  for (const current of [page, second]) {
    await current.getByRole('button', { name: '塔罗问今日', exact: true }).click();
    await current.getByLabel('今天想问什么？').fill('今天沟通怎样把自己的需要说清？');
    await current
      .getByRole('combobox', { name: '这次关注的方面', exact: true })
      .selectOption('relationships');
  }
  await expect(second.getByRole('region', { name: '今日测算结果', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '抽三张牌，看今日', exact: true }).click();
  await expect(page.locator('.dm-cards > div[data-card-id]').first()).toHaveAttribute(
    'data-card-id',
    'major-0',
  );
  await page.getByLabel('我准备做的一件事').fill('抽牌后已经写好的真实行动');
  await second.getByRole('button', { name: '抽三张牌，看今日', exact: true }).click();
  const cards = second
    .getByRole('region', { name: '今日测算结果', exact: true })
    .locator('.dm-cards > div[data-card-id]');
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toHaveAttribute('data-card-id', 'major-1');
  await expect(second.getByLabel('我准备做的一件事')).toHaveValue('抽牌后已经写好的真实行动');
  const latest = await second.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0], DRAFT_KEY);
  expect(latest.action).toBe('抽牌后已经写好的真实行动');
  expect(latest.methodReading.method).toBe('tarot');
  expect(latest.methodReading.raw.cards.map((card: { id: string }) => card.id)).toEqual([
    'major-1',
    'major-2',
    'major-3',
  ]);
  await page.reload();
  await expect(page.getByRole('region', { name: '今日测算结果', exact: true })).toHaveCount(0);
  await expect(page.getByLabel('我准备做的一件事')).toHaveValue('抽牌后已经写好的真实行动');
  await page.getByText('回看此前测算快照', { exact: true }).click();
  const snapshotCards = page
    .getByRole('region', { name: '此前测算快照', exact: true })
    .locator('.dm-cards > div[data-card-id]');
  await expect(snapshotCards).toHaveCount(3);
  await expect(snapshotCards.first()).toHaveAttribute('data-card-id', 'major-1');
});
for (const key of [ENTRIES_KEY, DRAFT_KEY]) {
  test(`malformed ${key} remains unchanged through editing, save and raw export`, async ({ page }) => {
    const broken = '{broken-original-data-with-important-notes';
    await page.goto('/#/today');
    await page.evaluate(({ key, broken }) => localStorage.setItem(key, broken), { key, broken });
    await page.reload();
    await expect(page.getByRole('alert')).toContainText('原数据已保留');
    await page.getByLabel('我准备做的一件事').fill('出错之后也要保留的新行动');
    await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(broken);
    await expect(page.getByLabel('我准备做的一件事')).toHaveValue('出错之后也要保留的新行动');
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: '导出全部', exact: true }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toContain('ArcanaVerse-daily-2026-12-12');
    const path = await download.path();
    expect(path).not.toBeNull();
    const exported = JSON.parse(await readFile(path!, 'utf8'));
    expect(exported.raw[key]).toBe(broken);
    expect(exported.current.action).toBe('出错之后也要保留的新行动');
  });
}

test('deleting the legacy birth profile preserves the old historical reading and its original conclusion', async ({
  page,
}) => {
  const legacyReading = {
    version: 'fortune-2026.12.12-v1',
    birthDate: '2000-01-07',
    dayMaster: '甲',
    god: '食神',
    title: '眼下宜把手艺亮出来，慢工也能见长',
    focus: 'relationships',
    conclusion: {
      verdict: '这是当时保存的批语，今后修改资料也应保留。',
      suitable: ['展示作品', '轻松小聚'],
      avoid: ['只想不做', '贪多开新坑'],
    },
  };
  await page.addInitScript(
    ({ entriesKey, profileKey, legacyReading }) => {
      if (localStorage.getItem(entriesKey)) return;
      localStorage.setItem(profileKey, JSON.stringify({ birthDate: '2000-01-07' }));
      localStorage.setItem(
        entriesKey,
        JSON.stringify([
          {
            date: '2000-01-09',
            cardId: 'major-0',
            action: '旧版留存的行动',
            reflection: '',
            updatedAt: '2026-12-12T04:00:00.000Z',
            reading: legacyReading,
          },
        ]),
      );
    },
    { entriesKey: ENTRIES_KEY, profileKey: PROFILE_KEY, legacyReading },
  );
  await page.goto('/#/today');
  await expect(page.getByRole('region', { name: '今日测算结果', exact: true })).toHaveCount(0);
  await expect(page.getByLabel('出生日期 · 公历东八区', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: /2000-01-09.*待回顾/ }).click();
  const snapshot = page.locator('.today-saved-context');
  await expect(snapshot).toContainText('食神');
  await expect(snapshot).toContainText('2000-01-07');
  await page.getByText('回看保存时的批语与宜忌', { exact: true }).click();
  await expect(snapshot).toContainText(legacyReading.conclusion.verdict);
  await expect(snapshot).toContainText('展示作品');
  await page.getByRole('button', { name: '删除旧版出生档案', exact: true }).click();
  expect(await page.evaluate((key) => localStorage.getItem(key), PROFILE_KEY)).toBeNull();
  await expect(page.getByRole('region', { name: '今日测算结果', exact: true })).toHaveCount(0);
  await expect(snapshot).toContainText(legacyReading.title);
  expect(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0].reading, ENTRIES_KEY),
  ).toEqual(legacyReading);
  await page.getByText('查看旧版保存的每日一牌：愚者', { exact: true }).click();
  await expect(page.locator('.today-legacy-card')).toContainText('愚者');
  await page.reload();
  expect(await page.evaluate((key) => localStorage.getItem(key), PROFILE_KEY)).toBeNull();
  await page.getByRole('button', { name: /2000-01-09.*待回顾/ }).click();
  await expect(page.getByRole('region', { name: '今日测算结果', exact: true })).toHaveCount(0);
  await expect(snapshot).toContainText(legacyReading.title);
  expect(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0].reading, ENTRIES_KEY),
  ).toEqual(legacyReading);
});
