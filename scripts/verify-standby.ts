import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { verifyStandbyContents } from './export-standby.ts';

const args = process.argv.slice(2);
if (args.length !== 2) {
  console.error('Usage: npm run verify:standby -- /path/to/extracted-snapshot /path/to/retained.manifest.json');
  process.exitCode = 1;
} else {
  try {
    const manifest = JSON.parse(await readFile(resolve(args[1]), 'utf8'));
    await verifyStandbyContents(resolve(args[0]), manifest);
    console.log('Snapshot contents match the retained manifest.');
    console.log('Verify the source and freshness of this release before serving it.');
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Snapshot verification failed.');
    process.exitCode = 1;
  }
}
