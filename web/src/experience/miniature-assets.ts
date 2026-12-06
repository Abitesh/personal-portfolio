import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { assetsOrigin } from './cinematic';
import { reviewAsset } from './review-asset-cache';
import { disposeScene } from './scene-resources';

export const miniatureIds = [
  'editor-spiderman-seated', 'editor-workstation', 'editor-chair',
  'designer-midoriya', 'developer-mech', 'developer-robot', 'volleyball-oikawa-posed',
] as const;
export type MiniatureId = typeof miniatureIds[number];
export type MiniatureAssets = Map<MiniatureId, GLTF>;

export async function loadMiniatureAssets(signal: AbortSignal): Promise<MiniatureAssets | undefined> {
  const index: unknown = JSON.parse(await reviewAsset('/miniatures/index.json').then(blob => blob.text()));
  if (!index || typeof index !== 'object' || !('models' in index) || !Array.isArray(index.models)) throw new Error('Invalid miniature index');
  const models: unknown[] = index.models;
  if (models.length === 0) return;
  if (models.length !== miniatureIds.length || !miniatureIds.every(id => models.filter(row =>
    row && typeof row === 'object' && 'id' in row && row.id === id && 'path' in row && row.path === `/miniatures/${id}.glb`).length === 1)) {
    throw new Error('Incomplete miniature index');
  }
  const loaded: MiniatureAssets = new Map();
  const loader = new GLTFLoader();
  try {
    // The source models are already self-contained; no decoder or external image URLs are needed.
    // Limit simultaneous decoding of large, detailed furniture and character assets.
    for (let i = 0; i < miniatureIds.length; i += 2) {
      signal.throwIfAborted();
      const results = await Promise.allSettled(miniatureIds.slice(i, i + 2).map(async id => {
        const blob = await reviewAsset(`/miniatures/${id}.glb`);
        signal.throwIfAborted();
        const gltf = await loader.parseAsync(await blob.arrayBuffer(), assetsOrigin + '/miniatures/');
        loaded.set(id, gltf);
        gltf.scene.name = id;
        // Rest-pose mesh bounds must not cull the deliberately seated/posed skin.
        gltf.scene.traverse(node => { if (node instanceof THREE.SkinnedMesh) node.frustumCulled = false; });
      }));
      const failure = results.find(result => result.status === 'rejected');
      if (failure) throw failure.reason;
    }
    signal.throwIfAborted();
    return loaded;
  } catch (error) {
    for (const asset of loaded.values()) disposeScene(asset.scene);
    throw error;
  }
}

function contactShadow(width: number, depth: number, x = 0, z = 0) {
  const size = 32;
  const rgba = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.hypot((x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1);
    const offset = (y * size + x) * 4;
    rgba[offset] = 54; rgba[offset + 1] = 41; rgba[offset + 2] = 52;
    rgba[offset + 3] = Math.round(60 * Math.max(0, 1 - r) ** 2);
  }
  const map = new THREE.DataTexture(rgba, size, size);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  // The existing pad's top is y=-.006; the shadow belongs to the pad, not the hovering model.
  shadow.position.set(x, -.004, z);
  return shadow;
}

export function miniatureRoles(assets?: MiniatureAssets) {
  if (!assets || !miniatureIds.every(id => assets.has(id))) return undefined;
  const node = (id: MiniatureId) => assets.get(id)!.scene;
  // The accepted derivative is already in miniature units. Scale only the
  // seated character, around the floor and approximately the pelvis X axis.
  const spiderman = node('editor-spiderman-seated');
  spiderman.scale.multiplyScalar(1.20);
  spiderman.position.add(new THREE.Vector3(.0062, 0, .030));
  const chair = node('editor-chair'), desk = node('editor-workstation');
  chair.position.z += .030;
  desk.position.add(new THREE.Vector3(.020, 0, -.025));
  const editorEquipment = new THREE.Group();
  editorEquipment.add(desk, chair);
  const companion = new THREE.Group();
  companion.add(node('developer-robot'));
  companion.position.set(.070, -.015, .060);
  const developerEquipment = new THREE.Group();
  developerEquipment.add(companion, contactShadow(.19, .17, .31, .205));
  const volleyballEquipment = new THREE.Group();
  // Keep the airborne pose unobstructed; the old animated ball is not part of the supplied composition.
  volleyballEquipment.add(contactShadow(.32, .27));
  // Conservative posed local bounds measured from the exact validated GLBs.
  // They include the unchanged Designer props and the full companion hover.
  // No repeated traversal of 1.1 million triangles is needed for label updates.
  const envelope = (lo: [number, number, number], hi: [number, number, number]) =>
    new THREE.Box3(new THREE.Vector3(...lo), new THREE.Vector3(...hi));
  return [
    { figure: { node: spiderman }, equipment: { node: editorEquipment },
      envelope: envelope([-.279, -.001, -.386], [.299, .358, .336]) },
    { figure: { node: node('designer-midoriya') },
      envelope: envelope([-.286, -.001, -.128], [.286, .594, .319]) }, // Preserve the actual Designer table.
    { figure: { node: node('developer-mech') }, equipment: { node: developerEquipment,
      update: (seconds: number) => { companion.position.y = -.015 + Math.sin(seconds * 1.4) * .007; } },
      envelope: envelope([-.344, -.001, -.302], [.380, .601, .276]) },
    { figure: { node: node('volleyball-oikawa-posed') }, equipment: { node: volleyballEquipment },
      envelope: envelope([-.218, .064, -.194], [.218, .726, .194]) },
  ] as const;
}
