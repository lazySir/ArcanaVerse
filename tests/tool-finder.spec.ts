import { expect, test } from '@playwright/test';

test('purpose entry opens matching tools and conditions survive reload without losing search focus', async ({
  page,
}) => {
  await page.goto('/#/explore');
  await page.getByRole('link', { name: '核对时间 查历法、节气与天体位置' }).click();
  await expect(page).toHaveURL(/purpose=time/);
  await expect(page.getByRole('button', { name: '核对时间', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByLabel('只看不需要出生资料的工具').check();
  const search = page.getByRole('searchbox', { name: '搜索工具或结果' });
  await search.fill('节气');
  await expect(search).toBeFocused();
  await expect(page.locator('.finder-tool-card')).toHaveCount(1);
  await expect(page.locator('.finder-tool-card').getByRole('heading')).toHaveText('历法与节气');
  await page.reload();
  await expect(page.getByLabel('只看不需要出生资料的工具')).toBeChecked();
  await expect(search).toHaveValue('节气');
  await expect(page.locator('.finder-tool-card')).toHaveCount(1);
  await page.getByRole('button', { name: '重置筛选', exact: true }).click();
  await expect(page.locator('.finder-tool-card')).toHaveCount(24);
  await expect.poll(() => new URL(page.url()).hash).toBe('#/workshop');
  await page.getByRole('button', { name: '换个视角', exact: true }).click();
  await page.getByRole('link', { name: '工具工坊', exact: true }).click();
  await expect(page.locator('.finder-tool-card')).toHaveCount(24);
});

test('combined filters expose no matches with a reset and truthful no-birth options', async ({ page }) => {
  await page.goto('/#/workshop');
  await page.getByRole('button', { name: '换个视角', exact: true }).click();
  await page.getByLabel('只看不需要出生资料的工具').check();
  const search = page.getByRole('searchbox', { name: '搜索工具或结果' });
  await search.fill('没有这种工具');
  await expect(page.getByRole('heading', { name: '当前条件下没有匹配的工具' })).toBeVisible();
  await page.locator('.empty-state').getByRole('button', { name: '重置筛选' }).click();
  await page.getByLabel('只看不需要出生资料的工具').check();
  await expect(page.locator('.finder-tool-card').getByRole('heading', { name: '八字命理' })).toHaveCount(0);
  await expect(page.locator('.finder-tool-card').getByRole('heading', { name: '历法与节气' })).toHaveCount(1);
  await expect(page.locator('.finder-tool-card').getByRole('heading', { name: '风水方位' })).toHaveCount(1);
  await expect(
    page.locator('.finder-tool-card').filter({ has: page.getByRole('heading', { name: '风水方位' }) }),
  ).toContainText('飞星不需出生资料');
});

test('every tool includes transparent result guidance, usable keyboard disclosure and decision entry', async ({
  page,
}) => {
  await page.goto('/#/workshop/iching');
  const guide = page.getByRole('region', { name: '易经占卜使用指引' });
  await expect(guide).toContainText('象征思考练习');
  const disclosure = guide.locator('summary');
  await disclosure.focus();
  await page.keyboard.press('Enter');
  await expect(guide).toContainText('随机卦象不提供事件概率');
  await expect(guide.getByRole('link', { name: '核对知识与算法依据' })).toHaveAttribute(
    'href',
    '#/library/iching',
  );
  await expect(guide.getByRole('link', { name: '整理现实决策' })).toHaveAttribute(
    'href',
    '#/decisions?tool=iching',
  );
  await page.goto('/#/workshop/bazi');
  await expect(page.locator('.tool-guide-example')).toBeVisible();
  await expect(page.locator('.tool-guide-example')).toContainText('预填为演示资料');
  await page.goto('/#/workshop/crystals');
  await expect(page.locator('.tool-guide-example')).toHaveCount(0);
  await expect(page.getByRole('region', { name: '水晶与象征使用指引' })).toContainText('知识学习');
});
