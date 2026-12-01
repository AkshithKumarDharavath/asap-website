import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

// Browser packages are verification-only; the website build has no dependencies.
const base = new URL(process.env.SITE_URL ?? '');
assert.equal(base.protocol, 'https:', 'SITE_URL must be the deployed HTTPS address.');
assert(!base.username && !base.password && !base.search && !base.hash);
if (!base.pathname.endsWith('/')) base.pathname += '/';
const route = value => new URL(value, base).href;
const textValue = value => String(value).replace(/\s+/gu, ' ').trim();
const original = JSON.parse(await readFile(new URL('../content-bundle.json', import.meta.url), 'utf8'));
const site = JSON.parse(await readFile(new URL('../src/data/site.json', import.meta.url), 'utf8'));
const errors = [];
const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
console.log('Browser version:', browser.version());
const watch = page => page.on('pageerror', error => errors.push(error.message));
const stableJSON = value => JSON.stringify(value, (_key, item) => item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item);
const digest = value => createHash('sha256').update(stableJSON(value)).digest('hex');
async function loadedImages(page) {
  for (const image of await page.locator('main img').all()) {
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(image => image.decode());
    assert(await image.evaluate(image => image.naturalWidth > 0), 'An original site photograph did not load.');
    assert.equal(new URL(await image.getAttribute('src'), base).origin, base.origin);
    assert.equal(await image.evaluate(image => getComputedStyle(image).objectFit === 'cover'), false, 'Source photos and logos should remain uncropped.');
  }
}
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage(); watch(page); page.setDefaultTimeout(15000);
  await page.goto(base.href, { waitUntil: 'load' });
  assert.equal(await page.locator('h1').count(), 1);
  assert(await page.locator('main').isVisible());
  assert.equal(await page.locator('#impact .impact-stat').count(), site.impact.stats.length);
  assert((await page.locator('#impact').textContent()).includes('247,000+'));
  assert((await page.locator('.impact-period').textContent()).includes(site.impact.period));
  const carousel = page.locator('[data-quote-carousel]');
  assert.equal(await carousel.locator('[data-quote-item]').count(), site.quotes.length);
  await carousel.locator('[data-quote-controls]:not([hidden])').waitFor();
  const currentQuote = carousel.locator('[data-quote-item]:not([hidden]) cite');
  assert.equal(await currentQuote.textContent(), site.quotes[0].author);
  await carousel.locator('[data-quote-next]').click();
  assert.equal(await currentQuote.textContent(), site.quotes[1].author);
  await carousel.locator('[data-quote-prev]').click();
  assert.equal(await currentQuote.textContent(), site.quotes[0].author);
  await loadedImages(page);
  const footer = await page.locator('footer').textContent();
  for (const removed of ['Generation time does not mean every source was reverified', 'No production availability or automatic failover is represented']) assert(!footer.includes(removed));

  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  assert.equal(await navigation.getByRole('link', { name: 'Fellowship', exact: true }).count(), 0);
  assert.equal(await navigation.getByRole('link', { name: 'Our Fellows', exact: true }).count(), 1);
  assert.deepEqual(await navigation.locator('a').allTextContents(), ['Home', 'Opportunities', 'Our Fellows', 'Lesson plans', 'Partners', 'About', 'Contact']);
  assert.equal(await page.locator('main .fellows-preview, main .fellow-card').count(), 0, 'Fellow profiles belong on Our Fellows, not the homepage.');
  assert((site.awards?.length ?? 0) >= 2, 'Both program awards must be included.');
  assert.equal(await page.locator('.award-card').count(), site.awards.length);
  for (let index = 0; index < site.awards.length; index++) assert.equal(await page.locator('.award-card h3').nth(index).textContent(), site.awards[index].title);
  const fellowshipLink = page.getByRole('link', { name: 'Explore the fellowship', exact: true });
  assert.equal(await fellowshipLink.getAttribute('href'), new URL('opportunities/#fellowship', base).pathname + '#fellowship');
  await fellowshipLink.click();
  await page.waitForFunction(() => document.getElementById('fellowship')?.open === true);
  assert.equal(new URL(page.url()).hash, '#fellowship');
  assert.equal(await page.locator('.opportunities-page input[type="search"], .opportunities-page select, .opportunities-page [data-filter-root]').count(), 0);
  for (const id of ['current', 'ongoing', 'previous']) assert.equal(await page.locator(`section#${id}`).count(), 1);
  const publicOpportunities = original.opportunities.filter(record => record.publicationStatus !== 'draft');
  assert.equal(await page.locator('.opportunity-entry').count(), publicOpportunities.length);
  assert(await page.locator('.timeline-month-label').count() > 0);
  for (const record of publicOpportunities) {
    const id = record.slug === 'aps-foundation-asap-fellowship-2026-2027' ? 'fellowship' : `opportunity-${record.slug}`;
    const entry = page.locator(`details#${id}`);
    assert.equal(await entry.count(), 1, record.slug);
    assert.equal(await entry.locator('.opportunity-title').textContent(), record.title);
    const text = textValue(await entry.locator('.opportunity-content').textContent());
    for (const paragraph of record.description?.length ? record.description : [record.summary]) assert(text.includes(textValue(paragraph)), `Missing full opportunity text: ${record.slug}`);
  }
  const accordion = page.locator('#fellowship'), summary = accordion.locator(':scope > summary');
  await summary.focus(); await page.keyboard.press('Enter');
  assert.equal(await accordion.evaluate(element => element.open), false);
  await page.keyboard.press('Enter'); assert.equal(await accordion.evaluate(element => element.open), true);
  assert(await accordion.locator('.opportunity-content').isVisible());

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Lesson plans', exact: true }).click();
  await page.waitForSelector('[data-filter-fields]:not([disabled])');
  const records = await page.locator('[data-search-item]').evaluateAll(items => items.map(item => ({ text: item.dataset.searchText.toLowerCase(), title: item.querySelector('h3 a').textContent, date: item.dataset.sourceDate || '', grades: JSON.parse(item.dataset.gradeValues || JSON.stringify([item.dataset.grade])), subjects: JSON.parse(item.dataset.subjectValues || JSON.stringify([item.dataset.subject])), tags: JSON.parse(item.dataset.tagValues || '[]'), href: item.querySelector('h3 a').getAttribute('href') })));
  assert.equal(records.length, original.lessons.filter(item => item.publicationStatus === 'published').length);
  assert(records.length > 0, 'The deployed catalog must contain published resources.');
  const sources = new Map(original.lessons.filter(item => item.publicationStatus === 'published').map(item => [item.slug, item]));
  let previousDate = Infinity, unknownDatesStarted = false;
  for (let index = 0; index < records.length; index++) {
    const record = records[index], slug = new URL(record.href, base).pathname.split('/').filter(Boolean).at(-1);
    assert.equal(record.date, sources.get(slug)?.sourceDate ?? '', `Source date changed for ${slug}`);
    assert.deepEqual(record.subjects, sources.get(slug)?.subjects ?? [sources.get(slug)?.subject], `Subject labels changed for ${slug}`);
    assert.deepEqual(record.tags, sources.get(slug)?.tags ?? [], `Topic tags changed for ${slug}`);
    const timestamp = record.date ? Date.parse(record.date) : -Infinity;
    if (record.date) { assert(!unknownDatesStarted, 'Undated lessons must appear after dated lessons.'); assert(Number.isFinite(timestamp)); }
    else unknownDatesStarted = true;
    assert(timestamp <= previousDate, `Lesson dates must run newest first: ${record.title}`);
    if (index && timestamp === previousDate) assert(records[index - 1].title.localeCompare(record.title) <= 0, 'Lessons sharing a source date use the title fallback.');
    previousDate = timestamp;
  }
  assert(records[0].date, 'The first catalog item must show its newest recorded source date.');
  const firstSource = sources.get(new URL(records[0].href, base).pathname.split('/').filter(Boolean).at(-1));
  const sourceLabels = { 'cms-created': 'Added to ASAP', published: 'Published', 'resource-created': 'Teaching file created' };
  const firstCard = page.locator('[data-search-item]').first();
  assert.equal(await firstCard.locator('.lesson-date time').getAttribute('datetime'), firstSource.sourceDate);
  assert((await firstCard.locator('.lesson-date').textContent()).includes(sourceLabels[firstSource.sourceDateKind] || 'Recorded lesson date'));
  const pageSize = Number(await page.locator('[data-filter-root]').getAttribute('data-page-size')) || 24;
  const visible = page.locator('[data-search-item]:not([hidden])');
  const waitCount = n => page.waitForFunction(n => document.querySelectorAll('[data-search-item]:not([hidden])').length === n, n);
  await waitCount(Math.min(records.length, pageSize));
  if (records.length > pageSize) { await page.locator('[data-filter-more]').click(); await waitCount(Math.min(records.length, pageSize * 2)); }
  const term = records.some(item => item.text.includes('password')) ? 'password' : records[0].text.split(/\s+/)[0];
  await page.locator('#lesson-search').fill(`  ${term.toUpperCase()}  `);
  await waitCount(Math.min(records.filter(item => item.text.includes(term)).length, pageSize));
  assert((await visible.evaluateAll(items => items.map(item => item.dataset.searchText.toLowerCase()))).every(text => text.includes(term)));
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click(); await waitCount(Math.min(records.length, pageSize));
  const gradeOptions = await page.locator('#lesson-grade option').evaluateAll(items => items.map(item => item.value).filter(Boolean));
  const grade = gradeOptions.includes('8') ? '8' : gradeOptions[0]; assert(grade);
  await page.locator('#lesson-grade').selectOption(grade);
  const gradeRecords = records.filter(item => item.grades.includes(grade));
  await waitCount(Math.min(gradeRecords.length, pageSize));
  assert((await visible.evaluateAll(items => items.map(item => JSON.parse(item.dataset.gradeValues)))).every(values => values.includes(grade)));
  const subjectOptions = await page.locator('#lesson-subject option').evaluateAll(items => items.map(item => item.value).filter(Boolean));
  const subject = subjectOptions.find(value => gradeRecords.some(item => item.subjects.includes(value))); assert(subject);
  await page.locator('#lesson-subject').selectOption(subject);
  await waitCount(Math.min(gradeRecords.filter(item => item.subjects.includes(subject)).length, pageSize));
  assert((await visible.evaluateAll(items => items.map(item => JSON.parse(item.dataset.subjectValues)))).every(values => values.includes(subject)));
  await page.locator('#lesson-search').fill('asap-no-matching-resource-8c71df09');
  await page.waitForSelector('[data-filter-empty]:not([hidden])'); assert.equal(await visible.count(), 0);
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click(); await waitCount(Math.min(records.length, pageSize));

  const mostDetailed = original.lessons.filter(record => record.publicationStatus === 'published').sort((a,b)=>(b.subjects?.length||1)-(a.subjects?.length||1))[0];
  await page.goto(route(`lessons/${mostDetailed.slug}/`), { waitUntil: 'load' });
  const topics = textValue(await page.locator('.lesson-taxonomies').textContent());
  for (const label of [...(mostDetailed.subjects ?? [mostDetailed.subject]), ...(mostDetailed.tags ?? [])]) assert(topics.includes(textValue(label)), `A source taxonomy label is missing: ${label}`);
  await page.goto(route('lessons/'), { waitUntil: 'load' });

  const submitLink = page.locator('.lesson-share-panel a[href$="/lessons/submit/"]');
  assert.equal(await submitLink.count(), 1); await submitLink.click();
  assert(site.lessonSubmissionUrl, 'The verified lesson submission route must be configured.');
  assert.equal(await page.locator('.submission-panel > a').first().getAttribute('href'), site.lessonSubmissionUrl);

  const profiles = site.teacherProfiles ?? [];
  assert(profiles.length >= 12, 'Original teacher profiles and newsletter profiles must be included.');
  await page.goto(route('our-fellows/'), { waitUntil: 'load' });
  assert.equal(await page.locator('#meet-our-fellows .fellow-card').count(), profiles.length);
  for (const section of site.fellowsSections ?? []) assert((await page.locator('main').textContent()).includes(section.title));
  await loadedImages(page);
  for (const profile of profiles) {
    await page.goto(route(`our-fellows/${profile.slug}/`), { waitUntil: 'load' });
    assert.equal(await page.locator('h1').textContent(), profile.name);
    const body = textValue(await page.locator('.fellow-profile-body').textContent());
    for (const paragraph of profile.paragraphs) assert(body.includes(textValue(paragraph)), `Missing profile text for ${profile.name}`);
    const links = await page.locator('.profile-sources a').evaluateAll(items => items.map(item => item.getAttribute('href')));
    for (const source of profile.sourceUrls) assert(links.includes(new URL(source).href), `Missing profile source for ${profile.name}`);
    if (profile.imageUrl) await loadedImages(page);
  }
  await page.goto(route('about/'), { waitUntil: 'load' });
  await loadedImages(page);
  await page.goto(route('partners/'), { waitUntil: 'load' });
  assert.equal(await page.locator('.focus-area-card').count(), 11);
  assert.equal(await page.locator('.partner-card').count(), 35);
  await loadedImages(page);

  const detail = new URL(records.find(item => item.text.includes('confidentiality'))?.href ?? records[0].href, base).href;
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const url of [base.href, route('lessons/'), detail, route('opportunities/'), route('our-fellows/'), route(`our-fellows/${profiles[0].slug}/`), route('partners/'), route('about/'), route('contact/')]) {
      await page.goto(url, { waitUntil: 'load' });
      const dimensions = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: innerWidth }));
      assert(dimensions.page <= dimensions.viewport + 1, `Horizontal overflow at ${width}px on ${url}: ${JSON.stringify(dimensions)}`);
      assert.equal(await page.locator('h1').count(), 1);
    }
  }
  const team = page.locator('.team-card'); assert.equal(await team.count(), site.contact.team.length);
  for (let index = 0; index < site.contact.team.length; index++) {
    const person = site.contact.team[index], card = team.nth(index);
    assert.equal(await card.locator('h3').textContent(), person.name);
    assert.equal(await card.locator('a[href^="mailto:"]').getAttribute('href'), `mailto:${person.email}`);
    if (person.phone) assert.equal(await card.locator('a[href^="tel:"]').getAttribute('href'), `tel:${person.phone.replace(/[^+0-9]/g, '')}`);
  }
  await page.locator('[data-contact-fields]:not([disabled])').waitFor();
  for (const name of ['firstName', 'lastName', 'email', 'message']) assert(await page.locator(`[data-contact-form] [name="${name}"]`).isEnabled());
  assert(await page.getByRole('button', { name: 'Prepare email' }).isVisible());
  await loadedImages(page); // No submit: this flow prepares a local mail draft, never a fake sent message.
  await page.goto(base.href); await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')), '#main');
  await page.keyboard.press('Enter'); assert.equal(await page.evaluate(() => document.activeElement.id), 'main');

  const noScript = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const plain = await noScript.newPage(); watch(plain); await plain.goto(route('lessons/'));
  assert.equal(await plain.locator('[data-search-item]').count(), records.length);
  assert(await plain.locator('#lesson-search').isDisabled());
  await plain.goto(route('opportunities/'));
  const nativeEntry = plain.locator('.opportunity-entry').first();
  assert.equal(await nativeEntry.evaluate(element => element.open), false);
  await nativeEntry.locator(':scope > summary').click(); assert.equal(await nativeEntry.evaluate(element => element.open), true);
  assert(await nativeEntry.locator('.opportunity-content').isVisible());
  await nativeEntry.locator(':scope > summary').focus(); await plain.keyboard.press('Enter');
  assert.equal(await nativeEntry.evaluate(element => element.open), false);
  await plain.goto(route('contact/')); assert.equal(await plain.locator('.team-card a[href^="mailto:"]').count(), site.contact.team.length);
  assert(await plain.locator('[name="firstName"]').isDisabled());
  const reduced = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  const calm = await reduced.newPage(); watch(calm); await calm.goto(base.href, { waitUntil: 'load' });
  assert.equal(await calm.evaluate(() => document.documentElement.classList.contains('motion-enabled')), false);
  assert.equal(await calm.locator('h1').evaluate(element => getComputedStyle(element).opacity), '1');

  const studio = await context.newPage(); watch(studio);
  await studio.goto(new URL('../tools/content-studio/index.html', import.meta.url).href);
  await studio.locator('#bundle-file').setInputFiles(fileURLToPath(new URL('../content-bundle.json', import.meta.url)));
  await studio.waitForFunction(n => document.querySelector('#bundle-status').textContent.includes(`${n} lessons`), original.lessons.length);
  await studio.locator('[data-kind="lessons"]').click(); assert.equal(await studio.locator('#record-list .item').count(), Math.min(100, original.lessons.length));
  if (original.lessons.length > 100) { await studio.locator('#show-more').click(); assert.equal(await studio.locator('#record-list .item').count(), Math.min(200, original.lessons.length)); }
  await studio.locator('#record-search').fill(original.lessons[0].slug);
  await studio.locator('#record-list .item button').first().click();
  assert.equal(await studio.locator('#field-author').inputValue(), original.lessons[0].author ?? '');
  await studio.locator('#preview').click(); assert(await studio.locator('#preview-dialog').isVisible());
  assert.equal(await studio.locator('#preview-title').textContent(), original.lessons[0].title); await studio.locator('#close-preview').click();
  const event = studio.waitForEvent('download'); await studio.locator('#download').click();
  const stream = await (await event).createReadStream(); assert(stream, 'Content Studio must download its bundle.');
  const chunks = []; for await (const chunk of stream) chunks.push(chunk);
  assert.equal(digest(JSON.parse(Buffer.concat(chunks).toString('utf8'))), digest(original), 'The full catalog and attribution must survive an offline roundtrip.');
  assert.deepEqual(errors, [], 'Pages must not raise uncaught JavaScript errors.');
  console.log(`Browser checks passed: ${records.length} lessons, ${publicOpportunities.length} native opportunity accordions, ${profiles.length} full profiles, awards, focus areas, submission route, pagination/facets, photos, responsive layouts, no-JS/reduced-motion, and full editorial roundtrip.`);
  console.log('Functional checks do not establish full WCAG conformance or pedagogical review.');
} finally { await browser.close(); }
