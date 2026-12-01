import assert from 'node:assert/strict';

const base = new URL(process.env.SITE_URL ?? '');
assert.equal(base.protocol, 'https:', 'SITE_URL must be an HTTPS deployment URL.');
assert(!base.username && !base.password && !base.search && !base.hash, 'Use the plain deployment URL.');
if (!base.pathname.endsWith('/')) base.pathname += '/';

async function request(route, expectedStatus = 200) {
  const url = new URL(route, base);
  let lastError;
  for (let attempt = 0; attempt < 10; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: 'follow' });
      assert.equal(response.status, expectedStatus, `${url.pathname}: unexpected HTTP status.`);
      assert.equal(new URL(response.url).protocol, 'https:', 'The published response must remain on HTTPS.');
      const body = await response.text();
      assert(body.length > 0, `${url.pathname}: empty response.`);
      return { response, body };
    } catch (error) {
      lastError = error;
      if (attempt < 9) await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
  throw lastError;
}

for (const route of ['', 'lessons/', 'opportunities/', 'opportunities/archive/', 'fellowship/', 'partners/', 'about/', 'contact/']) {
  const { body } = await request(route);
  assert.match(body, /<main\b/, `${route}: expected public page structure.`);
  assert.match(body, /<h1\b/, `${route}: expected main heading.`);
  const localReferences = [...body.matchAll(/\b(?:href|src)="(\/[^"#]+)"/g)].map(match => match[1]);
  assert(localReferences.every(path => path.startsWith(base.pathname)), `${route}: a local reference ignores the hosting base path.`);
  console.log(`Verified HTTPS page: ${new URL(route, base)}`);
}
const css = await request('styles.css');
assert.match(css.response.headers.get('content-type') ?? '', /text\/css/);
const script = await request('search.js');
assert.match(script.body, /data-filter-root/);
const release = JSON.parse((await request('release.json')).body);
assert.equal(release.formatVersion, 1);
assert.equal(release.basePath, base.pathname);
assert(Number.isFinite(Date.parse(release.generatedAt)), 'Release must identify its generation time.');
await request('__asap_missing_page_check__/', 404);
console.log('Live HTTPS checks passed: 8 pages, CSS, JavaScript, release metadata, and custom 404.');
console.log('This is a point-in-time check, not an uptime or accessibility certification.');
