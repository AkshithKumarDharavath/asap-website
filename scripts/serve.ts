import { createServer, type Server } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const mime: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf',
};
const csp = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; frame-src 'none'";

export function createPreviewServer({ rootDir, basePath = '/' }: { rootDir: string; basePath?: string }): Server {
  const root = resolve(rootDir);
  const base = basePath === '' ? '/' : '/' + basePath.split('/').filter(Boolean).join('/') + '/';
  const prefix = base === '//' ? '/' : base;
  return createServer(async (request, response) => {
    response.setHeader('Content-Security-Policy', csp);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Cache-Control', 'no-store');
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain' });
      response.end('Method not allowed'); return;
    }
    try {
      const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
      if (pathname === `${prefix}lessons/submit/` || pathname === `${prefix}lessons/submit/index.html`) {
        response.setHeader('Content-Security-Policy', csp.replace("frame-src 'none'", 'frame-src https://docs.google.com'));
      }
      if (pathname.includes('\\') || pathname.includes('\0') || pathname.split('/').includes('..')) {
        response.writeHead(400); response.end('Invalid path'); return;
      }
      const withinBase = prefix === '/' || pathname.startsWith(prefix);
      if (!withinBase) { response.writeHead(404); response.end('Page not found'); return; }
      let local = withinBase && prefix !== '/' ? pathname.slice(prefix.length) : pathname.slice(1);
      let path = resolve(root, local || '.');
      const location = relative(root, path);
      if (location === '..' || location.startsWith('../') || location.startsWith('..\\')) {
        response.writeHead(400); response.end('Invalid path'); return;
      }
      let statusCode = 200;
      try {
        if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
        const [actualRoot, actualFile] = await Promise.all([realpath(root), realpath(path)]);
        const target = relative(actualRoot, actualFile);
        if (target === '..' || target.startsWith('../') || target.startsWith('..\\')) throw new Error('Outside build');
      } catch { path = join(root, '404.html'); statusCode = 404; }
      const body = await readFile(path);
      response.writeHead(statusCode, { 'Content-Type': mime[extname(path)] ?? 'application/octet-stream' });
      response.end(request.method === 'HEAD' ? undefined : body);
    } catch {
      response.writeHead(400, { 'Content-Type': 'text/plain' }); response.end('Unable to serve request');
    }
  });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
  let basePath = '/';
  try { basePath = JSON.parse(await readFile(join(root, 'release.json'), 'utf8')).basePath ?? '/'; }
  catch { console.error('Build the site before previewing: npm run build'); process.exitCode = 1; }
  if (!process.exitCode) {
    const port = Number(process.env.PORT ?? 4173);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be 1–65535.');
    const server = createPreviewServer({ rootDir: root, basePath });
    server.on('error', error => { console.error(error.message); process.exitCode = 1; });
    server.listen(port, '127.0.0.1', () => console.log(`Local preview: http://127.0.0.1:${port}${basePath}`));
  }
}
