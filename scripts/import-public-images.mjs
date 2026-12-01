import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

// One-time or manifest-driven import of original public ASAP photographs.
// This runs only in the repository's workflow; it never changes source-site access.
const repository = process.env.GITHUB_REPOSITORY;
const token = process.env.ASSET_IMPORT_TOKEN;
assert(repository === 'AkshithKumarDharavath/asap-website' && token, 'Run through the repository image-import workflow.');
assert(process.env.GITHUB_REF_NAME === 'main', 'Import public assets on main only.');
const { assets } = JSON.parse(await readFile(new URL('../config/public-images.json', import.meta.url), 'utf8'));
assert(Array.isArray(assets) && assets.length > 0 && assets.length <= 80);
const paths = new Set();
for (const asset of assets) {
  assert(/^public\/images\/[a-z0-9-]+\.(?:png|jpg)$/u.test(asset.path), 'Use an approved local image path.');
  assert(!paths.has(asset.path), 'Duplicate image path.'); paths.add(asset.path);
  const url = new URL(asset.url);
  assert(url.protocol === 'https:' && url.hostname === 'stemteachers.asu.edu' && url.pathname.startsWith('/sites/default/files/'));
  assert(!url.username && !url.password && !url.hash);
  assert([...url.searchParams.keys()].every(key => key === 'itok'), 'Only public Drupal image-style query strings are permitted.');
}

async function api(path, method = 'GET', value) {
  const response = await fetch(`https://api.github.com/repos/${repository}/${path}`, {
    method, headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    body: value === undefined ? undefined : JSON.stringify(value), signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`GitHub ${method} ${path}: HTTP ${response.status}`);
  return response.json();
}
async function download(asset) {
  let failure;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(asset.url, { signal: AbortSignal.timeout(30000) });
      assert(response.ok, `Image source returned HTTP ${response.status}`);
      const finalURL = new URL(response.url);
      assert(finalURL.protocol === 'https:' && (finalURL.hostname === 'asu.edu' || finalURL.hostname.endsWith('.asu.edu')));
      const bytes = Buffer.from(await response.arrayBuffer());
      assert(bytes.length > 500 && bytes.length < 12 * 1024 * 1024, 'Unexpected image size.');
      const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      const jpg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
      assert(asset.path.endsWith('.png') ? png : jpg, 'Image bytes do not match their declared format.');
      console.log(`Verified public image: ${asset.path} (${bytes.length} bytes)`);
      return { asset, bytes };
    } catch (error) {
      failure = error;
      if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }
  throw failure;
}
// Bound concurrent requests to the original site's frequently overloaded backend.
const downloaded = new Array(assets.length);
let nextAsset = 0;
await Promise.all(Array.from({ length: Math.min(4, assets.length) }, async () => {
  while (nextAsset < assets.length) {
    const index = nextAsset++;
    downloaded[index] = await download(assets[index]);
  }
}));
const head = await api('git/ref/heads/main');
const parent = await api(`git/commits/${head.object.sha}`);
const entries = await Promise.all(downloaded.map(async ({ asset, bytes }) => {
  const blob = await api('git/blobs', 'POST', { content: bytes.toString('base64'), encoding: 'base64' });
  return { path: asset.path, mode: '100644', type: 'blob', sha: blob.sha };
}));
const record = {
  importedAt: new Date().toISOString(),
  assets: downloaded.map(({ asset, bytes }) => ({ ...asset, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') })),
};
entries.push({ path: 'content-review/public-assets-import.json', mode: '100644', type: 'blob', content: JSON.stringify(record, null, 2) + '\n' });
const tree = await api('git/trees', 'POST', { base_tree: parent.tree.sha, tree: entries });
const commit = await api('git/commits', 'POST', { message: 'Import original ASAP public photographs', tree: tree.sha, parents: [parent.sha] });
const current = await api('git/ref/heads/main');
assert.equal(current.object.sha, parent.sha, 'Source changed during import; rerun without overwriting the newer change.');
await api('git/refs/heads/main', 'PATCH', { sha: commit.sha, force: false });
console.log(`Imported ${downloaded.length} verified photographs in commit ${commit.sha}.`);
console.log('Images are stored in the repository; subsequent site builds use local copies.');
