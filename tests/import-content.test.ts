import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { importContentBundle } from '../scripts/import-content.ts';

const opportunity = {
  slug: 'classroom-materials', title: 'Classroom materials', summary: 'Public description.', category: 'Grant',
  audience: 'K–12 educators', deadline: '2027-02-01T17:00:00-07:00', timezone: 'America/Phoenix',
  sourceUrl: 'https://example.org/grant', publicationStatus: 'draft', sample: true, reviewedAt: '2026-12-01',
};
const lesson = {
  slug: 'science-investigation', title: 'Science investigation', summary: 'Public lesson description.', subject: 'Science',
  gradeBand: '6–8', durationMinutes: 45, sourceUrl: 'https://example.org/lesson', sample: true,
  publicationStatus: 'published', reviewedAt: '2026-12-01',
};

async function fixture() {
  const root = await fs.mkdtemp(path.join(process.cwd(), '.test-import-'));
  const dataDir = path.join(root, 'src', 'data');
  await fs.mkdir(dataDir, { recursive: true });
  const oldOpportunities = '[\n  {"old":"opportunities"}\n]\n';
  const oldLessons = '[{"old":"lessons"}]\n';
  await fs.writeFile(path.join(dataDir, 'opportunities.json'), oldOpportunities);
  await fs.writeFile(path.join(dataDir, 'lessons.json'), oldLessons);
  const bundlePath = path.join(root, 'content-bundle.json');
  return {
    root, dataDir, bundlePath, oldOpportunities, oldLessons,
    bundle: { formatVersion: 1, opportunities: [opportunity], lessons: [lesson] },
    cleanup: () => fs.rm(root, { recursive: true, force: true }),
  };
}

test('a valid editorial bundle replaces both public datasets and preserves exact originals', async () => {
  const f = await fixture();
  try {
    await fs.writeFile(f.bundlePath, JSON.stringify(f.bundle));
    const result = await importContentBundle({ bundlePath: f.bundlePath, projectRoot: f.root });
    assert.equal(result.opportunities, 1);
    assert.equal(result.lessons, 1);
    assert.equal(await fs.readFile(path.join(result.backupDirectory, 'opportunities.json'), 'utf8'), f.oldOpportunities);
    assert.equal(await fs.readFile(path.join(result.backupDirectory, 'lessons.json'), 'utf8'), f.oldLessons);
    assert.equal(JSON.parse(await fs.readFile(path.join(f.dataDir, 'opportunities.json'), 'utf8'))[0].slug, opportunity.slug);
    assert.equal(JSON.parse(await fs.readFile(path.join(f.dataDir, 'lessons.json'), 'utf8'))[0].slug, lesson.slug);
    assert.deepEqual((await fs.readdir(f.dataDir)).sort(), ['lessons.json', 'opportunities.json']);
  } finally { await f.cleanup(); }
});

test('an invalid second dataset cannot partially update a valid first dataset', async () => {
  const f = await fixture();
  try {
    const invalid = { ...f.bundle, lessons: [{ ...lesson, sourceUrl: 'javascript:alert(1)' }] };
    await fs.writeFile(f.bundlePath, JSON.stringify(invalid));
    await assert.rejects(importContentBundle({ bundlePath: f.bundlePath, projectRoot: f.root }), /HTTPS/u);
    assert.equal(await fs.readFile(path.join(f.dataDir, 'opportunities.json'), 'utf8'), f.oldOpportunities);
    assert.equal(await fs.readFile(path.join(f.dataDir, 'lessons.json'), 'utf8'), f.oldLessons);
    assert.deepEqual((await fs.readdir(f.dataDir)).sort(), ['lessons.json', 'opportunities.json']);
    await assert.rejects(fs.access(path.join(f.root, 'content-backups')));
  } finally { await f.cleanup(); }
});

test('unknown private record fields are excluded rather than written to the public datasets', async () => {
  const f = await fixture();
  try {
    const bundle = { ...f.bundle, opportunities: [{ ...opportunity, personalPhone: 'private', consent: 'private' }], lessons: [{ ...lesson, internalNotes: 'private' }] };
    await fs.writeFile(f.bundlePath, JSON.stringify(bundle));
    await importContentBundle({ bundlePath: f.bundlePath, projectRoot: f.root });
    for (const file of ['opportunities.json', 'lessons.json']) {
      assert.doesNotMatch(await fs.readFile(path.join(f.dataDir, file), 'utf8'), /private|personalPhone|consent|internalNotes/u);
    }
  } finally { await f.cleanup(); }
});

test('unknown bundle-level fields and malformed JSON do not change content', async () => {
  const f = await fixture();
  try {
    for (const bytes of [JSON.stringify({ ...f.bundle, internalData: [] }), '{bad json']) {
      await fs.writeFile(f.bundlePath, bytes);
      await assert.rejects(importContentBundle({ bundlePath: f.bundlePath, projectRoot: f.root }));
      assert.equal(await fs.readFile(path.join(f.dataDir, 'opportunities.json'), 'utf8'), f.oldOpportunities);
      assert.equal(await fs.readFile(path.join(f.dataDir, 'lessons.json'), 'utf8'), f.oldLessons);
    }
  } finally { await f.cleanup(); }
});

test('a pre-existing import lock prevents competing edits', async () => {
  const f = await fixture();
  try {
    await fs.writeFile(f.bundlePath, JSON.stringify(f.bundle));
    await fs.writeFile(path.join(f.dataDir, '.content-import.lock'), 'another import');
    await assert.rejects(importContentBundle({ bundlePath: f.bundlePath, projectRoot: f.root }), /Another import/u);
    assert.equal(await fs.readFile(path.join(f.dataDir, 'opportunities.json'), 'utf8'), f.oldOpportunities);
  } finally { await f.cleanup(); }
});

test('offline editor load/download validation preserves public attribution and source provenance', async () => {
  const html = await fs.readFile(new URL('../tools/content-studio/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert(script);
  const listenerStart = script.indexOf("$('#bundle-file').addEventListener");
  assert(listenerStart > 0);
  // Exercise the actual browser validation boundary without pretending this is
  // a layout, interaction, or assistive-technology browser test.
  const normalize = vm.runInNewContext(script.slice(0, listenerStart) + ';validateBundle;', {
    URL, Intl, Date, Set, Error, document: {},
  });
  const publicLesson = {
    ...lesson,
    title: 'A'.repeat(131),
    durationMinutes: null,
    author: 'Approved teacher name',
    sourcePageUrl: 'https://example.org/asap/lesson',
    durationText: 'Two class sessions',
    reviewNote: 'The source describes a multi-session activity.',
    gradeLevels: ['Middle school', 'High school'],
    subjects: ['Science', 'Engineering, design and technology'],
    catalogSnapshotDate: '2026-11-24',
  };
  const bundle = { formatVersion: 1, opportunities: [opportunity], lessons: [{ ...publicLesson, internalNotes: 'private' }] };
  const loaded = JSON.parse(JSON.stringify(normalize(bundle)));
  const downloaded = JSON.parse(JSON.stringify(normalize(loaded)));
  assert.deepEqual(downloaded.lessons, [publicLesson]);
  assert.doesNotMatch(JSON.stringify(downloaded), /internalNotes|private/u);
  assert.throws(() => normalize({ ...bundle, lessons: [{ ...publicLesson, sourcePageUrl: 'javascript:alert(1)' }] }), /HTTPS/u);
  assert.throws(() => normalize({ ...bundle, lessons: [{ ...publicLesson, gradeLevels: 'Middle school' }] }), /separate labels/u);
  assert.throws(() => normalize({ ...bundle, lessons: [{ ...publicLesson, catalogSnapshotDate: '2026-02-30' }] }), /real calendar date/u);
  assert.throws(() => normalize({ ...bundle, opportunities: [{ ...opportunity, title: 'A'.repeat(131) }] }), /title/u);
});

test('maintainer import preserves optional lesson provenance', async () => {
  const f = await fixture();
  try {
    const publicLesson = { ...lesson, title: 'A'.repeat(131), durationMinutes: null, author: 'Approved teacher name', sourcePageUrl: 'https://example.org/asap/lesson', durationText: 'Two sessions', reviewNote: 'Public review note.', gradeLevels: ['6', '7'], subjects: ['Science', 'Engineering'], catalogSnapshotDate: '2026-11-24' };
    await fs.writeFile(f.bundlePath, JSON.stringify({ ...f.bundle, lessons: [publicLesson] }));
    await importContentBundle({ bundlePath: f.bundlePath, projectRoot: f.root });
    assert.deepEqual(JSON.parse(await fs.readFile(path.join(f.dataDir, 'lessons.json'), 'utf8')), [publicLesson]);
  } finally { await f.cleanup(); }
});

test('offline edit preserves structured catalog labels, long titles, and an existing snapshot date', async () => {
  const html = await fs.readFile(new URL('../tools/content-studio/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert(script);
  const record = { ...lesson, title: 'A'.repeat(131), gradeLevels: ['6', '7'], subjects: ['Science', 'Engineering, design and technology'], catalogSnapshotDate: '2026-11-24', sourceDate: '2024-06-30T19:25:38.000Z', sourceDateKind: 'cms-created', tags: ['Forces', 'Design'], navalFocusAreas: ['Power & Energy'], subjectTaxonomyText: 'Science, Engineering, design and technology', tagsTaxonomyText: 'Forces, Design' };
  const controls = new Map<string, { value: string; checked?: boolean }>();
  const context = vm.createContext({ URL, Intl, Date, Set, Error, document: { querySelector: (selector: string) => controls.get(selector) } });
  vm.runInContext(script.slice(0, script.indexOf("$('#bundle-file').addEventListener")), context);
  vm.runInContext(`kind='lessons';editing=0;bundle=${JSON.stringify({ formatVersion: 1, opportunities: [], lessons: [record] })};`, context);
  const fields = vm.runInContext('descriptors()', context);
  for (const field of fields) {
    const value = (record as Record<string, unknown>)[field.key];
    controls.set('#field-' + field.key, { value: field.list ? ((value as string[] | undefined) ?? []).join('\n') : String(value ?? '') });
  }
  controls.set('#field-sample', { value: '', checked: record.sample });
  const saved = JSON.parse(vm.runInContext('JSON.stringify(formRecord())', context));
  assert.deepEqual(saved, record);
  assert.equal(vm.runInContext("descriptors().find(field=>field.key==='catalogSnapshotDate').readOnly", context), true);
  assert.equal(vm.runInContext("recordMatches(bundle.lessons[0], 'science-investigation')", context), true);
  assert.equal(vm.runInContext("recordMatches({title:'A lesson',author:'A Teacher',slug:'source-slug'}, 'teacher')", context), true);
  assert.equal(vm.runInContext("recordMatches({title:'A lesson',author:'A Teacher',slug:'source-slug'}, 'absent')", context), false);
});

test('bundles above the former 2 MB limit import while payloads over 10 MB are rejected', async () => {
  const f = await fixture();
  try {
    await fs.writeFile(f.bundlePath, JSON.stringify(f.bundle) + ' '.repeat(2 * 1024 * 1024));
    const imported = await importContentBundle({ bundlePath: f.bundlePath, projectRoot: f.root });
    assert.equal(imported.lessons, 1);
    const before = await fs.readFile(path.join(f.dataDir, 'lessons.json'), 'utf8');
    await fs.writeFile(f.bundlePath, JSON.stringify(f.bundle) + ' '.repeat(10 * 1024 * 1024));
    await assert.rejects(importContentBundle({ bundlePath: f.bundlePath, projectRoot: f.root }), /10 MB/u);
    assert.equal(await fs.readFile(path.join(f.dataDir, 'lessons.json'), 'utf8'), before);
  } finally { await f.cleanup(); }
});

test('opportunity editing preserves source date precision, a null cutoff, and repeated description paragraphs', async () => {
  const html = await fs.readFile(new URL('../tools/content-studio/index.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  assert(script);
  const record = {
    ...opportunity,
    category: 'Fellowship',
    deadline: null,
    dateKind: 'program',
    datePrecision: 'season',
    displayDate: 'Fall 2027; application dates not announced',
    startDate: '2027-08-01',
    endDate: '2028-05-31',
    description: ['A public program description.', 'A repeated source paragraph.', 'A repeated source paragraph.', 'A paragraph containing\n\nits own line spacing.'],
    location: 'Statewide',
    sourcePageUrl: 'https://example.org/asap/fellowship',
    applicationStatus: 'not-announced',
  };
  const controls = new Map<string, { value: string; checked?: boolean }>();
  const context = vm.createContext({ URL, Intl, Date, Set, Error, document: { querySelector: (selector: string) => controls.get(selector) } });
  vm.runInContext(script.slice(0, script.indexOf("$('#bundle-file').addEventListener")), context);
  const bundle = { formatVersion: 1, opportunities: [{ ...record, internalNotes: 'private' }], lessons: [lesson] };
  vm.runInContext(`kind='opportunities';editing=0;bundle=validateBundle(${JSON.stringify(bundle)});`, context);
  const roundtrip = JSON.parse(vm.runInContext('JSON.stringify(validateBundle(bundle))', context));
  assert.deepEqual(roundtrip.opportunities, [record]);
  for (const field of vm.runInContext('descriptors()', context)) {
    const value = (record as Record<string, unknown>)[field.key];
    controls.set('#field-' + field.key, { value: field.paragraphs ? ((value as string[] | undefined) ?? []).join('\n\n') : String(value ?? '') });
  }
  controls.set('#field-sample', { value: '', checked: record.sample });
  const saved = JSON.parse(vm.runInContext('JSON.stringify(formRecord())', context));
  assert.deepEqual(saved, record);
  assert.equal(saved.deadline, null);
  assert.equal(saved.description[1], saved.description[2]);
  assert.equal(saved.description.length, 4);

  const normalize = vm.runInContext('validateBundle', context);
  assert.throws(() => normalize({ ...bundle, opportunities: [{ ...record, displayDate: undefined }] }), /source’s date wording/u);
  assert.throws(() => normalize({ ...bundle, opportunities: [{ ...record, datePrecision: 'minute' }] }), /Without an exact timestamp/u);
  assert.throws(() => normalize({ ...bundle, opportunities: [{ ...record, endDate: '2027-07-31' }] }), /end date/u);
  assert.throws(() => normalize({ ...bundle, opportunities: [{ ...record, timezone: 'Invalid/Zone' }] }), /recognized named timezone/u);
});

test('maintainer import retains nullable opportunity dates and all approved public program metadata', async () => {
  const f = await fixture();
  try {
    const record = {
      ...opportunity,
      deadline: null,
      dateKind: 'ongoing',
      datePrecision: 'unspecified',
      displayDate: 'Ongoing; no application cutoff announced',
      description: ['Public paragraph.', 'Public paragraph.'],
      location: 'Online',
      sourcePageUrl: 'https://example.org/asap/ongoing',
      applicationStatus: 'not-announced',
    };
    await fs.writeFile(f.bundlePath, JSON.stringify({ ...f.bundle, opportunities: [{ ...record, privateContact: 'excluded' }] }));
    await importContentBundle({ bundlePath: f.bundlePath, projectRoot: f.root });
    assert.deepEqual(JSON.parse(await fs.readFile(path.join(f.dataDir, 'opportunities.json'), 'utf8')), [record]);
  } finally { await f.cleanup(); }
});
