import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateLessons, validateOpportunities } from '../src/lib/content.ts';

export interface ImportOptions { bundlePath: string; projectRoot?: string; }
export interface ImportResult { opportunities: number; lessons: number; backupDirectory: string; }

async function regularFile(filename: string): Promise<Buffer> {
  const stat = await fs.lstat(filename);
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Content files must be regular files, not links.');
  return fs.readFile(filename);
}

/** Validates an offline editorial bundle before touching repository content. */
export async function importContentBundle({ bundlePath, projectRoot }: ImportOptions): Promise<ImportResult> {
  const root = path.resolve(projectRoot ?? fileURLToPath(new URL('../', import.meta.url)));
  const bytes = await regularFile(path.resolve(bundlePath));
  if (bytes.length > 10 * 1024 * 1024) throw new Error('Content bundle exceeds the 10 MB import limit.');
  const bundle: unknown = JSON.parse(bytes.toString('utf8'));
  if (!bundle || typeof bundle !== 'object' || Array.isArray(bundle)) throw new Error('Content bundle must be an object.');
  const value = bundle as Record<string, unknown>;
  if (value.formatVersion !== 1 || Object.keys(value).some(key => !['formatVersion', 'opportunities', 'lessons'].includes(key))) {
    throw new Error('Use a formatVersion 1 bundle containing only opportunities and lessons.');
  }
  // Return values contain only the fields permitted by the public contract.
  const opportunities = validateOpportunities(value.opportunities);
  const lessons = validateLessons(value.lessons);
  const dataDir = path.join(root, 'src', 'data');
  const actualRoot = await fs.realpath(root);
  const actualDataDir = await fs.realpath(dataDir);
  if (actualDataDir !== path.join(actualRoot, 'src', 'data')) throw new Error('The data directory must not resolve through a symlink.');
  const files = ['opportunities.json', 'lessons.json'];
  const lockPath = path.join(dataDir, '.content-import.lock');
  const lock = await fs.open(lockPath, 'wx').catch(() => { throw new Error('Another import may be running. Resolve the content import lock before retrying.'); });
  const token = randomUUID();
  const stageDir = path.join(dataDir, `.content-import-${token}`);
  const backupsDir = path.join(root, 'content-backups');
  let backupDir = '';
  let originals: Buffer[] = [];
  let commitStarted = false;
  try {
    originals = await Promise.all(files.map(file => regularFile(path.join(dataDir, file))));
    try {
      const stat = await fs.lstat(backupsDir);
      if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Content backup location must be a regular directory.');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      await fs.mkdir(backupsDir);
    }
    backupDir = path.join(backupsDir, `${new Date().toISOString().replace(/[:.]/g, '-')}-${token}`);
    await fs.mkdir(backupDir);
    await fs.mkdir(stageDir);
    for (let i = 0; i < files.length; i++) {
      await fs.writeFile(path.join(backupDir, files[i]), originals[i], { flag: 'wx' });
    }
    const next = [opportunities, lessons].map(data => JSON.stringify(data, null, 2) + '\n');
    for (let i = 0; i < files.length; i++) {
      await fs.writeFile(path.join(stageDir, files[i]), next[i], { flag: 'wx' });
    }
    // The two-file replacement is rolled back on handled errors. A power loss
    // still requires comparing the retained originals before another build.
    commitStarted = true;
    for (const file of files) await fs.rename(path.join(stageDir, file), path.join(dataDir, file));
    return { opportunities: opportunities.length, lessons: lessons.length, backupDirectory: backupDir };
  } catch (error) {
    if (commitStarted) {
      try {
        for (let i = 0; i < files.length; i++) {
          const rollback = path.join(stageDir, `rollback-${files[i]}`);
          await fs.writeFile(rollback, originals[i], { flag: 'wx' });
          await fs.rename(rollback, path.join(dataDir, files[i]));
        }
      } catch (recoveryError) {
        throw new AggregateError([error, recoveryError], `Content import failed and automatic rollback was incomplete. Restore both originals from ${backupDir} before building.`);
      }
    }
    throw error;
  } finally {
    await fs.rm(stageDir, { recursive: true, force: true });
    await lock.close();
    await fs.rm(lockPath, { force: true });
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  if (process.argv.length !== 3) {
    console.error('Usage: npm run content:import -- /path/to/content-bundle.json');
    process.exitCode = 1;
  } else {
    importContentBundle({ bundlePath: process.argv[2] }).then(result => {
      console.log(`Imported ${result.opportunities} opportunities and ${result.lessons} lessons.`);
      console.log(`Previous content retained at ${result.backupDirectory}`);
      console.log('Review the changes, run the build, and deploy through the approved release process. This command does not publish the website.');
    }).catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : 'Content import failed.');
      process.exitCode = 1;
    });
  }
}
