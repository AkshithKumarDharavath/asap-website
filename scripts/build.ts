import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateLessons, validateOpportunities } from '../src/lib/content.ts';
import { normalizeBasePath, renderSite, validateSiteConfig } from '../src/lib/render.ts';

export interface BuildOptions { projectRoot?: string; outDir?: string; basePath?: string; now?: Date; }
const defaultProjectRoot = fileURLToPath(new URL('../', import.meta.url));

async function copyAssets(source: string, destination: string, relative = ''): Promise<void> {
  const stat = await fs.lstat(source);
  if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error('Public asset root must be a directory without symlinks.');
  await fs.mkdir(destination, { recursive: true });
  for (const entry of await fs.readdir(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const name = relative ? `${relative}/${entry.name}` : entry.name;
    const item = await fs.lstat(from);
    if (item.isSymbolicLink()) throw new Error(`Public asset symlinks are not permitted: ${name}`);
    if (entry.name.startsWith('.') || /\.(?:json|jsonl|csv|ts|astro|env)$/iu.test(entry.name)) throw new Error(`Unapproved public asset type: ${name}`);
    if (item.isDirectory()) await copyAssets(from, path.join(destination, entry.name), name);
    else if (item.isFile()) {
      // Pages are rendered from the validated public projection, not copied CMS exports.
      if (!/\.(?:css|js|txt|svg|png|jpe?g|webp|gif|ico|pdf|woff2?)$/iu.test(entry.name)) throw new Error(`Unsupported public asset: ${name}`);
      await fs.copyFile(from, path.join(destination, entry.name));
    } else throw new Error(`Only regular public assets are supported: ${name}`);
  }
}

async function buildSiteUnlocked(options: BuildOptions = {}) {
  const projectRoot = path.resolve(options.projectRoot ?? defaultProjectRoot);
  const output = path.resolve(options.outDir ?? path.join(projectRoot, 'dist'));
  const basePath = normalizeBasePath(options.basePath ?? process.env.SITE_BASE_PATH ?? '/');
  const now = options.now ?? new Date();
  if (!(now instanceof Date) || !Number.isFinite(now.getTime())) throw new Error('A valid build date is required.');
  const outputRelative = path.relative(projectRoot, output);
  const sourceRelative = path.relative(output, projectRoot);
  if (!sourceRelative || (!sourceRelative.startsWith(`..${path.sep}`) && sourceRelative !== '..' && !path.isAbsolute(sourceRelative))) {
    throw new Error('Build output must not be an ancestor of the project source.');
  }
  const withinProject = outputRelative !== '..' && !outputRelative.startsWith(`..${path.sep}`) && !path.isAbsolute(outputRelative);
  if (withinProject && outputRelative !== 'dist') {
    throw new Error('The only permitted output inside the project is dist.');
  }
  const readJSON = async (name: string) => JSON.parse(await fs.readFile(path.join(projectRoot, 'src/data', name), 'utf8'));
  const [rawOpportunities, rawLessons, rawSite] = await Promise.all([readJSON('opportunities.json'), readJSON('lessons.json'), readJSON('site.json')]);
  const opportunities = validateOpportunities(rawOpportunities);
  const lessons = validateLessons(rawLessons);
  const site = validateSiteConfig(rawSite);
  const pages = renderSite({ site, opportunities, lessons, now, basePath });
  const parent = path.dirname(output);
  await fs.mkdir(parent, { recursive: true });
  const actualRoot = await fs.realpath(projectRoot);
  const actualOutput = path.join(await fs.realpath(parent), path.basename(output));
  const actualRelative = path.relative(actualRoot, actualOutput);
  const rootFromOutput = path.relative(actualOutput, actualRoot);
  const actualInside = actualRelative !== '..' && !actualRelative.startsWith(`..${path.sep}`) && !path.isAbsolute(actualRelative);
  const actualAncestor = rootFromOutput === '' || (rootFromOutput !== '..' && !rootFromOutput.startsWith(`..${path.sep}`) && !path.isAbsolute(rootFromOutput));
  if (actualAncestor || (actualInside && actualRelative !== 'dist')) {
    throw new Error('Resolved build output must not overwrite project source.');
  }
  const staging = await fs.mkdtemp(path.join(parent, '.build-'));
  const previous = `${output}.previous-${randomUUID()}`;
  let previousMoved = false;
  try {
    await copyAssets(path.join(projectRoot, 'public'), staging);
    for (const [relative, html] of pages) {
      const destination = path.join(staging, relative);
      await fs.mkdir(path.dirname(destination), { recursive: true });
      await fs.writeFile(destination, html, 'utf8');
    }
    for (const required of ['styles.css', 'search.js', 'index.html', '404.html']) {
      if (!(await fs.stat(path.join(staging, required))).isFile()) throw new Error(`Missing required release asset: ${required}`);
    }
    const publicOpportunities = opportunities.filter(record => record.publicationStatus !== 'draft');
    const publicLessons = lessons.filter(record => record.publicationStatus === 'published');
    const contentReviewedAt = [site.reviewedAt, ...publicOpportunities.map(record => record.reviewedAt), ...publicLessons.map(record => record.reviewedAt)].sort()[0];
    const release = {
      formatVersion: 1, generatedAt: now.toISOString(), basePath, contentReviewedAt,
      publicOpportunityCount: publicOpportunities.length, publishedLessonCount: publicLessons.length,
      mode: 'independent-preview',
      externalDependencies: [...new Set([site.newsletterUrl, site.fellowship.sourceUrl,
        ...(site.lessonSubmissionUrl ? [site.lessonSubmissionUrl] : []),
        ...(site.teacherProfiles ?? []).flatMap(record => record.sourceUrls),
        ...(site.awards ?? []).map(record => record.sourceUrl),
        ...site.partners.map(record => record.url), ...publicOpportunities.map(record => record.sourceUrl), ...publicLessons.map(record => record.sourceUrl)])],
    };
    await fs.writeFile(path.join(staging, 'release.json'), JSON.stringify(release, null, 2) + '\n');
    try {
      const outputStat = await fs.lstat(output);
      if (outputStat.isSymbolicLink() || !outputStat.isDirectory()) throw new Error('Existing output must be a regular directory.');
      await fs.rename(output, previous);
      previousMoved = true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    try { await fs.rename(staging, output); }
    catch (error) {
      if (previousMoved) await fs.rename(previous, output);
      throw error;
    }
    if (previousMoved) await fs.rm(previous, { recursive: true, force: true });
    return { outputDir: output, pageCount: pages.size, release };
  } finally { await fs.rm(staging, { recursive: true, force: true }); }
}

export async function buildSite(options: BuildOptions = {}) {
  const projectRoot = path.resolve(options.projectRoot ?? defaultProjectRoot);
  const dataDir = path.join(projectRoot, 'src', 'data');
  const actualRoot = await fs.realpath(projectRoot);
  if (await fs.realpath(dataDir) !== path.join(actualRoot, 'src', 'data')) {
    throw new Error('The content directory must not resolve through a symlink.');
  }
  const lockPath = path.join(dataDir, '.content-import.lock');
  const lock = await fs.open(lockPath, 'wx').catch(() => { throw new Error('A content import or build is already running. Resolve its lock before retrying.'); });
  try { return await buildSiteUnlocked(options); }
  finally { await lock.close(); await fs.rm(lockPath, { force: true }); }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  buildSite().then(result => console.log(`Built ${result.pageCount} static pages in ${result.outputDir}\nBase path: ${result.release.basePath}; content review: ${result.release.contentReviewedAt}`)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Website build failed.');
    process.exitCode = 1;
  });
}
