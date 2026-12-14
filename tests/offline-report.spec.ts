import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const question = '该不该接受秘密计划甲？';
const birth = '1992-08-16 04:19';
const advice = '留一段时间，仔细核对手里的安排。';
const snapshot = {
  version: 'test-reading-v1',
  toolId: 'bazi',
  title: `只属于我的标题 ${birth}`,
  summary: `本次以${birth}的四柱进行对照。`,
  conclusion: { verdict: advice, suitable: ['先核对约定'], avoid: ['匆忙做决定'] },
  items: [
    {
      id: 'one',
      title: '本次资料怎样参与结果',
      explanation: '核对本次时柱。',
      evidence: [`出生输入：${birth}`, '<b>保留文字</b>'],
      sourceIds: ['source'],
    },
  ],
  nextSteps: ['复核一次。'],
  boundary: '本次适用范围',
  sources: [{ id: 'source', title: '本次解读来源', scope: '参考资料', url: '#/sources' }],
};

async function openReport(page: Page, withConclusion = true) {
  await page.addInitScript(
    ({ reading, question }) => {
      localStorage.setItem(
        'arcanaverse.records.v1',
        JSON.stringify([
          {
            id: 'report',
            tool: 'bazi',
            title: '这条记录的私人备注',
            createdAt: '2026-12-11T10:00:00Z',
            data: { question, reading },
          },
          {
            id: 'another',
            tool: 'bazi',
            title: '另一条不应打印的记录',
            createdAt: '2026-12-10T10:00:00Z',
            data: { question: '另一个私人问题' },
          },
        ]),
      );
      const draw = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, x, y) {
        this.canvas.dataset.drawn = (this.canvas.dataset.drawn || '') + text;
        draw.call(this, text, x, y);
      };
    },
    { reading: withConclusion ? snapshot : { ...snapshot, conclusion: undefined }, question },
  );
  await page.goto('./#/records');
  await page.getByRole('button', { name: '查看完整记录' }).first().click();
  await expect(page.locator('.rr-question')).toContainText(question);
  const open = page.getByRole('button', { name: '预览分享卡与打印' });
  await expect(open).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('button', { name: /下载 PNG/ })).toHaveCount(0);
  await open.press('Enter');
  await expect(open).toHaveAttribute('aria-expanded', 'true');
  return page.getByRole('group', { name: '解读导出' });
}

test('PNG is the reviewed advice card and omits private fields even with detailed print enabled', async ({
  page,
}) => {
  const panel = await openReport(page);
  const canvas = panel.locator('canvas');
  await expect(canvas).toBeVisible();
  await expect(panel).toContainText('出生');
  await panel.getByRole('checkbox', { name: /打印时包含完整解读/ }).check();
  const drawn = await canvas.getAttribute('data-drawn');
  expect(drawn).toContain(advice);
  expect(drawn).toContain('先核对约定');
  expect(drawn).not.toContain(question);
  expect(drawn).not.toContain(birth);
  expect(drawn).not.toContain('保留文字');
  const file = page.waitForEvent('download');
  await panel.getByRole('button', { name: /下载 PNG/ }).click();
  const download = await file;
  expect(download.suggestedFilename()).toBe('ArcanaVerse.png');
  const bytes = await readFile(await download.path());
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(bytes.readUInt32BE(16)).toBe(1080);
  expect(bytes.readUInt32BE(20)).toBe(1350);
  expect(bytes.toString('base64')).toBe(
    await canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL().split(',')[1]),
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('print dialog gets only the chosen reading and requires fresh consent for details', async ({ page }) => {
  const panel = await openReport(page);
  await expect(panel.locator('iframe')).toHaveAttribute('aria-hidden', 'true');
  await expect(panel.locator('iframe')).toHaveAttribute('tabindex', '-1');
  const frame = panel.frameLocator('iframe');
  const body = frame.locator('body');
  await body.evaluate(() => {
    window.print = () => {
      document.body.dataset.printed = document.body.textContent || '';
      window.dispatchEvent(new Event('afterprint'));
    };
  });
  const details = panel.getByRole('checkbox', { name: /打印时包含完整解读/ });
  await expect(details).not.toBeChecked();
  const print = panel.getByRole('button', { name: /打印.*PDF/ });
  await print.click();
  const summary = await body.getAttribute('data-printed');
  expect(summary).toContain(advice);
  expect(summary).not.toContain(birth);
  expect(summary).not.toContain(question);
  expect(summary).not.toContain('另一条');
  await details.check();
  await print.click();
  const full = await body.getAttribute('data-printed');
  for (const field of [birth, '本次资料怎样参与结果', '<b>保留文字</b>', '本次解读来源', 'test-reading-v1'])
    expect(full).toContain(field);
  for (const field of [question, '另一条', '私人备注']) expect(full).not.toContain(field);
  await expect(details).not.toBeChecked();
  await expect(body).toBeEmpty();
});

test('older readings without a verdict share an action without copying a sensitive summary', async ({
  page,
}) => {
  const panel = await openReport(page, false);
  const preview = panel.locator('canvas');
  await expect(preview).toHaveAttribute('data-drawn', /复核一次/);
  expect(await preview.getAttribute('data-drawn')).not.toContain(birth);
});
