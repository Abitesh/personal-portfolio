import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, symlink, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { loadDesignerAssets, serveDesignerAsset } from '../src/components/worlds/designer-private.ts';
import { posterArtwork, apparelArtwork, processArtwork } from '../src/components/worlds/designer-assets.ts';

const body = Buffer.from('UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJQBOgCHwAP7/fZCAAAA=', 'base64');
const sha = value => createHash('sha256').update(value).digest('hex');
const entry = { width: 1, height: 1, bytes: body.length, sha256: sha(body) };

test('private artwork gate, hash, allowlist, process registration and fallback', async () => {
  const temp = await realpath(await mkdtemp(path.join(tmpdir(), 'designer-route-')));
  const root = path.join(temp, 'private-assets/designer/runtime');
  const web = path.join(temp, 'web');
  const old = process.cwd();
  const keys = ['DESIGNER_PRIVATE_REVIEW', 'NEXT_PUBLIC_DESIGNER_REVIEW'];
  const flags = keys.map(key => process.env[key]);
  const asset = 'book.webp';
  const manifest = { version: 1, assets: { [asset]: entry, 'process-before.webp': entry, 'process-after.webp': entry } };
  const save = () => writeFile(path.join(root, 'manifest.json'), JSON.stringify(manifest));
  const request = (name = asset, headers = {}) => serveDesignerAsset(new Request('http://127.0.0.1:3200/designer-media/' + name, { headers: { host: '127.0.0.1:3200', ...headers } }), name);
  try {
    await mkdir(root, { recursive: true }); await mkdir(web);
    await writeFile(path.join(root, asset), body); await save(); process.chdir(web);
    for (const key of keys) delete process.env[key];
    assert.equal((await request()).status, 404);
    assert.deepEqual(await loadDesignerAssets(), {});
    process.env[keys[0]] = '1';
    assert.equal((await request()).status, 404);
    process.env[keys[1]] = '1';
    const response = await request();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'image/webp');
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), body);
    for (const headers of [{ host: 'evil.example' }, { host: 'localhost:3200' }, { host: '127.0.0.1:9999' }, { origin: 'https://evil.example' }, { 'sec-fetch-site': 'cross-site' }]) {
      assert.equal((await request(asset, headers)).status, 404);
    }
    for (const name of ['manifest.json', '../book.webp', 'unknown.webp', '%2e%2e', 'process-before.webp']) assert.equal((await request(name)).status, 404);
    const assets = await loadDesignerAssets();
    assert.deepEqual(assets[asset], { src: '/designer-media/book.webp', width: 1, height: 1 });
    assert.ok(assets['process-before.webp'] && assets['process-after.webp']);
    manifest.assets['process-after.webp'] = { ...entry, width: 2 }; await save();
    const mismatch = await loadDesignerAssets();
    assert.equal(mismatch['process-before.webp'], undefined);
    assert.equal(mismatch['process-after.webp'], undefined);
    manifest.assets['process-after.webp'] = entry;
    manifest.assets['unknown.webp'] = entry; await save();
    assert.deepEqual(await loadDesignerAssets(), {});
    assert.equal((await request()).status, 404);
    delete manifest.assets['unknown.webp']; await save();
    await writeFile(path.join(root, asset), Buffer.from('tampered'));
    assert.equal((await request()).status, 404);
    await rm(path.join(root, asset)); await writeFile(path.join(temp, 'outside.webp'), body);
    await symlink(path.join(temp, 'outside.webp'), path.join(root, asset));
    assert.equal((await request()).status, 404);
    await rm(path.join(root, 'manifest.json'));
    assert.deepEqual(await loadDesignerAssets(), {});
  } finally {
    process.chdir(old);
    keys.forEach((key, i) => { if (flags[i] === undefined) delete process.env[key]; else process.env[key] = flags[i]; });
    await rm(temp, { recursive: true, force: true });
  }
});

function luminance(hex) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}

test('five exact artwork IDs and readable palette endpoints; nine apparel and registered pair', () => {
  assert.deepEqual(posterArtwork.map(art => art.title), ['Earned. Not Given.', 'Go Slow', 'Hachiman', 'Dream Bigger', 'Lost in Thought']);
  for (const [i, art] of posterArtwork.entries()) {
    assert.equal(art.id, `poster-0${i + 1}.webp`);
    assert.equal(art.ink, '#ffffff');
    for (const color of [art.background, art.accent]) assert.ok(1.05 / (luminance(color) + .05) >= 4.5);
  }
  assert.deepEqual(apparelArtwork.map(art => art.id), Array.from({ length: 9 }, (_, i) => `apparel-0${i + 1}.webp`));
  assert.deepEqual(processArtwork.map(art => art.asset), ['process-before.webp', 'process-after.webp']);
});


test('native front-face dimensions remain distinct and match the owner originals', () => {
  assert.deepEqual(posterArtwork.map(art => [art.sourceWidth, art.sourceHeight]), [
    [2245, 3179], [2244, 2044], [2208, 2942], [2245, 3179], [2245, 3179],
  ]);
  assert.ok(posterArtwork[1].sourceWidth > posterArtwork[1].sourceHeight);
  assert.notEqual(posterArtwork[2].sourceWidth / posterArtwork[2].sourceHeight, posterArtwork[0].sourceWidth / posterArtwork[0].sourceHeight);
  assert.notEqual(posterArtwork[1].background, posterArtwork[2].background);
  for (const art of posterArtwork) assert.match(art.edge, /^#[0-9a-f]{6}$/);
});
