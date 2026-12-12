import { test, expect } from '@playwright/test';

for (const scenario of [
  { tool: 'bazi', calculate: '生成命盘', save: '保存此盘', saved: '已存入记录' },
  { tool: 'numerology', calculate: '计算与展开', save: '收藏这次探索', saved: '已收藏' },
  { tool: 'qimen', calculate: '排出奇门局', save: '保存奇门记录', saved: '已保存奇门记录' },
]) {
  test(`${scenario.tool} keeps an unsaved state and exports a fallback when storage is full`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'arcanaverse.records.v1') throw new DOMException('Storage is full', 'QuotaExceededError');
        return original.call(this, key, value);
      };
    });
    await page.goto(`/#/workshop/${scenario.tool}`);
    await page.getByRole('button', { name: scenario.calculate, exact: true }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: scenario.save, exact: true }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('ArcanaVerse-result.json');
    expect(await download.failure()).toBeNull();
    await expect(page.getByRole('status')).toContainText('保存未成功');
    await expect(page.getByRole('button', { name: scenario.saved, exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: scenario.save, exact: true })).toBeEnabled();
    expect(await page.evaluate(() => localStorage.getItem('arcanaverse.records.v1'))).toBeNull();
    await page.goto('/#/records');
    await expect(page.locator('.record-card')).toHaveCount(0);
  });
}

test('all divination records retain the displayed source and rule provenance', async ({ page }) => {
  const scenarios = [
    { tool: 'iching', calculate: '排出卦象', save: '保存记录' },
    { tool: 'liuyao', calculate: '排出六爻', save: '保存记录' },
    { tool: 'meihua', calculate: '起梅花卦', save: '保存记录' },
    { tool: 'fengshui', calculate: '排三盘与八宅', save: '保存记录' },
    { tool: 'date-selection', calculate: '查看建除历表', save: '保存历表' },
    { tool: 'name', calculate: '计算五格与三才', save: '保存记录' },
  ];
  for (const scenario of scenarios) {
    await page.goto(`/#/workshop/${scenario.tool}`);
    await page.getByRole('button', { name: scenario.calculate, exact: true }).click();
    await page.getByRole('button', { name: scenario.save, exact: true }).click();
    const data = await page.evaluate(
      () => JSON.parse(localStorage.getItem('arcanaverse.records.v1')!)[0].data,
    );
    expect(data.provenance?.ruleVersion, scenario.tool).toBeTruthy();
    expect(Object.keys(data.provenance?.engines ?? {}), scenario.tool).not.toHaveLength(0);
    expect(data.provenance?.sourceUrls?.length, scenario.tool).toBeGreaterThan(0);
    expect(data.provenance?.methodNotes?.length, scenario.tool).toBeGreaterThan(0);
    for (const url of data.provenance.sourceUrls) expect(url, scenario.tool).toMatch(/^https:/);
    if (['iching', 'liuyao', 'meihua'].includes(scenario.tool)) {
      expect(data.texts?.original?.source, scenario.tool).toMatch(/^https:/);
      expect(data.texts?.original?.revision, scenario.tool).toBeTruthy();
      expect(data.texts?.original?.judgment, scenario.tool).toBe(
        await page.locator('.dv-classic blockquote').first().textContent(),
      );
      expect(data.texts?.changed?.source, scenario.tool).toMatch(/^https:/);
      expect(data.texts?.changed?.revision, scenario.tool).toBeTruthy();
    }
  }
});

test('saved time conversion retains the original J2000 coordinates', async ({ page }) => {
  await page.goto('/#/workshop/time');
  await page.locator('details.cn-rule-details > summary').click();
  await page.getByLabel('J2000 赤经 · 小时').fill('12');
  await page.getByLabel('J2000 赤纬 · 度').fill('45');
  await page.getByRole('button', { name: '换算与校正' }).click();
  await page.getByRole('button', { name: '保存换算' }).click();
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('arcanaverse.records.v1')!)[0].data);
  expect(data.precession.input).toEqual({ raHours: 12, decDegrees: 45 });
  expect(data.provenance.sourceUrls.length).toBeGreaterThan(0);
  expect(data.provenance.engines['astronomy-engine']).toBeTruthy();
  expect(data.provenance.ruleVersion).toBeTruthy();
});

test('foundation observations retain the chosen hour and source provenance', async ({ page }) => {
  await page.goto('/#/workshop/foundations');
  await page.getByRole('tab', { name: '生肖与时辰' }).click();
  await page.getByLabel('钟表小时（0–23）').fill('23');
  await page.getByRole('button', { name: '保存此刻的观察' }).click();
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('arcanaverse.records.v1')!)[0].data);
  expect(data.hour).toBe(23);
  expect(data.provenance.sourceUrls.length).toBeGreaterThan(0);
  expect(data.provenance.ruleVersion).toBeTruthy();
});
