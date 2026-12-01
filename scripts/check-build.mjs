import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(projectRoot, 'dist');
const requiredPages = [
  'index.html',
  'opportunities/index.html',
  'opportunities/archive/index.html',
  'lessons/index.html',
  'lessons/submit/index.html',
  'our-fellows/index.html',
  'fellowship/index.html',
  'about/index.html',
  'partners/index.html',
  'contact/index.html',
  '404.html',
];

async function exists(path) {
  try { return (await stat(path)).isFile(); } catch { return false; }
}

async function walk(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error('Build output must not contain symbolic links.');
    if (entry.isDirectory()) found.push(...await walk(path));
    else if (entry.isFile()) found.push(path);
  }
  return found;
}

try {
  const release = JSON.parse(await readFile(join(output, 'release.json'), 'utf8'));
  const site = JSON.parse(await readFile(join(projectRoot, 'src/data/site.json'), 'utf8'));
  let submissionFrame;
  if (site.lessonSubmissionUrl) {
    const form = new URL(site.lessonSubmissionUrl);
    if (form.protocol === 'https:' && form.hostname === 'docs.google.com' &&
        /^\/forms\/d\/e\/[A-Za-z0-9_-]+\/viewform$/.test(form.pathname) && !form.username && !form.password) {
      form.search = '?embedded=true'; form.hash = ''; submissionFrame = form.href;
    }
  }
  const basePath = release.basePath || '/';
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(basePath)) throw new Error('Invalid release base path.');
  for (const page of requiredPages) {
    if (!await exists(join(output, page))) {
      throw new Error(`Missing built page: ${page}. Complete a successful site build first.`);
    }
  }
  const files = await walk(output);
  let checkedLinks = 0;
  for (const path of files.filter(file => extname(file) === '.html')) {
    const html = await readFile(path, 'utf8');
    const name = relative(output, path);
    for (const marker of ['<title', '<main', '<h1']) {
      if (!html.includes(marker)) throw new Error(`${name}: missing ${marker} structure.`);
    }
    if (!/<meta[^>]+name=["']?robots["']?[^>]+content=["'][^"']*noindex/i.test(html)) {
      throw new Error(`${name}: the development preview must remain noindex.`);
    }
    const pageRoute = basePath + name.replace(/index\.html$/, '');
    const base = new URL(pageRoute, 'https://standby.invalid');
    const attributes = html.matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi);
    for (const match of attributes) {
      const raw = match[2] ?? match[3] ?? match[4];
      if (!raw || raw.startsWith('#') || /^(?:mailto|tel|data):/i.test(raw)) continue;
      const target = new URL(raw.replace(/&amp;/g, '&'), base);
      if (target.origin !== base.origin) {
        if (match[1].toLowerCase() === 'src') {
          const tagStart = html.lastIndexOf('<', match.index);
          const openingTag = html.slice(tagStart, match.index);
          if (name === 'lessons/submit/index.html' && /^<iframe\b/i.test(openingTag) &&
              submissionFrame && target.href === submissionFrame) continue;
          throw new Error(`${name}: runtime asset depends on external host ${target.hostname}.`);
        }
        continue;
      }
      if (!target.pathname.startsWith(basePath)) {
        throw new Error(`${name}: internal target ignores hosting base path: ${target.pathname}.`);
      }
      const relativePath = decodeURIComponent(target.pathname.slice(basePath.length));
      const candidate = resolve(output, relativePath);
      const location = relative(output, candidate);
      if (location === '..' || location.startsWith('../') || location.startsWith('..\\')) {
        throw new Error(`${name}: resource escapes the output directory.`);
      }
      if (!await exists(candidate) && !await exists(join(candidate, 'index.html'))) {
        throw new Error(`${name}: missing internal target ${target.pathname}.`);
      }
      checkedLinks++;
    }
  }
  console.log(`Build inspection passed: ${files.length} files; ${checkedLinks} local links/assets checked.`);
  console.log('Browser layout, accessibility, hosting headers, and external services need separate checks.');
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
