import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { once } from 'node:events';
import { join } from 'node:path';
import test from 'node:test';
import { createPreviewServer } from '../scripts/serve.ts';

test('local preview serves prefixed static routes with headers and refuses outside files', async () => {
  const root = await mkdtemp(join(process.cwd(), '.test-server-'));
  const site = join(root, 'site');
  await mkdir(join(site, 'lessons'), { recursive: true });
  await writeFile(join(site, 'index.html'), '<h1>ASAP</h1>');
  await writeFile(join(site, 'lessons/index.html'), '<h1>Lesson library</h1>');
  await writeFile(join(site, '404.html'), '<h1>Not found</h1>');
  await writeFile(join(root, 'private.txt'), 'PRIVATE RECORD');
  await symlink(join(root, 'private.txt'), join(site, 'linked.txt'));
  const server = createPreviewServer({ rootDir: site, basePath: '/asap-website/' });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Missing server address');
  const origin = `http://127.0.0.1:${address.port}`;
  try {
    const home = await fetch(origin + '/asap-website/');
    assert.equal(home.status, 200);
    assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
    assert.match(home.headers.get('content-security-policy') ?? '', /object-src 'none'/);
    assert.match(await home.text(), /ASAP/);
    assert.match(await (await fetch(origin + '/asap-website/lessons/')).text(), /Lesson library/);
    assert.equal((await fetch(origin + '/lessons/')).status, 404);
    const missing = await fetch(origin + '/asap-website/missing');
    assert.equal(missing.status, 404);
    assert.match(await missing.text(), /Not found/);
    const outside = await fetch(origin + '/asap-website/linked.txt');
    assert.equal(outside.status, 404);
    assert.doesNotMatch(await outside.text(), /PRIVATE/);
    assert.equal((await fetch(origin + '/asap-website/', { method: 'POST' })).status, 405);
    assert.equal(await (await fetch(origin + '/asap-website/', { method: 'HEAD' })).text(), '');
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    await rm(root, { recursive: true, force: true });
  }
});
