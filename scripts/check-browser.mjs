import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

// Playwright is installed only by the verification job, not by the site build.
const base = new URL(process.env.SITE_URL ?? '');
assert.equal(base.protocol, 'https:', 'SITE_URL must be the deployed HTTPS address.');
assert(!base.username && !base.password && !base.search && !base.hash);
if (!base.pathname.endsWith('/')) base.pathname += '/';
const route = value => new URL(value, base).href;
const errors = [];
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
console.log('Browser version:', browser.version());
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(15000);
  await page.goto(base.href, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('h1').count(), 1);
  assert(await page.locator('main').isVisible());
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Lesson plans', exact: true }).click();
  await page.waitForSelector('[data-filter-fields]:not([disabled])');
  const records = await page.locator('[data-search-item]').evaluateAll(items => items.map(item => ({
    text: item.dataset.searchText.toLowerCase(), grade: item.dataset.grade,
    href: item.querySelector('h3 a').getAttribute('href'),
  })));
  assert(records.length > 0, 'The deployed library must contain public lesson resources.');
  const term = records.some(item => item.text.includes('password')) ? 'password' : records[0].text.split(/\s+/)[0];
  const expected = records.filter(item => item.text.includes(term)).length;
  await page.locator('#lesson-search').fill(`  ${term.toUpperCase()}  `);
  await page.waitForFunction(n => document.querySelectorAll('[data-search-item]:not([hidden])').length === n, expected);
  const shown = await page.locator('[data-search-item]:visible').allTextContents();
  assert.equal(shown.length, expected);
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await page.waitForFunction(n => document.querySelectorAll('[data-search-item]:not([hidden])').length === n, records.length);
  const grade = records.some(item => item.grade === '8') ? '8' : records[0].grade;
  await page.locator('#lesson-grade').selectOption(grade);
  await page.waitForFunction(n => document.querySelectorAll('[data-search-item]:not([hidden])').length === n, records.filter(item => item.grade === grade).length);
  assert((await page.locator('[data-search-item]:visible').evaluateAll(items => items.map(item => item.dataset.grade))).every(value => value === grade));
  await page.locator('#lesson-search').fill('asap-no-matching-resource-8c71df09');
  await page.waitForSelector('[data-filter-empty]:not([hidden])');
  assert.equal(await page.locator('[data-search-item]:visible').count(), 0);
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await page.waitForFunction(n => document.querySelectorAll('[data-search-item]:not([hidden])').length === n, records.length);

  const detail = new URL(records.find(item => item.text.includes('confidentiality'))?.href ?? records[0].href, base).href;
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const url of [base.href, route('lessons/'), detail]) {
      await page.goto(url, { waitUntil: 'networkidle' });
      const dimensions = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: innerWidth }));
      assert(dimensions.page <= dimensions.viewport + 1, `Horizontal overflow at ${width}px on ${url}: ${JSON.stringify(dimensions)}`);
      assert.equal(await page.locator('h1').count(), 1);
    }
  }
  await page.goto(base.href);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '#main');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'main');

  const noScript = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const plain = await noScript.newPage();
  plain.on('pageerror', error => errors.push(error.message));
  await plain.goto(route('lessons/'));
  assert.equal(await plain.locator('[data-search-item]').count(), records.length);
  assert.notEqual(await plain.locator('[data-filter-fields]').getAttribute('disabled'), null);
  assert(await plain.locator('#lesson-search').isDisabled());
  assert(await plain.locator('#lesson-grade').isDisabled());
  await plain.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Fellowship', exact: true }).click();
  assert(await plain.locator('h1').isVisible());

  const bundleUrl = new URL('../content-bundle.json', import.meta.url);
  const original = JSON.parse(await readFile(bundleUrl, 'utf8'));
  const studio = await context.newPage();
  studio.on('pageerror', error => errors.push(error.message));
  await studio.goto(pathToFileURL(fileURLToPath(new URL('../tools/content-studio/index.html', import.meta.url))).href);
  await studio.locator('#bundle-file').setInputFiles(fileURLToPath(bundleUrl));
  await studio.waitForFunction(n => document.querySelector('#bundle-status').textContent.includes(`${n} lessons`), original.lessons.length);
  await studio.locator('[data-kind="lessons"]').click();
  await studio.locator('#record-list .item button').first().click();
  assert.equal(await studio.locator('#field-author').inputValue(), original.lessons[0].author ?? '');
  await studio.locator('#preview').click();
  assert(await studio.locator('#preview-dialog').isVisible());
  assert.equal(await studio.locator('#preview-title').textContent(), original.lessons[0].title);
  await studio.locator('#close-preview').click();
  const downloadEvent = studio.waitForEvent('download');
  await studio.locator('#download').click();
  const download = await downloadEvent;
  const stream = await download.createReadStream();
  assert(stream, 'Content Studio must produce a downloadable bundle.');
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const roundtrip = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  assert.deepEqual(roundtrip, original, 'Offline load/download must preserve the public content and attribution.');
  assert.deepEqual(errors, [], 'Pages must not raise uncaught JavaScript errors.');
  console.log('Browser checks passed: navigation, search, grade filtering, empty/reset, 320/390/1440px reflow, keyboard skip link, no-JS reading, and offline editor preview/download.');
  console.log('These functional checks do not establish full WCAG conformance or pedagogical review.');
} finally {
  await browser.close();
}
