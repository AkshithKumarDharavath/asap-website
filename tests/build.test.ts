import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { buildSite } from '../scripts/build.ts';

const now = new Date('2026-12-01T18:00:00Z');

test('build refuses a content-import lock and cannot replace source directories', async () => {
  const f = await fixture();
  try {
    const lock = path.join(f.projectRoot, 'src/data/.content-import.lock');
    await fs.writeFile(lock, 'active content update');
    await assert.rejects(buildSite({ ...f, now }), /already running/);
    assert.equal(await fs.readFile(lock, 'utf8'), 'active content update');
    await fs.rm(lock);
    const docs = path.join(f.projectRoot, 'docs');
    await fs.mkdir(docs);
    await fs.writeFile(path.join(docs, 'keep.md'), 'Keep this source');
    await assert.rejects(buildSite({ ...f, now, outDir: docs }), /permitted output/);
    assert.equal(await fs.readFile(path.join(docs, 'keep.md'), 'utf8'), 'Keep this source');
    const alias = path.join(f.root, 'alias');
    await fs.symlink(f.projectRoot, alias);
    await assert.rejects(buildSite({ ...f, now, outDir: path.join(alias, 'docs') }), /Resolved build output/);
    assert.equal(await fs.readFile(path.join(docs, 'keep.md'), 'utf8'), 'Keep this source');
  } finally { await f.cleanup(); }
});
const opportunity = (overrides: Record<string, unknown> = {}) => ({
  slug: 'classroom-materials',
  title: 'Classroom materials support',
  summary: 'Support for hands-on classroom learning.',
  category: 'Grant',
  audience: 'K–12 educators',
  deadline: '2027-02-12T23:59:00-07:00',
  timezone: 'America/Phoenix',
  sourceUrl: 'https://example.org/grant',
  publicationStatus: 'published',
  sample: false,
  reviewedAt: '2026-12-01',
  ...overrides,
});
const lesson = (overrides: Record<string, unknown> = {}) => ({
  slug: 'paper-bridges',
  title: 'Engineering paper bridges',
  summary: 'Investigate how a structure carries a load.',
  subject: 'Engineering',
  gradeBand: '6–8',
  durationMinutes: 45,
  sourceUrl: 'https://example.org/lesson',
  publicationStatus: 'published',
  sample: false,
  reviewedAt: '2026-12-01',
  ...overrides,
});

async function fixture() {
  const root = await fs.mkdtemp(path.join(process.cwd(), '.test-build-'));
  const projectRoot = path.join(root, 'project');
  const outDir = path.join(root, 'dist');
  const site = {
    name: 'ASAP',
    description: 'Resources for Arizona educators.',
    reviewedAt: '2026-12-01',
    contactEmail: 'Amanda.Whitehurst@asu.edu',
    newsletterUrl: 'https://example.org/signup',
    partners: [{ name: 'STEM Partner', url: 'https://example.org/partner', description: 'Professional learning resources.' }],
    fellowship: {
      title: 'ASAP Fellowship', applicationStatus: 'closed', cohort: '2026–2027',
      startsAt: '2026-07-31', endsAt: '2027-05-01', summary: 'Supporting Arizona educators.',
      sourceUrl: 'https://example.org/fellowship',
    },
    aboutSummary: 'A program supporting hands-on STEM education.',
    sourceUrls: ['https://example.org/source'],
  };
  const dataDir = path.join(projectRoot, 'src/data');
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(path.join(projectRoot, 'public'), { recursive: true });
  async function writeData(name: string, value: unknown) {
    await fs.writeFile(path.join(dataDir, `${name}.json`), JSON.stringify(value));
  }
  await writeData('site', site);
  await writeData('opportunities', [opportunity()]);
  await writeData('lessons', [lesson()]);
  await fs.writeFile(path.join(projectRoot, 'public/styles.css'), 'body{color:#191919}');
  await fs.writeFile(path.join(projectRoot, 'public/search.js'), '/* local progressive filtering */');
  await fs.writeFile(path.join(projectRoot, 'public/robots.txt'), 'User-agent: *\nDisallow: /\n');
  return { root, projectRoot, outDir, site, writeData, cleanup: () => fs.rm(root, { recursive: true, force: true }) };
}

async function readOutput(directory: string): Promise<string> {
  let combined = '';
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) combined += await readOutput(file);
    else if (/\.(?:html|json)$/u.test(entry.name)) combined += await fs.readFile(file, 'utf8');
  }
  return combined;
}

test('build creates complete public routes, local assets, and release metadata', async () => {
  const f = await fixture();
  try {
    await buildSite({ ...f, now });
    const required = [
      'index.html', 'opportunities/index.html', 'opportunities/archive/index.html',
      'opportunities/details/classroom-materials/index.html', 'lessons/index.html',
      'lessons/paper-bridges/index.html', 'fellowship/index.html', 'about/index.html',
      'partners/index.html', 'contact/index.html', '404.html', 'styles.css', 'search.js', 'release.json',
    ];
    for (const file of required) assert((await fs.stat(path.join(f.outDir, file))).isFile(), file);
    const home = await fs.readFile(path.join(f.outDir, 'index.html'), 'utf8');
    assert.match(home, /<main\b/u);
    assert.match(home, /<h1\b/u);
    assert.match(home, /noindex/u);
    assert.match(home, /Classroom materials support/u);
    const release = JSON.parse(await fs.readFile(path.join(f.outDir, 'release.json'), 'utf8'));
    assert.equal(release.generatedAt, now.toISOString());
    assert.equal(release.mode, 'independent-preview');
    assert.equal(release.publishedLessonCount, 1);
  } finally { await f.cleanup(); }
});

test('draft records and private fields never enter rendered HTML or release metadata', async () => {
  const f = await fixture();
  try {
    await f.writeData('opportunities', [
      opportunity({ internalPhone: 'PRIVATE_PHONE_SENTINEL' }),
      opportunity({ slug: 'draft-opportunity', title: 'DRAFT_OPPORTUNITY_SENTINEL', publicationStatus: 'draft' }),
    ]);
    await f.writeData('lessons', [
      lesson({ consentRecord: 'PRIVATE_CONSENT_SENTINEL' }),
      lesson({ slug: 'draft-lesson', title: 'DRAFT_LESSON_SENTINEL', publicationStatus: 'draft' }),
    ]);
    await buildSite({ ...f, now });
    const output = await readOutput(f.outDir);
    for (const sentinel of ['PRIVATE_PHONE_SENTINEL', 'PRIVATE_CONSENT_SENTINEL', 'DRAFT_OPPORTUNITY_SENTINEL', 'DRAFT_LESSON_SENTINEL']) {
      assert(!output.includes(sentinel), sentinel);
    }
    await assert.rejects(fs.stat(path.join(f.outDir, 'opportunities/details/draft-opportunity/index.html')));
    await assert.rejects(fs.stat(path.join(f.outDir, 'lessons/draft-lesson/index.html')));
  } finally { await f.cleanup(); }
});

test('content text and search attributes are escaped instead of becoming executable markup', async () => {
  const f = await fixture();
  try {
    await f.writeData('opportunities', [opportunity({
      title: '<img src=x onerror="boom">',
      summary: 'A "quote" ><script>boom()</script> & classroom activity.',
      audience: 'Educators" onmouseover="boom',
    })]);
    await buildSite({ ...f, now });
    const home = await fs.readFile(path.join(f.outDir, 'index.html'), 'utf8');
    const detail = await fs.readFile(path.join(f.outDir, 'opportunities/details/classroom-materials/index.html'), 'utf8');
    for (const html of [home, detail]) {
      assert(!html.includes('<img src=x'));
      assert(!html.includes('<script>boom()'));
      assert.match(html, /&lt;img/u);
      assert.match(html, /&amp;/u);
    }
    assert(!home.includes('onmouseover="boom'));
  } finally { await f.cleanup(); }
});

test('project hosting base path prefixes all local navigation and asset references', async () => {
  const f = await fixture();
  try {
    await buildSite({ ...f, now, basePath: '/asap/' });
    const output = await readOutput(f.outDir);
    const references = [...output.matchAll(/\b(?:href|src)="(\/[^"#]*)"/gu)].map((match) => match[1]);
    assert(references.length > 10);
    assert(references.every((reference) => reference.startsWith('/asap/') && !reference.includes('//')));
    assert(references.includes('/asap/styles.css'));
    assert(references.includes('/asap/opportunities/'));
    await assert.rejects(buildSite({ ...f, now, basePath: '/../escape/' }));
    await assert.rejects(buildSite({ ...f, now, basePath: '/asap/?unsafe=1' }));
  } finally { await f.cleanup(); }
});

test('failed validation preserves the previous release rather than removing it', async () => {
  const f = await fixture();
  try {
    await fs.mkdir(f.outDir, { recursive: true });
    const sentinel = path.join(f.outDir, 'previous-release.txt');
    await fs.writeFile(sentinel, 'last healthy release');
    await f.writeData('opportunities', [opportunity({ deadline: '2027-02-30T23:59:00-07:00' })]);
    await assert.rejects(buildSite({ ...f, now }));
    assert.equal(await fs.readFile(sentinel, 'utf8'), 'last healthy release');
    await f.writeData('opportunities', [opportunity()]);
    await f.writeData('site', { ...f.site, newsletterUrl: 'javascript:alert(1)' });
    await assert.rejects(buildSite({ ...f, now }));
    assert.equal(await fs.readFile(sentinel, 'utf8'), 'last healthy release');
    await fs.rm(path.join(f.projectRoot, 'src/data/lessons.json'));
    await assert.rejects(buildSite({ ...f, now }));
    assert.equal(await fs.readFile(sentinel, 'utf8'), 'last healthy release');
  } finally { await f.cleanup(); }
});

test('public asset symlinks cannot pull files outside the public build into a release', async () => {
  const f = await fixture();
  try {
    await fs.mkdir(f.outDir, { recursive: true });
    const previous = path.join(f.outDir, 'previous-release.txt');
    await fs.writeFile(previous, 'last healthy release');
    const privateFile = path.join(f.root, 'private-data.txt');
    await fs.writeFile(privateFile, 'PRIVATE_FILE_SENTINEL');
    await fs.symlink(privateFile, path.join(f.projectRoot, 'public/leak.txt'));
    await assert.rejects(buildSite({ ...f, now }));
    assert.equal(await fs.readFile(previous, 'utf8'), 'last healthy release');
  } finally { await f.cleanup(); }
});

test('a release with no current opportunities still builds an honest useful archive and lesson library', async () => {
  const f = await fixture();
  try {
    await f.writeData('opportunities', [opportunity({ deadline: '2026-10-01T17:00:00-07:00' })]);
    await buildSite({ ...f, now });
    const current = await fs.readFile(path.join(f.outDir, 'opportunities/index.html'), 'utf8');
    const archived = await fs.readFile(path.join(f.outDir, 'opportunities/archive/index.html'), 'utf8');
    const lessons = await fs.readFile(path.join(f.outDir, 'lessons/index.html'), 'utf8');
    assert.match(current, /id="previous"/u);
    assert(current.indexOf('id="previous"') < current.indexOf('/opportunities/details/classroom-materials/'));
    assert.match(current, /Previous opportunity/u);
    assert(!current.includes('data-filter-root'));
    assert.match(current, /partners\//u);
    assert.match(archived, /Classroom materials support/u);
    assert.match(lessons, /Engineering paper bridges/u);
  } finally { await f.cleanup(); }
});
