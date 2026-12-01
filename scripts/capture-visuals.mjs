import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = new URL(process.env.SITE_URL);
if (base.protocol !== 'https:' || base.username || base.password) throw new Error('Use the checked HTTPS deployment address.');
if (!base.pathname.endsWith('/')) base.pathname += '/';
await mkdir('verification-screenshots', { recursive: true });
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const cases = [
    ['reference-home', 'https://stemteachers.asu.edu/'],
    ['reference-lessons', 'https://stemteachers.asu.edu/stem-lesson-plans'],
    ['site-home', base.href],
    ['site-lessons', new URL('lessons/', base).href],
    ['site-fellows', new URL('our-fellows/', base).href],
    ['site-fellows-gallery', new URL('our-fellows/#meet-our-fellows', base).href],
    ['site-profile', new URL('our-fellows/andrea-pineda/', base).href],
    ['site-partners', new URL('partners/', base).href],
  ];
  for (const [name, url] of cases) {
    try {
      const response = await page.goto(url, { waitUntil: 'load', timeout: 45000 });
      // A fragment-only navigation has no new HTTP response.
      if (response && !response.ok()) throw new Error(`HTTP ${response.status()}`);
      if (!response && new URL(page.url()).href !== new URL(url).href) throw new Error('The expected page was not reached.');
      await page.waitForFunction(() => [...document.querySelectorAll('main img')].filter(image => {
        const box = image.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && box.top < innerHeight && box.bottom > 0;
      }).every(image => image.complete && image.naturalWidth > 0), { timeout: 15000 });
      await page.screenshot({ path: `verification-screenshots/${name}.png`, animations: 'disabled', timeout: 15000 });
      console.log(`Captured visual review: ${name}`);
    } catch (error) {
      if (!name.startsWith('reference-')) throw error;
      console.log(`Original source visual unavailable: ${name}: ${error.message.split('\n')[0]}`);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base.href, { waitUntil: 'load' });
  await page.screenshot({ path: 'verification-screenshots/site-home-mobile.png', animations: 'disabled' });
} finally { await browser.close(); }
