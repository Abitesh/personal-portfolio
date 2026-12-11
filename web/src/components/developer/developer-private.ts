import { createHash } from 'node:crypto';
import { readFile, realpath, lstat } from 'node:fs/promises';
import path from 'node:path';
import type { DeveloperMedia } from './developer-media';

const assetNames = new Set([
  ...Array.from({length:4}, (_,i)=>`project-0${i+1}.webp`),
  ...Array.from({length:10}, (_,i)=>`interest-${String(i+1).padStart(2,'0')}.webp`),
]);
const MAX_ASSET = 16 * 1024 * 1024;
const MAX_DIMENSION = 4096;
type Entry = { width: number; height: number; bytes: number; sha256: string };
const missing = () => new Response(null, { status: 404 });
const enabled = () => process.env.DEVELOPER_CONTENT_REVIEW === '1' && process.env.NEXT_PUBLIC_DEVELOPER_CONTENT_REVIEW === '1';
const runtimeRoot = () => path.resolve(process.cwd(), '../private-assets/developer/content-runtime');
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const inRange = (value: unknown, max: number): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= max;

async function checkedFile(root: string, name: string, limit: number) {
  if (await realpath(root) !== root) throw new Error('linked Developer runtime');
  const file = path.join(root, name);
  const stat = await lstat(file);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size <= 0 || stat.size > limit || await realpath(file) !== file) {
    throw new Error('invalid Developer runtime file');
  }
  return readFile(file);
}

async function readManifest(root: string): Promise<Record<string, Entry>> {
  const manifest: unknown = JSON.parse((await checkedFile(root, 'manifest.json', 64 * 1024)).toString('utf8'));
  if (!isRecord(manifest) || manifest.version !== 1 || !isRecord(manifest.assets)) throw new Error('invalid Developer manifest');
  const entries: Record<string, Entry> = {};
  for (const [name, value] of Object.entries(manifest.assets)) {
    if (!assetNames.has(name) || !isRecord(value) || !inRange(value.width, MAX_DIMENSION) || !inRange(value.height, MAX_DIMENSION) ||
        !inRange(value.bytes, MAX_ASSET) || typeof value.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(value.sha256)) {
      throw new Error('invalid Developer inventory');
    }
    if (name.startsWith('interest-') && (value.width !== value.height || value.width > 768)) throw new Error('invalid field study proportions');
    entries[name] = { width: value.width, height: value.height, bytes: value.bytes, sha256: value.sha256 };
  }
  if (Object.values(entries).reduce((total, entry)=>total+entry.bytes,0) > 80*1024*1024) throw new Error('Developer inventory exceeds byte budget');
  if (Object.keys(entries).length !== assetNames.size) throw new Error('incomplete Developer inventory');
  return entries;
}

/** Only explicit metadata is serialized into the local Developer page. */
export async function loadDeveloperContent(): Promise<DeveloperMedia> {
  if (!enabled()) return {};
  try {
    const entries = await readManifest(runtimeRoot());
    return Object.fromEntries(Object.entries(entries).map(([name, entry]) => [name, {
      src: `/developer-media/${name}`, width: entry.width, height: entry.height,
    }]));
  } catch { return {}; }
}

/** Same-origin only, following the existing private branding gate. */
export async function serveDeveloperContent(request: Request, asset: string): Promise<Response> {
  if (!enabled() || !assetNames.has(asset)) return missing();
  const host = request.headers.get('host') ?? '';
  if (!/^127\.0\.0\.1:(3000|3100|3200)$/.test(host)) return missing();
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return missing();
  const origin = request.headers.get('origin');
  if (origin && origin !== `http://${host}`) return missing();
  try {
    const root = runtimeRoot();
    const entry = (await readManifest(root))[asset];
    if (!entry) return missing();
    const body = await checkedFile(root, asset, MAX_ASSET);
    if (body.length !== entry.bytes || body.subarray(0, 4).toString('ascii') !== 'RIFF' || body.subarray(8, 12).toString('ascii') !== 'WEBP' ||
        createHash('sha256').update(body).digest('hex') !== entry.sha256) return missing();
    return new Response(new Uint8Array(body), { headers: {
      'Content-Type': 'image/webp', 'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    } });
  } catch { return missing(); }
}
