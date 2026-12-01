import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { createStandbyBundle, verifyStandbyContents } from '../scripts/export-standby.ts';

const runFile = promisify(execFile);

async function fixture() {
  const root = await fs.mkdtemp(path.join(process.cwd(), '.test-standby-'));
  const inputDir = path.join(root, 'build');
  const outputDir = path.join(root, 'exports with spaces');
  const files = {
    'index.html': '<!doctype html><title>ASAP example</title><link rel="stylesheet" href="/assets/site.css">',
    '404.html': '<!doctype html><title>Page not found</title>',
    'opportunities/index.html': '<!doctype html><title>Opportunity examples</title>',
    'lessons/index.html': '<!doctype html><title>Lesson examples</title>',
    'assets/site.css': 'body { color: #191919; }',
  };
  for (const [relative, content] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(inputDir, relative)), { recursive: true });
    await fs.writeFile(path.join(inputDir, relative), content);
  }
  await fs.writeFile(path.join(root, 'private-records.json'), '{"phone":"never export this"}');
  return { root, inputDir, outputDir, files, cleanup: () => fs.rm(root, { recursive: true, force: true }) };
}

test('exports only the completed build and produces a matching integrity manifest', async () => {
  const f = await fixture();
  try {
    const result = await createStandbyBundle({ ...f, now: new Date('2026-12-01T18:00:00Z') });
    const { stdout } = await runFile('tar', ['-tzf', result.archivePath]);
    const names = stdout.trim().split('\n');
    assert(names.includes('manifest.json'));
    assert(names.includes('RECOVERY.txt'));
    assert(names.includes('site/index.html'));
    assert(!names.some((name) => name.includes('private-records')));
    assert(!names.some((name) => name.startsWith('/') || name.split('/').includes('..')));

    const restored = path.join(f.root, 'restored');
    await fs.mkdir(restored);
    await runFile('tar', ['-xzf', result.archivePath, '-C', restored]);
    assert.equal(
      await fs.readFile(result.manifestPath, 'utf8'),
      await fs.readFile(path.join(restored, 'manifest.json'), 'utf8'),
    );
    const manifest = JSON.parse(await fs.readFile(result.manifestPath, 'utf8'));
    assert.equal(manifest.createdAt, '2026-12-01T18:00:00.000Z');
    assert.equal(manifest.files.length, Object.keys(f.files).length + 1);
    await verifyStandbyContents(restored, manifest);
    for (const [relative, original] of Object.entries(f.files)) {
      assert.equal(await fs.readFile(path.join(restored, 'site', relative), 'utf8'), original);
    }
    const recovery = await fs.readFile(path.join(restored, 'RECOVERY.txt'), 'utf8');
    assert.match(recovery, /no working CMS/u);
    assert.match(recovery, /not establish when the content was last reviewed/u);
    assert.match(recovery, /not independent recovery/u);
    assert.equal((await fs.readdir(f.outputDir)).length, 2);
  } finally { await f.cleanup(); }
});

test('refuses a partial build', async () => {
  const f = await fixture();
  try {
    await fs.rm(path.join(f.inputDir, '404.html'));
    await assert.rejects(createStandbyBundle(f), /Incomplete built site: missing 404.html/u);
  } finally { await f.cleanup(); }
});

test('refuses symlinked files and directories', async () => {
  const f = await fixture();
  try {
    await fs.symlink(path.join(f.root, 'private-records.json'), path.join(f.inputDir, 'linked.json'));
    await assert.rejects(createStandbyBundle(f), /Symlinks are not permitted/u);
    await fs.rm(path.join(f.inputDir, 'linked.json'));
    await fs.symlink(f.root, path.join(f.inputDir, 'linked-directory'));
    await assert.rejects(createStandbyBundle(f), /Symlinks are not permitted/u);
  } finally { await f.cleanup(); }
});

test('refuses to create exports inside the input site', async () => {
  const f = await fixture();
  try {
    await assert.rejects(
      createStandbyBundle({ inputDir: f.inputDir, outputDir: path.join(f.inputDir, 'exports') }),
      /must be outside the built site/u,
    );
  } finally { await f.cleanup(); }
});

test('refuses an export location that resolves through a symlink into the input site', async () => {
  const f = await fixture();
  try {
    const alias = path.join(f.root, 'output-alias');
    await fs.symlink(f.inputDir, alias);
    await assert.rejects(
      createStandbyBundle({ inputDir: f.inputDir, outputDir: alias }),
      /must be outside the built site/u,
    );
  } finally { await f.cleanup(); }
});

test('integrity verification detects changed bytes and unexpected files', async () => {
  const f = await fixture();
  try {
    const result = await createStandbyBundle(f);
    const restored = path.join(f.root, 'restored');
    await fs.mkdir(restored);
    await runFile('tar', ['-xzf', result.archivePath, '-C', restored]);
    await fs.writeFile(path.join(restored, 'site/assets/site.css'), 'changed bytes');
    await assert.rejects(verifyStandbyContents(restored, result.manifest), /integrity check failed/u);
    await fs.writeFile(path.join(restored, 'site/assets/site.css'), f.files['assets/site.css']);
    await fs.writeFile(path.join(restored, 'unexpected.txt'), 'extra');
    await assert.rejects(verifyStandbyContents(restored, result.manifest), /file list does not match/u);
  } finally { await f.cleanup(); }
});

test('verification rejects unsafe manifest paths', async () => {
  const f = await fixture();
  try {
    const result = await createStandbyBundle(f);
    await assert.rejects(
      verifyStandbyContents(f.root, {
        ...result.manifest,
        files: [...result.manifest.files, { path: '../private-records.json', bytes: 0, sha256: '0'.repeat(64) }],
      }),
      /Unsafe relative path/u,
    );
  } finally { await f.cleanup(); }
});
