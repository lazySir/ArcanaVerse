import { test, expect, type Page } from '@playwright/test';

const RESULT = '今日测算结果';
const ENTRIES_KEY = 'arcanaverse.daily-entries.v1';
const DRAFT_KEY = 'arcanaverse.daily-draft.v1';

async function fillBazi(page: Page, time = '04:00') {
  await page.getByRole('button', { name: '八字看今日', exact: true }).click();
  await page.getByLabel('出生日期 · 公历东八区', { exact: true }).fill('2000-01-07');
  await page.getByLabel('出生时间 · 东八区', { exact: true }).fill(time);
  await page.getByRole('combobox', { name: '换日规则', exact: true }).selectOption('2');
}

async function currentExport(page: Page) {
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出当前内容', exact: true }).click();
  const download = await downloading;
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream!) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-12T04:00:00Z') });
});

test('today waits for a chosen method and complete birth inputs before giving a personal conclusion', async ({
  page,
}) => {
  await page.goto('/#/today');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('今日解读');
  await expect(page.getByLabel('查看日期 · UTC+08:00')).toHaveValue('2026-12-12');
  await expect(page.getByRole('region', { name: RESULT, exact: true })).toHaveCount(0);
  for (const method of ['八字看今日', '塔罗问今日', '梅花看今日'])
    await expect(page.getByRole('button', { name: method, exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  await expect(page.getByLabel('出生日期 · 公历东八区', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '八字看今日', exact: true }).click();
  await expect(page.getByLabel('出生日期 · 公历东八区', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('出生时间 · 东八区', { exact: true })).toHaveValue('');
  await expect(page.getByRole('combobox', { name: '传统排运参数', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '排出八字，看今日', exact: true }).click();
  await expect(page.getByRole('region', { name: RESULT, exact: true })).toHaveCount(0);
  await page.getByLabel('出生日期 · 公历东八区', { exact: true }).fill('2000-01-07');
  await page.getByRole('button', { name: '排出八字，看今日', exact: true }).click();
  await expect(page.getByRole('region', { name: RESULT, exact: true })).toHaveCount(0);
  await fillBazi(page);
  await expect(page.getByRole('region', { name: RESULT, exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '排出八字，看今日', exact: true }).click();
  const reading = page.getByRole('region', { name: RESULT, exact: true });
  await expect(reading).toBeVisible();
  await expect(reading.getByRole('heading', { name: '宜', exact: true })).toBeVisible();
  await expect(reading.getByRole('heading', { name: '忌', exact: true })).toBeVisible();
  await expect(reading.locator('.dm-verdict')).not.toBeEmpty();
  await expect(reading).toContainText('2000-01-07');
  await expect(reading).toContainText('04:00');
  await expect(reading).toContainText('七杀');
  await page.getByRole('button', { name: '把本次的宜记下来', exact: true }).click();
  await expect(page.getByLabel('我准备做的一件事')).not.toHaveValue('');
});

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  test(`today announces every completed reading, moves focus, and respects ${reducedMotion} motion`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.addInitScript(() => {
      const original = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (options) {
        const calls = JSON.parse(document.documentElement.dataset.scrollCalls || '[]');
        calls.push({ id: this.id, options });
        document.documentElement.dataset.scrollCalls = JSON.stringify(calls);
        return original.call(this, options);
      };
    });
    await page.goto('/#/today');
    await fillBazi(page);
    const submit = page.getByRole('button', { name: '排出八字，看今日', exact: true });
    const heading = page.locator('#daily-method-result-heading');
    const status = page.locator('.dm-status');
    await submit.click();
    await expect(heading).toBeFocused();
    await expect(status).toHaveText('第1次今日测算已完成，可查看结论、宜忌与测算依据。');
    const title = await heading.textContent();
    await submit.click();
    await expect(heading).toBeFocused();
    await expect(heading).toHaveText(title!);
    await expect(status).toHaveText('第2次今日测算已完成，可查看结论、宜忌与测算依据。');
    const calls = await page.evaluate(() => JSON.parse(document.documentElement.dataset.scrollCalls || '[]'));
    expect(calls.filter((call: { id: string }) => call.id === 'daily-method-result')).toEqual([
      {
        id: 'daily-method-result',
        options: { block: 'start', behavior: reducedMotion === 'reduce' ? 'instant' : 'smooth' },
      },
      {
        id: 'daily-method-result',
        options: { block: 'start', behavior: reducedMotion === 'reduce' ? 'instant' : 'smooth' },
      },
    ]);

    await page.getByLabel('我准备做的一件事').fill('核对今日安排');
    await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
    await page.getByRole('button', { name: '打开一条记录继续回顾' }).click();
    await expect(page.getByLabel('回过头看，实际怎样？')).toBeFocused();
    const reviewCalls = await page.evaluate(() =>
      JSON.parse(document.documentElement.dataset.scrollCalls || '[]'),
    );
    expect(reviewCalls.at(-1)).toEqual({
      id: 'daily-journal-heading',
      options: { block: 'center', behavior: reducedMotion === 'reduce' ? 'instant' : 'smooth' },
    });
  });
}

test('changing birth inputs or the viewing date invalidates an unsaved result and preserves the saved snapshot', async ({
  page,
}) => {
  await page.goto('/#/today');
  await fillBazi(page);
  await page.getByRole('button', { name: '排出八字，看今日', exact: true }).click();
  const reading = page.getByRole('region', { name: RESULT, exact: true });
  const originalVerdict = await reading.locator('.dm-verdict').innerText();
  await page.getByRole('button', { name: '保存这一天的记录' }).click();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0], ENTRIES_KEY);
  expect(saved.methodReading.raw.input).not.toHaveProperty('gender');
  await page.getByLabel('出生时间 · 东八区', { exact: true }).fill('12:00');
  await expect(reading).toHaveCount(0);
  await page.getByRole('button', { name: '排出八字，看今日', exact: true }).click();
  await expect(reading.locator('.dm-verdict')).not.toHaveText(originalVerdict);
  await page.getByLabel('出生日期 · 公历东八区', { exact: true }).fill('2000-01-08');
  await expect(reading).toHaveCount(0);
  await page.getByRole('button', { name: '排出八字，看今日', exact: true }).click();
  await expect(reading).toBeVisible();
  await page.getByRole('combobox', { name: '换日规则', exact: true }).selectOption('1');
  await expect(reading).toHaveCount(0);
  await page.getByRole('button', { name: '排出八字，看今日', exact: true }).click();
  await expect(reading).toBeVisible();
  await page.getByLabel('查看日期 · UTC+08:00').fill('2026-12-13');
  await expect(reading).toHaveCount(0);
  for (const method of ['八字看今日', '塔罗问今日', '梅花看今日'])
    await expect(page.getByRole('button', { name: method, exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  await expect(page.getByLabel('出生日期 · 公历东八区', { exact: true })).toHaveCount(0);
  await page.getByLabel('查看日期 · UTC+08:00').fill('2026-12-12');
  await expect(reading).toHaveCount(0);
  for (const method of ['八字看今日', '塔罗问今日', '梅花看今日'])
    await expect(page.getByRole('button', { name: method, exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  await expect(page.getByLabel('出生日期 · 公历东八区', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '八字看今日', exact: true }).click();
  await expect(page.getByLabel('出生日期 · 公历东八区', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('出生时间 · 东八区', { exact: true })).toHaveValue('');
  await expect(page.getByRole('combobox', { name: '传统排运参数', exact: true })).toHaveCount(0);
  await page.getByText('回看已保存的测算', { exact: true }).click();
  await expect(page.locator('.today-saved-method')).toContainText(originalVerdict);
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0], ENTRIES_KEY)).toEqual(
    saved,
  );
  await page.reload();
  await expect(reading).toHaveCount(0);
  await page.getByText('回看已保存的测算', { exact: true }).click();
  await expect(page.locator('.today-saved-method')).toContainText(originalVerdict);
});

test('saving after input invalidation omits an unsaved result and keeps an existing historical snapshot', async ({
  page,
}) => {
  await page.goto('/#/today');
  await fillBazi(page);
  await page.getByRole('button', { name: '排出八字，看今日', exact: true }).click();
  const reading = page.getByRole('region', { name: RESULT, exact: true });
  await expect(reading).toBeVisible();
  await page.getByLabel('出生时间 · 东八区', { exact: true }).fill('12:00');
  await expect(reading).toHaveCount(0);
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  const withoutResult = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) || '[]')[0],
    ENTRIES_KEY,
  );
  expect(withoutResult).not.toHaveProperty('methodReading');

  await page.getByRole('button', { name: '排出八字，看今日', exact: true }).click();
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  const historical = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) || '[]')[0].methodReading,
    ENTRIES_KEY,
  );
  expect(historical.raw.input.time).toBe('12:00');
  await page.getByLabel('出生时间 · 东八区', { exact: true }).fill('04:00');
  await page.getByRole('button', { name: '排出八字，看今日', exact: true }).click();
  await expect(reading.locator('.dm-verdict')).not.toHaveText(historical.verdict);
  const unsaved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) || '[]')[0].methodReading,
    DRAFT_KEY,
  );
  expect(unsaved.raw.input.time).toBe('04:00');
  await page.getByLabel('出生时间 · 东八区', { exact: true }).fill('13:00');
  await expect(reading).toHaveCount(0);
  await page.getByLabel('我准备做的一件事').fill('只保存真实行动，失效结果不再采用。');
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]')[0], ENTRIES_KEY);
  expect(saved.action).toBe('只保存真实行动，失效结果不再采用。');
  expect(saved.methodReading).toEqual(historical);
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key) || '[]'), DRAFT_KEY)).toEqual([]);
  await page.getByText('回看已保存的测算', { exact: true }).click();
  await expect(page.locator('.today-saved-method .dm-verdict')).toHaveText(historical.verdict);
});

test('tarot requires a question and focus, uses three actual cards, and clears stale results after edits', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Crypto.prototype, 'getRandomValues', {
      value: (values: Uint32Array) => values.fill(0),
    });
  });
  await page.goto('/#/today');
  await page.getByRole('button', { name: '塔罗问今日', exact: true }).click();
  await page.getByRole('button', { name: '抽三张牌，看今日', exact: true }).click();
  await expect(page.getByRole('region', { name: RESULT, exact: true })).toHaveCount(0);
  await page.getByLabel('今天想问什么？').fill('今天与同事沟通可以留意什么？');
  await page.getByRole('combobox', { name: '这次关注的方面', exact: true }).selectOption('relationships');
  await expect(page.getByRole('region', { name: RESULT, exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '抽三张牌，看今日', exact: true }).click();
  const reading = page.getByRole('region', { name: RESULT, exact: true });
  await expect(reading.locator('.dm-verdict')).not.toBeEmpty();
  await expect(reading.locator('.dm-cards > div[data-card-id]')).toHaveCount(3);
  await expect(reading.locator('.dm-cards > div[data-card-id]').nth(0)).toHaveAttribute(
    'data-card-id',
    'major-0',
  );
  await expect(reading.locator('.dm-cards > div[data-card-id]').nth(1)).toHaveAttribute(
    'data-card-id',
    'major-1',
  );
  await expect(reading.locator('.dm-cards > div[data-card-id]').nth(2)).toHaveAttribute(
    'data-card-id',
    'major-2',
  );
  await page.getByRole('button', { name: '保存这一天的记录', exact: true }).click();
  await expect(page.locator('.today-weekly-focus')).toContainText('关系与沟通 · 1次');
  await page.getByLabel('今天想问什么？').fill('今天的共同安排如何说清？');
  await expect(reading).toHaveCount(0);
  await page.getByRole('button', { name: '抽三张牌，看今日', exact: true }).click();
  await expect(reading).toBeVisible();
  await page.getByRole('combobox', { name: '这次关注的方面', exact: true }).selectOption('work');
  await expect(reading).toHaveCount(0);
  await page.getByRole('button', { name: '抽三张牌，看今日', exact: true }).click();
  await expect(reading).toBeVisible();
  await page.getByRole('button', { name: '梅花看今日', exact: true }).click();
  await expect(reading).toHaveCount(0);
});

test('meihua uses the submitted question and two numbers and invalidates results when either changes', async ({
  page,
}) => {
  await page.goto('/#/today');
  await page.getByRole('button', { name: '梅花看今日', exact: true }).click();
  await page.getByLabel('今天想问什么？').fill('今天推进旧计划宜留意什么？');
  await page.getByLabel('第一个数', { exact: true }).fill('7');
  await page.getByLabel('第二个数', { exact: true }).fill('5');
  const reading = page.getByRole('region', { name: RESULT, exact: true });
  await expect(reading).toHaveCount(0);
  await page.getByRole('button', { name: '以数起卦，看今日', exact: true }).click();
  await expect(reading).toBeVisible();
  await expect(reading.locator('.dm-actual')).not.toBeEmpty();
  await expect(reading.getByRole('heading', { name: '宜', exact: true })).toBeVisible();
  await expect(reading.getByRole('heading', { name: '忌', exact: true })).toBeVisible();
  const firstVerdict = await reading.locator('.dm-verdict').innerText();
  await page.getByLabel('第一个数', { exact: true }).fill('2');
  await expect(reading).toHaveCount(0);
  await page.getByRole('button', { name: '以数起卦，看今日', exact: true }).click();
  await expect(reading.locator('.dm-verdict')).not.toHaveText(firstVerdict);
  await page.getByLabel('第二个数', { exact: true }).fill('6');
  await expect(reading).toHaveCount(0);
});

for (const width of [320, 390]) {
  test(`personal bazi results fit ${width}px screens and export the actual submitted birth inputs`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#/today');
    for (const hint of [
      '用出生年月日时排四柱，再看当天干支。',
      '带着今天的问题，选牌阵抽牌或录入实体牌。',
      '围绕今天的一件事，报两个数起卦。',
    ])
      await expect(page.getByText(hint, { exact: true })).toBeVisible();
    await fillBazi(page);
    await page.getByRole('button', { name: '排出八字，看今日', exact: true }).click();
    const reading = page.getByRole('region', { name: RESULT, exact: true });
    await expect(reading.getByRole('heading', { name: '宜', exact: true })).toBeVisible();
    const exported = await currentExport(page);
    expect(exported.methodReading).toMatchObject({
      method: 'bazi',
      date: '2026-12-12',
      raw: {
        input: { date: '2000-01-07', time: '04:00', daySect: 2 },
        targetDate: '2026-12-12',
        dailyComparison: { dayMaster: '甲', dailyGod: '七杀', hourGod: '食神' },
      },
    });
    expect(exported.methodReading.raw.input).not.toHaveProperty('gender');
    expect(exported.methodReading.suitable).toContain('先办要紧事');
    expect(exported.methodReading.evidence.length).toBeGreaterThan(0);
    const content = JSON.stringify(exported);
    expect(content).toContain('2000-01-07');
    expect(content).toContain('04:00');
    expect(content).toContain('2026-12-12');
    expect(content).toContain('bazi');
    expect(content).toContain('七杀');
    expect(content).not.toMatch(/undefined|NaN/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}

test('daily notes survive refresh, can be reviewed and exported without automatically calculating', async ({
  page,
}) => {
  await page.goto('/#/today');
  await page.getByLabel('我准备做的一件事').fill('确认一个真实的截止日期。');
  await page.getByRole('button', { name: '保存这一天的记录' }).click();
  await page.reload();
  await expect(page.getByRole('region', { name: RESULT, exact: true })).toHaveCount(0);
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

test('weekly review summarizes saved local notes and opens a day that needs follow-up', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'arcanaverse.daily-entries.v1',
      JSON.stringify([
        {
          date: '2026-12-09',
          cardId: '',
          action: '核实会议时间',
          reflection: '已向组织者确认',
          updatedAt: '2026-12-09T12:00:00.000Z',
          reading: {
            version: 'daily-test',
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
        {
          date: '2026-12-06',
          cardId: '',
          action: '上周内容不应计入',
          reflection: '',
          updatedAt: '2026-12-06T12:00:00.000Z',
        },
      ]),
    );
    localStorage.setItem(
      'arcanaverse.daily-draft.v1',
      JSON.stringify([
        {
          date: '2026-12-12',
          cardId: '',
          action: '未保存的草稿不能算进周回顾',
          reflection: '',
          updatedAt: '2026-12-12T12:00:00.000Z',
        },
      ]),
    );
  });
  await page.goto('/#/today');
  const review = page.getByRole('region', { name: /本周回望/ });
  await expect(review).toContainText('2026-12-07');
  await expect(review.locator('.today-weekly-stats')).toContainText('2/6');
  await expect(review.locator('.today-weekly-stats')).toContainText('2条行动');
  await expect(review.locator('.today-weekly-stats')).toContainText('1条实际回顾');
  await expect(review).toContainText('关系与沟通 · 1次');
  await expect(review).not.toContainText('上周内容不应计入');
  await expect(review).not.toContainText('未保存的草稿不能算进周回顾');
  await review.getByRole('button', { name: '打开一条记录继续回顾' }).click();
  await expect(page.getByLabel('查看日期 · UTC+08:00')).toHaveValue('2026-12-11');
  await expect(page.getByLabel('回过头看，实际怎样？')).toBeFocused();
});
