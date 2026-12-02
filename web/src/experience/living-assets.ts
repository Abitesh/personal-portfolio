import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { assetsOrigin } from './cinematic';
import { reviewAsset } from './review-asset-cache';
import { disposeScene } from './scene-resources';

const groups = {
  essential: ['personal', 'brain'],
  architecture: ['tower', 'tower-dark', 'midrise', 'bricks', 'corner', 'podium', 'shop-stone', 'shop-glass', 'shop-brick', 'avenue-tower', 'avenue-terrace', 'avenue-loft', 'school', 'wyvern', 'rathalos'],
  streets: ['market', 'ramen', 'menu', 'vending', 'vending-two', 'nuka', 'pole', 'lantern', 'bench',
    'green-tree', 'foliage-tree', 'ferns', 'shrubs', 'grass', 'water'],
  visitors: ['pikachu', 'chainsaw', 'conan', 'yugi', 'ichigo', 'eva', 'haruka'],
} as const;

export type LivingId = typeof groups[keyof typeof groups][number];
export type LivingAssets = Map<LivingId, GLTF>;
const ordered = [...groups.essential, ...groups.architecture, ...groups.visitors, ...groups.streets];

function complete(models: unknown): boolean {
  if (!Array.isArray(models) || models.length !== ordered.length) return false;
  return ordered.every(id => models.filter(row => row?.id === id && row.path === `/living/${id}.glb`).length === 1);
}

export async function loadLivingAssets(signal: AbortSignal): Promise<LivingAssets | undefined> {
  const index = await reviewAsset('/living/index.json').then(data => data.text()).then(text => JSON.parse(text) as { models?: unknown });
  if (!complete(index.models)) return;
  const assets: LivingAssets = new Map();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  try {
    for (let i = 0; i < ordered.length; i += 5) {
      signal.throwIfAborted();
      const load = await Promise.allSettled(ordered.slice(i, i + 5).map(async id => {
        const blob = await reviewAsset(`/living/${id}.glb`);
        signal.throwIfAborted();
        const asset = await loader.parseAsync(await blob.arrayBuffer(), assetsOrigin + '/living/');
        assets.set(id, asset);
      }));
      const failure = load.find(result => result.status === 'rejected');
      if (failure) throw failure.reason;
    }
    signal.throwIfAborted();
    return assets;
  } catch (error) {
    for (const asset of assets.values()) disposeScene(asset.scene);
    throw error;
  }
}
