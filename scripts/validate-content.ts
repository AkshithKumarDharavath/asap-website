import { readFile } from 'node:fs/promises';
import {
  validateOpportunities,
  validateLessons,
  getCurrentOpportunities,
  getArchivedOpportunities,
  getPublicLessons,
} from '../src/lib/content.ts';

const load = async (name: string): Promise<unknown> => JSON.parse(
  await readFile(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'),
);

try {
  const opportunities = validateOpportunities(await load('opportunities'));
  const lessons = validateLessons(await load('lessons'));
  const now = new Date();
  console.log(`Validated ${opportunities.length} opportunities and ${lessons.length} lessons.`);
  console.log(`${getCurrentOpportunities(opportunities, now).length} current, ` +
    `${getArchivedOpportunities(opportunities, now).length} archived, ` +
    `${getPublicLessons(lessons).length} published lessons as of ${now.toISOString()}.`);
  if ([...opportunities, ...lessons].some((record) => record.sample)) {
    console.log('Sample content is present. Keep the development label visible; do not present it as live programming.');
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
