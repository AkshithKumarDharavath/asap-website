import { createHash, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const runFile = promisify(execFile);
const requiredPages = [
  'index.html',
  '404.html',
  'opportunities/index.html',
  'lessons/index.html',
];

export interface ManifestEntry {
  path: string;
  bytes: number;
  sha256: string;
}

export interface StandbyManifest {
  formatVersion: 1;
  createdAt: string;
  hashAlgorithm: 'sha256';
  files: ManifestEntry[];
}

export interface StandbyBundleOptions {
  inputDir: string;
  outputDir: string;
  now?: Date;
}

export interface StandbyBundleResult {
  archivePath: string;
  manifestPath: string;
  manifest: StandbyManifest;
}

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function validateRelativePath(value: unknown): asserts value is string {
  if (
    typeof value !== 'string' ||
    !value ||
    value.includes('\\') ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    path.posix.isAbsolute(value) ||
    value.split('/').some((part) => !part || part === '.' || part === '..')
  ) {
    throw new Error('Unsafe relative path in standby payload.');
  }
}

function isWithin(parent: string, candidate: string): boolean {
  const relative = path.relative(parent, candidate);
  return relative === '' ||
    (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

/** Lists regular files and refuses symlinks anywhere in the input tree. */
async function listFiles(root: string, relative = ''): Promise<string[]> {
  const directoryPath = path.join(root, relative);
  const directoryStat = await fs.lstat(directoryPath);
  if (directoryStat.isSymbolicLink()) {
    throw new Error(`Symlinks are not permitted in a standby build: ${relative || '.'}`);
  }
  if (!directoryStat.isDirectory()) {
    throw new Error(`Standby input must be a directory: ${relative || '.'}`);
  }

  const entries = await fs.readdir(directoryPath, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const name = relative ? `${relative}/${entry.name}` : entry.name;
    validateRelativePath(name);
    const stat = await fs.lstat(path.join(root, name));
    if (stat.isSymbolicLink()) {
      throw new Error(`Symlinks are not permitted in a standby build: ${name}`);
    }
    if (stat.isDirectory()) {
      files.push(...await listFiles(root, name));
    } else if (stat.isFile()) {
      files.push(name);
    } else {
      throw new Error(`Only regular files are permitted in a standby build: ${name}`);
    }
  }
  return files;
}

function recoveryText(createdAt: string): string {
  return `ASAP STANDBY SNAPSHOT\n\n` +
    `Exported: ${createdAt}\n\n` +
    `This is a static copy of one completed website build. The export timestamp\n` +
    `does not establish when the content was last reviewed. Read the on-page\n` +
    `content dates and confirm time-sensitive opportunities with their sources.\n\n` +
    `1. Extract this archive into a new, empty directory.\n` +
    `2. Compare the included manifest.json with the separately retained manifest.\n` +
    `   Its SHA-256 hashes cover every payload file except manifest.json itself.\n` +
    `   Hashes detect changes; they do not prove who created a snapshot.\n` +
    `3. Serve the contents of site/ from an ASU-approved static host over HTTPS.\n` +
    `   Preserve directory routes, assets, and the host's custom 404 behavior.\n` +
    `4. Check the homepage, opportunities, lessons, assets, and expected page\n` +
    `   content. Confirm the visible snapshot/preview status is appropriate.\n` +
    `5. A responsible ASU/ASAP owner must coordinate any domain or DNS change.\n\n` +
    `The archive contains no working CMS, sign-in service, form submission\n` +
    `backend, or automatic failover. External links and forms can still fail.\n` +
    `A second copy on the same failed provider is not independent recovery.\n` +
    `Keep this archive and its separate manifest in approved storage accessible\n` +
    `to a primary and backup owner, and rehearse restoration before relying on it.\n`;
}

/**
 * Creates a portable archive from an already completed public build.
 * The caller is responsible for reviewing what is present in that build.
 * No repository, CMS data, credentials, or parent-directory files are copied.
 */
export async function createStandbyBundle({
  inputDir,
  outputDir,
  now = new Date(),
}: StandbyBundleOptions): Promise<StandbyBundleResult> {
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) {
    throw new Error('A valid snapshot date is required.');
  }
  const sourceRoot = path.resolve(inputDir);
  const destinationRoot = path.resolve(outputDir);
  if (isWithin(sourceRoot, destinationRoot)) {
    throw new Error('The export directory must be outside the built site.');
  }

  const sourceFiles = await listFiles(sourceRoot);
  for (const required of requiredPages) {
    if (!sourceFiles.includes(required)) {
      throw new Error(`Incomplete built site: missing ${required}`);
    }
  }

  await fs.mkdir(destinationRoot, { recursive: true });
  if (isWithin(await fs.realpath(sourceRoot), await fs.realpath(destinationRoot))) {
    throw new Error('The export directory must be outside the built site.');
  }
  const stagingRoot = await fs.mkdtemp(path.join(destinationRoot, '.standby-staging-'));
  const createdAt = now.toISOString();
  const stem = `asap-standby-${createdAt.replace(/[:.]/gu, '-')}-${randomUUID()}`;
  const archivePath = path.join(destinationRoot, `${stem}.tar.gz`);
  const manifestPath = path.join(destinationRoot, `${stem}.manifest.json`);
  let externalManifestWritten = false;

  try {
    const files: ManifestEntry[] = [];
    for (const relative of sourceFiles) {
      // Hash the exact bytes copied, rather than relying on a timestamp or size.
      const bytes = await fs.readFile(path.join(sourceRoot, relative));
      const archiveRelative = `site/${relative}`;
      const destination = path.join(stagingRoot, archiveRelative);
      await fs.mkdir(path.dirname(destination), { recursive: true });
      await fs.writeFile(destination, bytes, { flag: 'wx', mode: 0o644 });
      files.push({ path: archiveRelative, bytes: bytes.length, sha256: sha256(bytes) });
    }

    const recovery = Buffer.from(recoveryText(createdAt), 'utf8');
    await fs.writeFile(path.join(stagingRoot, 'RECOVERY.txt'), recovery, { flag: 'wx' });
    files.push({ path: 'RECOVERY.txt', bytes: recovery.length, sha256: sha256(recovery) });
    files.sort((a, b) => a.path.localeCompare(b.path, 'en'));
    const manifest: StandbyManifest = {
      formatVersion: 1,
      createdAt,
      hashAlgorithm: 'sha256',
      files,
    };
    const manifestBytes = JSON.stringify(manifest, null, 2) + '\n';
    await fs.writeFile(path.join(stagingRoot, 'manifest.json'), manifestBytes, { flag: 'wx' });

    const stagedArchive = path.join(stagingRoot, 'standby.tar.gz');
    await runFile('tar', [
      '-czf', stagedArchive,
      '-C', stagingRoot,
      '--', 'manifest.json', 'RECOVERY.txt', 'site',
    ]);
    await fs.writeFile(manifestPath, manifestBytes, { flag: 'wx', mode: 0o644 });
    externalManifestWritten = true;
    await fs.rename(stagedArchive, archivePath);
    return { archivePath, manifestPath, manifest };
  } catch (error) {
    if (externalManifestWritten) await fs.rm(manifestPath, { force: true });
    throw error;
  } finally {
    await fs.rm(stagingRoot, { recursive: true, force: true });
  }
}

/** Checks an extracted snapshot against a separately retained manifest. */
export async function verifyStandbyContents(rootDir: string, value: unknown): Promise<void> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Invalid standby manifest.');
  }
  const candidate = value as Partial<StandbyManifest>;
  if (
    candidate.formatVersion !== 1 ||
    candidate.hashAlgorithm !== 'sha256' ||
    typeof candidate.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(candidate.createdAt)) ||
    !Array.isArray(candidate.files)
  ) {
    throw new Error('Invalid standby manifest.');
  }

  const expected = new Set<string>();
  for (const entry of candidate.files) {
    if (typeof entry !== 'object' || entry === null) throw new Error('Invalid manifest entry.');
    validateRelativePath(entry.path);
    if (
      (entry.path !== 'RECOVERY.txt' && !entry.path.startsWith('site/')) ||
      !Number.isSafeInteger(entry.bytes) || entry.bytes < 0 ||
      typeof entry.sha256 !== 'string' || !/^[a-f0-9]{64}$/u.test(entry.sha256) ||
      expected.has(entry.path)
    ) {
      throw new Error('Invalid manifest entry.');
    }
    expected.add(entry.path);
  }
  for (const required of [...requiredPages.map((file) => `site/${file}`), 'RECOVERY.txt']) {
    if (!expected.has(required)) throw new Error(`Manifest is missing ${required}`);
  }

  const root = path.resolve(rootDir);
  const actual = (await listFiles(root)).filter((file) => file !== 'manifest.json');
  if (actual.length !== expected.size || actual.some((file) => !expected.has(file))) {
    throw new Error('Snapshot file list does not match the manifest.');
  }
  for (const entry of candidate.files) {
    const bytes = await fs.readFile(path.join(root, entry.path));
    if (bytes.length !== entry.bytes || sha256(bytes) !== entry.sha256) {
      throw new Error(`Snapshot integrity check failed: ${entry.path}`);
    }
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const projectRoot = fileURLToPath(new URL('../', import.meta.url));
  createStandbyBundle({
    inputDir: path.join(projectRoot, 'dist'),
    outputDir: path.join(projectRoot, 'releases'),
  }).then(({ archivePath, manifestPath }) => {
    console.log(`Standby archive: ${archivePath}`);
    console.log(`Integrity manifest: ${manifestPath}`);
    console.log('Keep both in approved independent storage; this does not deploy or enable failover.');
  }).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Standby export failed.');
    process.exitCode = 1;
  });
}
