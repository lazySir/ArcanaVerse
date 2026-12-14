import { expect, test } from '@playwright/test';

const key = 'arcanaverse.profiles.v1';
const profile = {
  id: 'one',
  name: '一',
  tag: '自己',
  date: '2000-01-01',
  time: '10:00',
  gender: 'male',
  daySect: 2,
  luckSect: 2,
  timeZone: 'Asia/Shanghai',
  longitude: 120,
  latitude: 30,
  clockBasis: 'utc8',
  disambiguation: 'reject',
  city: '杭州',
  events: [],
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    ({ key, profile }) => {
      if (localStorage.getItem(key) === null)
        localStorage.setItem(key, JSON.stringify({ profiles: [profile], activeId: profile.id }));
    },
    { key, profile },
  );
});

test('7 days and month share the selected date, support keyboard navigation and open the dated reading', async ({
  page,
}) => {
  await page.goto('/#/space/calendar?date=2024-02-28');
  const calendar = page.getByRole('region', { name: '个人日历', exact: true });
  const cells = calendar.getByRole('group', { name: '选择日期' }).getByRole('button');
  await expect(cells).toHaveCount(7);
  await expect(cells.first()).toHaveAttribute('aria-pressed', 'true');
  await calendar.getByRole('button', { name: '月历', exact: true }).click();
  await expect(cells).toHaveCount(29);
  await cells.nth(27).press('ArrowRight');
  await expect(cells.last()).toBeFocused();
  await expect(calendar.getByRole('link', { name: '查看这一天的解读' })).toHaveAttribute(
    'href',
    '#/today?date=2024-02-29',
  );
  await cells.last().press('ArrowRight');
  await expect(cells.first()).toBeFocused();
  await expect(cells.first()).toHaveAccessibleName(/2024-03-01/);
  await calendar.getByRole('button', { name: '上个月' }).click();
  await calendar.getByRole('button', { name: /2024-02-04 / }).click();
  await calendar.getByRole('button', { name: '7 天', exact: true }).click();
  await expect(cells).toHaveCount(7);
  await expect(calendar.getByText('工作与学习', { exact: true })).toBeVisible();
  await expect(calendar.getByText('关系与沟通', { exact: true })).toBeVisible();
  await expect(calendar.getByText('收支与安排', { exact: true })).toBeVisible();
  await calendar.getByText('查看当日依据', { exact: true }).click();
  await expect(calendar.getByText(/正午为戊戌日/)).toBeVisible();
  await calendar.getByText('十二时辰参考', { exact: true }).click();
  const hours = calendar.getByRole('table', { name: '十二时辰参考' });
  await expect(hours.locator('tbody tr')).toHaveCount(12);
  await expect(hours.getByText('壬子', { exact: true })).toBeVisible();
  await expect(hours.getByText('甲子', { exact: true })).toBeVisible();
  await calendar.getByRole('link', { name: '查看这一天的解读' }).click();
  await expect(page).toHaveURL(/#\/today\?date=2024-02-04$/);
});

test('the last week and pre-birth calendar stay usable on a 320px screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/#/space/calendar?date=2099-12-31');
  const calendar = page.getByRole('region', { name: '个人日历', exact: true });
  await expect(calendar.getByRole('button', { name: '后 7 天' })).toBeDisabled();
  await calendar.getByRole('button', { name: '月历', exact: true }).click();
  await expect(calendar.getByRole('button', { name: '下个月' })).toBeDisabled();
  await calendar.getByLabel('定位日期').fill('1901-01-01');
  await expect(calendar.getByRole('button', { name: '上个月' })).toBeDisabled();
  await expect(calendar.getByText(/早于出生日期/)).toBeVisible();
  await expect(calendar.getByText('工作与学习', { exact: true })).toHaveCount(0);
  await calendar.getByText('十二时辰参考', { exact: true }).click();
  expect(await calendar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('a January marker appears in the previous solar year, can be edited and deleted, and Jie dates link to the calendar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/#/space/timeline');
  const timeline = page.getByRole('region', { name: '人生时间线', exact: true });
  const events = timeline.getByRole('region', { name: '人生事件', exact: true });
  await events.getByLabel('事件日期').fill('2025-01-06');
  await events.getByLabel('事件标题').fill('第一次参展');
  await events.getByRole('button', { name: '添加事件' }).click();
  await page.reload();
  await expect(events.getByText('第一次参展', { exact: true })).toBeVisible();
  const decade = timeline.getByRole('button', { name: /大运 2018–2027/ });
  if ((await decade.getAttribute('aria-expanded')) === 'false') await decade.click();
  await timeline.getByRole('button', { name: /流年 2024 / }).press('Enter');
  const months = timeline.getByRole('group', { name: '2024 年流月' });
  await expect(months.getByRole('link', { name: /交节日/ })).toHaveCount(12);
  await expect(months.getByRole('link', { name: /小寒交节日/ })).toHaveAttribute(
    'href',
    '#/space/calendar?date=2025-01-05',
  );
  await expect(months.getByRole('link', { name: /第一次参展/ })).toHaveAttribute(
    'href',
    '#/space/calendar?date=2025-01-06',
  );
  expect(await timeline.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await events.getByRole('button', { name: /编辑.*第一次参展/ }).click();
  await events.getByLabel('事件标题').fill('第二次参展');
  await events.getByRole('button', { name: '保存修改' }).click();
  await expect(months.getByRole('link', { name: /第二次参展/ })).toBeVisible();
  await events.getByRole('button', { name: /删除.*第二次参展/ }).click();
  await events.getByRole('button', { name: '确认删除' }).click();
  await expect(months.getByRole('link', { name: /第二次参展/ })).toHaveCount(0);
  await months.getByRole('link', { name: /立春交节日/ }).click();
  await expect(page).toHaveURL(/#\/space\/calendar\?date=2024-02-04$/);
  await expect(page.getByLabel('定位日期')).toHaveValue('2024-02-04');
  await page.goto('/#/space/timeline');
  await page.reload();
  await expect(events.getByText('第二次参展', { exact: true })).toHaveCount(0);
});

test('a failed parent save keeps the marker draft and never claims success', async ({ page }) => {
  await page.goto('/#/space/timeline');
  const events = page.getByRole('region', { name: '人生事件', exact: true });
  await events.getByLabel('事件标题').fill('保留这条草稿');
  await page.evaluate((key) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new Error('写入失败');
      write.call(this, name, value);
    };
  }, key);
  await events.getByRole('button', { name: '添加事件' }).click();
  await expect(events.getByRole('alert')).toBeVisible();
  await expect(events.getByLabel('事件标题')).toHaveValue('保留这条草稿');
  await expect(events.getByText('保留这条草稿', { exact: true })).toHaveCount(0);
});
