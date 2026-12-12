import { test, expect } from '@playwright/test';

const rawHexagram = {
  cast: [7, 7, 7, 7, 7, 7],
  original: { number: 1, name: '乾', fullName: '乾为天' },
  question: '这是保存时的原始问题',
  notes: '原始结果仍然可查',
};

test('saved hexagram readings keep the original title, items and version in record details', async ({
  page,
}) => {
  await page.goto('/#/workshop/iching');
  await page.getByRole('combobox', { name: '初爻 · 最下方', exact: true }).selectOption('9');
  await page.getByRole('button', { name: '排出卦象', exact: true }).click();
  const original = page.getByRole('region', { name: '结果解读', exact: true });
  await expect(original).toBeVisible();
  const title = await original.locator('.rr-heading h3').innerText();
  const itemTitles = await original.locator('.rr-insight h4').allTextContents();
  const itemExplanations = await original.locator('.rr-insight > p').allTextContents();
  const verdict = await original.locator('.rr-verdict').innerText();
  const suitable = await original.locator('.rr-do li').allTextContents();
  const avoid = await original.locator('.rr-dont li').allTextContents();
  await original.getByText('解读依据与适用范围', { exact: true }).click();
  const version = await original.locator('.rr-version').innerText();
  await page.getByRole('button', { name: '保存记录', exact: true }).click();

  await page.goto('/#/records');
  await page.getByRole('button', { name: '查看完整记录', exact: true }).click();
  const detail = page.locator('.record-detail');
  const restored = detail.getByRole('region', { name: '结果解读', exact: true });
  await expect(restored).toBeVisible();
  await expect(restored.locator('.rr-heading h3')).toHaveText(title);
  await expect(restored.locator('.rr-insight h4')).toHaveText(itemTitles);
  await expect(restored.locator('.rr-insight > p')).toHaveText(itemExplanations);
  await expect(restored.locator('.rr-verdict')).toHaveText(verdict);
  await expect(restored.locator('.rr-do li')).toHaveText(suitable);
  await expect(restored.locator('.rr-dont li')).toHaveText(avoid);
  await restored.getByText('解读依据与适用范围', { exact: true }).click();
  await expect(restored.locator('.rr-version')).toHaveText(version);
  await expect(detail.locator('.snapshot-fields').first()).toContainText('乾为天');
});

test('legacy records show their original result without creating a new interpretation', async ({ page }) => {
  await page.addInitScript((data) => {
    localStorage.setItem(
      'arcanaverse.records.v1',
      JSON.stringify([
        {
          id: 'legacy-hexagram',
          title: '旧版易经记录',
          tool: 'iching',
          createdAt: '2026-12-11T12:00:00Z',
          data,
        },
      ]),
    );
  }, rawHexagram);
  await page.goto('/#/records');
  await page.getByRole('button', { name: '查看完整记录', exact: true }).click();
  const detail = page.locator('.record-detail');
  await expect(
    detail.getByText('这条旧记录未保存通俗解读；下方保留当时的原始结果。', { exact: true }),
  ).toBeVisible();
  await expect(detail.getByRole('region', { name: '结果解读', exact: true })).toHaveCount(0);
  await expect(detail.locator('.snapshot-fields').first()).toContainText('乾为天');
  await expect(detail.getByText(rawHexagram.question, { exact: true })).toBeVisible();
  await expect(detail.getByText(rawHexagram.notes, { exact: true })).toBeVisible();
  const stored = await page.evaluate(
    () => JSON.parse(localStorage.getItem('arcanaverse.records.v1') || '[]')[0],
  );
  expect(Object.hasOwn(stored.data, 'reading')).toBe(false);
});

test('invalid saved readings show a note without unsafe links or recalculation', async ({ page }) => {
  await page.addInitScript((raw) => {
    localStorage.setItem(
      'arcanaverse.records.v1',
      JSON.stringify([
        {
          id: 'invalid-reading',
          title: '损坏解读快照',
          tool: 'iching',
          createdAt: '2026-12-11T12:00:00Z',
          data: {
            ...raw,
            reading: {
              version: 'saved-version-invalid',
              toolId: 'iching',
              title: '保存时的标题',
              summary: '保存时的摘要',
              items: [
                {
                  id: 'saved-item',
                  title: '保存时的观察',
                  explanation: '保存时的解释',
                  evidence: ['保存时的证据'],
                  sourceIds: ['unsafe-source'],
                },
              ],
              nextSteps: ['保存时的行动'],
              boundary: '保存时的适用范围',
              sources: [
                { id: 'unsafe-source', title: '无效来源', url: 'javascript:alert(1)', scope: '无效链接' },
              ],
            },
          },
        },
      ]),
    );
  }, rawHexagram);
  await page.goto('/#/records');
  await page.getByRole('button', { name: '查看完整记录', exact: true }).click();
  const detail = page.locator('.record-detail');
  await expect(detail.getByRole('note')).toHaveText(
    '保存的解读快照无法读取，原始结果仍保留。未按当前规则重新计算。',
  );
  await expect(detail.getByRole('region', { name: '结果解读', exact: true })).toHaveCount(0);
  await expect(detail.locator('a[href^="javascript:"]')).toHaveCount(0);
  await expect(detail.getByText(rawHexagram.question, { exact: true })).toBeVisible();
  await expect(detail.getByText(rawHexagram.notes, { exact: true })).toBeVisible();
});
