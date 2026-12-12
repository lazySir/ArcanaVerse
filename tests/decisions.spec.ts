import { test, expect } from '@playwright/test';

test('decision notes compare user options, persist, review, export and explicitly delete', async ({
  page,
}) => {
  await page.goto('/#/decisions');
  await expect(page.getByRole('heading', { name: '决策手记', exact: false })).toBeVisible({ timeout: 15000 });
  await page.getByLabel('决策问题').fill('是否试行新的通勤方式？');
  await page.getByLabel('已知事实与出处').fill('本周通勤记录：平均 45 分钟，来源为本人计时。');
  await page.getByLabel('还不知道、需要核实什么？').fill('雨天耗时需要实测。');
  await page.getByLabel('我最看重的条件').fill('时间稳定，月费用可控。');
  await page.getByLabel('方案名称', { exact: true }).nth(0).fill('维持现状');
  await page.getByLabel('可能收益及其依据').nth(0).fill('路线熟悉，已经实测。');
  await page.getByLabel('代价、风险与限制').nth(0).fill('晚高峰不稳定。');
  await page.getByLabel('方案名称', { exact: true }).nth(1).fill('试行一周公共交通');
  await page.getByLabel('可能收益及其依据').nth(1).fill('减少停车费用，待核实票价。');
  await page.getByLabel('代价、风险与限制').nth(1).fill('换乘可能耗时。');
  await page.getByLabel('下一步行动', { exact: true }).fill('周一实测公共交通并记录费用。');
  await page.getByLabel('复盘日期', { exact: true }).fill('2026-12-20');
  await page.getByRole('button', { name: '保存手记', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('手记已保存到本机');
  await page.reload();
  await page.locator('.dn-note-open').filter({ hasText: '是否试行新的通勤方式？' }).click();
  await expect(page.getByLabel('已知事实与出处')).toHaveValue(/本人计时/);
  await expect(page.getByLabel('方案名称', { exact: true }).nth(1)).toHaveValue('试行一周公共交通');
  await page.getByRole('combobox', { name: '手记状态', exact: true }).selectOption('reviewed');
  await page.getByLabel('复盘：实际发生了什么？').fill('实测单程 40 分钟，再观察一周。');
  await page.getByRole('button', { name: '保存手记', exact: true }).click();
  await expect(page.locator('.dn-note-status')).toHaveText('已复盘');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出当前手记', exact: true }).click();
  expect((await downloading).suggestedFilename()).toMatch(/^ArcanaVerse-decision-/);
  await page.getByRole('button', { name: '删除手记：是否试行新的通勤方式？' }).click();
  await page.getByRole('button', { name: '保留手记', exact: true }).click();
  await expect(page.locator('.dn-note-open')).toHaveCount(1);
  await page.getByRole('button', { name: '删除手记：是否试行新的通勤方式？' }).click();
  await page.getByRole('button', { name: '确认删除手记', exact: true }).click();
  await expect(page.locator('.dn-note-open')).toHaveCount(0);
});

test('unsaved drafts survive route changes and note switching requires an explicit choice', async ({
  page,
}) => {
  await page.goto('/#/decisions');
  await page.getByLabel('决策问题').fill('尚未保存的思考');
  await page.getByLabel('已知事实与出处').fill('暂存的实测资料');
  await page.evaluate(() => {
    window.location.hash = '/explore';
  });
  await page.evaluate(() => {
    window.location.hash = '/decisions';
  });
  await expect(page.getByLabel('决策问题')).toHaveValue('尚未保存的思考');
  await expect(page.getByLabel('已知事实与出处')).toHaveValue('暂存的实测资料');
  await page.getByRole('button', { name: '新建手记', exact: true }).click();
  await expect(page.locator('.dn-leave-confirm')).toBeVisible();
  await page.getByRole('button', { name: '继续编辑', exact: true }).click();
  await expect(page.getByLabel('决策问题')).toHaveValue('尚未保存的思考');
  await page.getByRole('button', { name: '新建手记', exact: true }).click();
  await page.getByRole('button', { name: '保存并继续', exact: true }).click();
  await expect(page.getByLabel('决策问题')).toHaveValue('');
  await expect(page.locator('.dn-note-open')).toHaveCount(1);
});

test('linked explorations stay out of the facts and storage failure offers portable export', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'arcanaverse.records.v1',
      JSON.stringify([
        {
          id: 'example-record',
          title: '手动卦象',
          tool: 'iching',
          createdAt: '2026-12-12T00:00:00Z',
          data: { symbol: '乾' },
        },
      ]),
    );
  });
  await page.goto('/#/decisions?tool=iching&record=example-record');
  await expect(page.getByLabel('关联探索记录（可选）')).toHaveValue('example-record');
  await expect(page.getByLabel('参考工具（可选）')).toHaveValue('iching');
  await expect(page.getByLabel('已知事实与出处')).toHaveValue('');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('blocked', 'QuotaExceededError');
    };
  });
  await page.getByLabel('决策问题').fill('本机存储失败时的手记');
  await page.getByRole('button', { name: '保存手记', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('保存未成功');
  await expect(page.getByLabel('决策问题')).toHaveValue('本机存储失败时的手记');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出当前手记', exact: true }).click();
  expect((await downloading).suggestedFilename()).toMatch(/^ArcanaVerse-decision-/);
  await page.evaluate(() => {
    window.location.hash = '/library';
  });
  await expect(page.getByRole('textbox', { name: '检索知识库' })).toBeVisible();
  expect(
    await page.evaluate(() => window.dispatchEvent(new Event('beforeunload', { cancelable: true }))),
  ).toBe(false);
  await page.goBack();
  await expect(page.getByLabel('决策问题')).toHaveValue('本机存储失败时的手记');
  await page.locator('.dn-save-bar').scrollIntoViewIfNeeded();
  const fixedNavigation =
    test.info().project.name === 'mobile'
      ? page.locator('.bottom-nav a').first()
      : page.locator('.sidebar .nav-item').first();
  await fixedNavigation.click();
  await expect(page.getByRole('alertdialog', { name: '离开未保存的手记' })).toBeVisible();
  await expect(page.getByRole('button', { name: '导出并离开', exact: true })).toBeFocused();
  await expect(page).toHaveURL(new RegExp('#/decisions'));
  await page.keyboard.press('Escape');
  await expect(page.getByRole('alertdialog', { name: '离开未保存的手记' })).toHaveCount(0);
  if (test.info().project.name === 'mobile') {
    await page.getByRole('button', { name: '打开导航', exact: true }).click();
    await page.locator('.sidebar .nav-item').first().click();
    await expect(page.locator('.sidebar')).not.toHaveClass(/is-open/);
    await expect(page.getByRole('alertdialog', { name: '离开未保存的手记' })).toBeVisible();
    await expect(page.getByRole('button', { name: '导出并离开', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
  }
  await expect(page.getByLabel('决策问题')).toHaveValue('本机存储失败时的手记');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('near-limit collections refuse oversized saves without losing existing notes', async ({ page }) => {
  await page.goto('/#/decisions');
  const originalLength = await page.evaluate(async () => {
    const now = new Date().toISOString();
    const notes = Array.from({ length: 60 }, (_, index) => ({
      id: `note-${index}`,
      title: `已有手记 ${index}`,
      facts: '',
      unknowns: '',
      priorities: '',
      nextAction: '',
      reviewNotes: '',
      reviewDate: '',
      status: 'open',
      createdAt: now,
      updatedAt: now,
      options: Array.from({ length: 6 }, () => ({ name: '方案', benefits: '', costs: '' })),
    }));
    let remaining = 4_000_000 - 500 - JSON.stringify(notes).length;
    for (const note of notes) {
      const fields = [note, ...note.options];
      for (const field of fields)
        for (const key of Object.keys(field)) {
          if (
            !['facts', 'unknowns', 'priorities', 'nextAction', 'reviewNotes', 'benefits', 'costs'].includes(
              key,
            )
          )
            continue;
          const added = Math.min(remaining, 4000);
          (field as Record<string, unknown>)[key] = 'x'.repeat(added);
          remaining -= added;
        }
    }
    const raw = JSON.stringify(notes);
    localStorage.setItem('arcanaverse.decisions.v1', raw);
    return raw.length;
  });
  await page.reload();
  await page.getByLabel('决策问题').fill('超过总量限制的新手记');
  await page.getByLabel('已知事实与出处').fill('新'.repeat(4000));
  await page.getByRole('button', { name: '保存手记', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('总内容已超过');
  expect(await page.evaluate(() => localStorage.getItem('arcanaverse.decisions.v1')?.length)).toBe(
    originalLength,
  );
  await expect(page.getByLabel('决策问题')).toHaveValue('超过总量限制的新手记');
});

test('reverting all edits clears the obsolete draft across route changes and reload', async ({ page }) => {
  await page.goto('/#/decisions');
  await page.getByLabel('决策问题').fill('临时修改');
  await page.getByLabel('决策问题').fill('');
  await page.evaluate(() => {
    window.location.hash = '/library';
  });
  await expect(page.getByRole('textbox', { name: '检索知识库' })).toBeVisible();
  await page.evaluate(() => {
    window.location.hash = '/decisions';
  });
  await expect(page.getByLabel('决策问题')).toHaveValue('');
  expect(await page.evaluate(() => localStorage.getItem('arcanaverse.decisions.draft.v1'))).toBeNull();
  await page.reload();
  await expect(page.getByLabel('决策问题')).toHaveValue('');
});

test('damaged notes are preserved before rebuilding the store and filled options require confirmation', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('arcanaverse.decisions.v1', '{original damaged text');
  });
  await page.goto('/#/decisions');
  await page.getByLabel('决策问题').fill('保留原始数据');
  await page.getByRole('button', { name: '添加方案', exact: true }).click();
  await page.getByLabel('方案名称', { exact: true }).nth(2).fill('第三方案需要保留');
  await page.getByRole('button', { name: '移除方案 3', exact: true }).click();
  await page.getByRole('button', { name: '保留方案', exact: true }).click();
  await expect(page.getByLabel('方案名称', { exact: true })).toHaveCount(3);
  await page.getByRole('button', { name: '移除方案 3', exact: true }).click();
  await page.getByRole('button', { name: '确认移除方案', exact: true }).click();
  await expect(page.getByLabel('方案名称', { exact: true })).toHaveCount(2);
  await page.getByRole('button', { name: '保存手记', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('手记已保存到本机');
  expect(await page.evaluate(() => localStorage.getItem('arcanaverse.decisions.recovery.v1'))).toBe(
    '{original damaged text',
  );
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('arcanaverse.decisions.v1') || '[]')[0].title),
  ).toBe('保留原始数据');
});
