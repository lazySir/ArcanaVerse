import { mkdir, mkdtemp, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, expect } from '@playwright/test';
import { build, preview } from 'vite';

const workingRoot = process.cwd();
await mkdir('.local', { recursive: true });
const work = await mkdtemp('.local/offline-check-');
const outDir = join(workingRoot, work, 'site');
const cacheDir = join(workingRoot, work, 'cache');
const base = '/nested/arcana/';
async function filesUnder(path) {
  const entries = await readdir(path, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map(async (entry) => {
        const name = entry.name.replaceAll('\\', '/');
        return entry.isDirectory()
          ? (await filesUnder(join(path, entry.name))).map((child) => `${name}/${child}`)
          : [name];
      }),
    )
  )
    .flat()
    .sort();
}
async function release(version) {
  await build({
    configFile: join(workingRoot, 'vite.config.ts'),
    configLoader: 'runner',
    cacheDir,
    logLevel: 'warn',
    build: { outDir },
    plugins: [
      {
        name: 'offline-test-release-marker',
        transformIndexHtml: {
          order: 'pre',
          handler: (html) => html.replace('<html ', `<html data-offline-test-release="${version}" `),
        },
      },
    ],
  });
}
await release('one');
const listing = await filesUnder(outDir);
expect(listing).toContain('sw.js');
const staticFiles = listing.filter((file) => !file.endsWith('.map') && file !== 'sw.js');
const manifest = JSON.parse(await readFile(join(outDir, 'manifest.webmanifest'), 'utf8'));
expect(manifest.scope).toBe('./');
expect(manifest.start_url).toBe('./');
for (const size of [192, 512]) {
  const icon = manifest.icons.find((entry) => entry.sizes === `${size}x${size}`);
  const png = await readFile(join(outDir, icon.src));
  expect(png.readUInt32BE(16)).toBe(size);
  expect(png.readUInt32BE(20)).toBe(size);
}
let broken = false;
const server = await preview({
  root: workingRoot,
  configFile: false,
  base,
  cacheDir,
  build: { outDir },
  preview: { host: '127.0.0.1', port: 0 },
  plugins: [
    {
      name: 'simulate-incomplete-release',
      configurePreviewServer(app) {
        app.middlewares.use((req, res, next) => {
          if (broken && req.url?.includes('WesternTools-') && req.url.endsWith('.js')) {
            res.setHeader('Content-Type', 'text/html');
            res.end('<!doctype html>Incomplete release');
          } else next();
        });
      },
    },
  ],
});
const url = new URL(base, server.resolvedUrls.local[0]).href;
const browser = await chromium.launch();
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const exceptions = [];
  page.on('pageerror', (error) => exceptions.push(error.message));
  const errors = [];
  page.on('requestfailed', (request) => errors.push(`${request.url()} ${request.failure()?.errorText}`));
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector('html[data-offline-test-release="one"]'));
  await page.waitForFunction(() => navigator.serviceWorker.controller, undefined, { timeout: 12000 });
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(scope).toBe(url);
  const cached = () =>
    page.evaluate(async () => {
      const names = await caches.keys();
      return (
        await Promise.all(
          names.map(async (name) => (await (await caches.open(name)).keys()).map((r) => r.url)),
        )
      )
        .flat()
        .sort();
    });
  const first = await cached();
  expect(first).toEqual(staticFiles.map((file) => new URL(file, url).href).sort());
  await page.evaluate(async () => {
    await caches.open('arcanaverse-offline:another-scope:v1');
    await (await fetch('./favicon.svg?private=ignored')).text();
    await (await fetch('./not-an-app-resource')).text();
  });
  expect(await cached()).toEqual(first);
  await context.setOffline(true);
  await page.goto(url + 'index.html#/workshop/iching');
  await page.getByRole('button', { name: '排出卦象', exact: true }).click();
  await expect(page.locator('.rr-verdict')).toBeVisible();
  await page.goto(url + '#/workshop/natal');
  await page.locator('.west-tool').getByRole('button', { name: /^生成/ }).click();
  await expect(page.locator('.result-reading')).toBeVisible();
  await page.reload();
  await expect(page.locator('.west-tool')).toBeVisible();
  await context.setOffline(false);
  if (exceptions.length || errors.length) throw new Error(JSON.stringify({ exceptions, errors }));

  const update = () =>
    page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      await registration.update();
      const worker = registration.installing;
      if (!worker) return registration.waiting?.state ?? 'redundant';
      return new Promise((resolve) =>
        worker.addEventListener('statechange', () => {
          if (worker.state !== 'installing') resolve(worker.state);
        }),
      );
    });
  await release('two');
  broken = true;
  expect(await update()).toBe('redundant');
  expect(await cached()).toEqual(first);
  broken = false;
  await release('three');
  expect(await update()).toBe('installed');
  // An observer outside the worker's scope can track activation without keeping the old worker alive.
  // Navigating immediately after page.close() would race the browser releasing its last client.
  const next = await context.newPage();
  const observer = new URL('/worker-observer.html', url).href;
  await next.route(observer, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Observer</title>' }),
  );
  await next.goto(observer);
  expect(await next.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
  const workerState = () =>
    next.evaluate(async (scope) => {
      const registration = await navigator.serviceWorker.getRegistration(scope);
      return [registration?.active?.state, registration?.waiting?.state ?? null];
    }, url);
  expect(await workerState()).toEqual(['activated', 'installed']);
  await context.setOffline(true);
  const second = await context.newPage();
  await second.goto(url + '#/space/backup');
  await expect(second.locator('.install-app')).toContainText('新版已下载');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-offline-test-release', 'one');
  await page.close();
  expect(await workerState()).toEqual(['activated', 'installed']);
  await second.close();
  await expect.poll(workerState, { timeout: 12000 }).toEqual(['activated', null]);
  await next.goto(url + '#/today');
  await expect(next.locator('html')).toHaveAttribute('data-offline-test-release', 'three');
  await expect(next.getByRole('group', { name: '选择测算方式' })).toBeVisible();
  const caches = await next.evaluate(() => window.caches.keys());
  expect(caches).toContain('arcanaverse-offline:another-scope:v1');
  expect(caches).toHaveLength(2);
  await next.goto(url + '#/space/actions');
  await expect(next.getByRole('heading', { name: '行动回顾', exact: true })).toBeVisible();
  await next.goto(url + '#/space/backup');
  await expect(next.locator('.install-app')).toContainText('离线资源已就绪');
  console.log(
    `Verified ${first.length} precached files, offline lazy tools, failed install and waiting update at ${base} (${work})`,
  );
} finally {
  await browser.close();
  await server.close();
}
