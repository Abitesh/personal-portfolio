import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { assetsOrigin, beat, type CityData } from './cinematic';
import { npcAnchor, npcIds, perchHeight, type NpcId } from './npc-placement';
import { doraemonIdle, jotaroIdle, ryukMotion, seatedPose, standingPose, walker } from './npc-motion';
import { benchSidePerch, reviewApple } from './npc-props';
import { withReviewObjectURL } from './review-asset-cache';
import { dissolveMaterial } from './scene-particles';
import { disposeScene } from './scene-resources';
import type { LivingAssets } from './living-assets';
import { crossingStep } from './living-crossings';
import { ryukLocation } from './living-layout';

type Entry = { id: NpcId; path: string };

function isManifest(value: unknown): value is { models: Entry[] } {
  if (!value || typeof value !== 'object' || !('models' in value) || !Array.isArray(value.models)) return false;
  const entries = value.models;
  return entries.length === npcIds.length && npcIds.every(id => entries.filter(entry =>
    entry?.id === id && entry.path === '/npc/' + id + '.glb').length === 1);
}

function shadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const soft = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  soft.addColorStop(0, 'rgba(36,29,24,.44)');
  soft.addColorStop(.55, 'rgba(36,29,24,.23)');
  soft.addColorStop(1, 'rgba(36,29,24,0)');
  ctx.fillStyle = soft;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
}

function stageModel(id: NpcId, asset: GLTF, city: CityData, shadow: THREE.Texture, living?: LivingAssets) {
  const config = npcAnchor(city, id, !!living);
  const dissolve = { value: 0 };
  const root = new THREE.Group();
  root.name = 'Review NPC / ' + id;
  const heading = new THREE.Group();
  root.add(heading);
  const model = asset.scene;
  // The exports already use Y up and face +Z. Bring each authored pose onto
  // its contact plane after applying the individual height ratio.
  standingPose(model, id);
  const box = new THREE.Box3().setFromObject(model, true);
  const size = box.getSize(new THREE.Vector3());
  if (box.isEmpty() || !Number.isFinite(size.length()) || size.y < .01) {
    throw new Error('The review model has invalid dimensions');
  }
  const center = box.getCenter(new THREE.Vector3());
  const normalized = new THREE.Group();
  const scale = config.height / size.y;
  let elevation = 0;
  if (id === 'ryuk') {
    if (!living) heading.add(benchSidePerch());
    elevation = living ? ryukLocation.height : perchHeight;
  }
  normalized.scale.setScalar(scale);
  const sit = config.seat !== undefined && (id === 'jotaro' || id === 'doraemon')
    ? config.seat - seatedPose(model, id, scale) * scale : undefined;
  normalized.position.set(-center.x * scale, sit ?? elevation - box.min.y * scale, -center.z * scale);
  if (config.seat !== undefined) elevation = config.seat - config.height * .44;
  heading.add(normalized);
  normalized.add(model);
  root.updateMatrixWorld(true);

  const walk = config.stride
    ? walker(model, heading, id, config.stride) : undefined;
  const apple = id === 'ryuk' ? reviewApple() : undefined;
  const gesture = apple ? ryukMotion(model, heading, apple) : id === 'doraemon' ? doraemonIdle(model) : id === 'jotaro' && living ? jotaroIdle(model) : undefined;
  if (apple && !gesture) disposeScene(apple);

  const coefficients = id === 'totoro' ? [1.52, 1.43] : id === 'ryuk' ? [.84, .82] : [.71, .58];
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(coefficients[0] * config.height / 1.8, coefficients[1] * config.height / 1.8), new THREE.MeshBasicMaterial({
    map: shadow, transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = config.seat && id === 'doraemon' ? config.seat + .004 : .009;
  root.add(contact);

  const materials = new Set<THREE.Material>();
  heading.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    // Group visibility uses a conservative envelope so animated limbs remain in view.
    node.frustumCulled = false;
    if (node instanceof THREE.SkinnedMesh) node.castShadow = false;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (materials.has(material)) continue;
      materials.add(material);
      dissolveMaterial(material, { build: { value: 1 }, dissolve, screenDissolve: true, range: .008 });
    }
  });

  const [x, z] = config.from;
  const delta = config.to ? new THREE.Vector2(config.to[0] - x, config.to[1] - z) : new THREE.Vector2();
  const distance = delta.length();
  const pace = config.pace ?? 1;
  const duration = distance / pace;
  const turn = .85;
  const facing = Math.atan2(delta.x, delta.y);
  const radius = id === 'ryuk' ? 2.6 : config.height * .66;
  const sphere = new THREE.Sphere(new THREE.Vector3(), radius);
  const position = sphere.center;
  const midpoint = config.height * .50 + elevation;
  return {
    id, root, sphere, height: config.height,
    animated: Boolean(walk || gesture),
    range: config.range ?? 44,
    leaveBy: config.leaveBy,
    apple: gesture ? apple : undefined,
    place(clock: number, lap: number) {
      if (walk && config.crossing !== undefined && lap > 0) {
        const step = crossingStep(clock, lap, config.crossing);
        root.position.set(x + step.t * delta.x, config.ground, z + step.t * delta.y);
        heading.rotation.y = facing + (step.reverse ? Math.PI : 0);
        position.copy(root.position).addScaledVector(THREE.Object3D.DEFAULT_UP, midpoint);
        return { stepping: step.motion, cycle: (step.distanceFactor * distance / config.stride!) % 1 };
      }
      // Advance through forward walk, stationary turn, reverse walk, stationary turn.
      const elapsed = (clock + (config.phase ?? (id === 'gojo' ? 1.12 : 0))) % (2 * (duration + turn));
      const outbound = elapsed < duration + turn;
      const leg = outbound ? elapsed : elapsed - duration - turn;
      const progress = Math.min(leg / (duration || 1), 1);
      const t = walk && distance ? outbound ? progress : 1 - progress : 0;
      root.position.set(x + t * delta.x, config.ground, z + t * delta.y);
      heading.rotation.y = walk ? facing + (outbound ? 0 : Math.PI) + Math.PI * beat(leg, duration, duration + turn) : config.yaw;
      position.copy(root.position).addScaledVector(THREE.Object3D.DEFAULT_UP, midpoint);
      const stepping = walk ? beat(leg, 0, .20) * (1 - beat(leg, duration - .20, duration)) : 0;
      return { stepping, cycle: (leg * pace / (config.stride ?? 1)) % 1 };
    },
    fade(value: number) {
      dissolve.value = value;
      contact.material.opacity = .83 * (1 - value);
    },
    pose(cycle: number, stepping: number, clock: number) {
      walk?.(cycle, stepping, clock);
      gesture?.(cycle, stepping, clock);
    },
  };
}

export async function loadReviewNpcs(city: CityData, signal: AbortSignal, compact: boolean, living?: LivingAssets, lap = 0) {
  const response = await fetch(assetsOrigin + '/npc/index.json', { signal });
  if (!response.ok) return;
  const index: unknown = await response.json();
  if (!isManifest(index)) return;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const root = new THREE.Group();
  const shadow = shadowTexture();
  const actors: ReturnType<typeof stageModel>[] = [];
  try {
    const entries = [...index.models];
    while (entries.length && !signal.aborted) {
      const decoded = await Promise.allSettled(entries.splice(0, 3).map(async ({ id, path }) => {
        const replacement = id === 'sailor-moon' ? living?.get('haruka') : undefined;
        const asset = replacement ?? await withReviewObjectURL(path, url => loader.loadAsync(url));
        if (replacement) living!.delete('haruka');
        try {
          if (signal.aborted) {
            disposeScene(asset.scene);
            return;
          }
          const actor = stageModel(id, asset, city, shadow, living);
          root.add(actor.root);
          actors.push(actor);
        } catch (error) {
          disposeScene(asset.scene);
          throw error;
        }
      }));
      if (decoded.some(result => result.status === 'rejected')) throw new Error('A private NPC failed to decode');
    }
    if (living && !signal.aborted) for (const id of ['chainsaw', 'conan', 'yugi', 'ichigo', 'eva'] as const) {
      const asset = living.get(id)!;
      const actor = stageModel(id, asset, city, shadow, living);
      living.delete(id);
      root.add(actor.root);
      actors.push(actor);
    }
    if (signal.aborted) {
      disposeScene(root, new Set([shadow]));
      shadow.dispose();
      return;
    }
  } catch (error) {
    disposeScene(root, new Set([shadow]));
    shadow.dispose();
    throw error;
  }
  const maxDistance = compact ? 38 : 44;
  const frustum = new THREE.Frustum();
  const matrix = new THREE.Matrix4();
  const projected = new THREE.Vector3();
  const endpoints = new THREE.Vector3();
  return {
    root,
    update(camera: THREE.PerspectiveCamera, progress: number, exterior: number, clock: number) {
      root.visible = progress >= (living ? .21 : .27) && exterior < 1;
      if (!root.visible) return;
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const actor of actors) {
        const { stepping, cycle } = actor.place(clock, lap);
        const range = actor.id === 'eva' ? actor.range : Math.min(maxDistance, actor.range);
        const distance = actor.sphere.center.distanceTo(camera.position);
        const portraitExit = actor.leaveBy ? beat(progress, actor.leaveBy - .018, actor.leaveBy) : 0;
        actor.root.visible = distance < range && portraitExit < 1 && frustum.intersectsSphere(actor.sphere);
        if (actor.root.visible) {
          actor.fade(Math.max(exterior, portraitExit, beat(distance, range - 5, range)));
          actor.pose(cycle, stepping, clock);
        }
      }
    },
    diagnostics(camera: THREE.PerspectiveCamera) {
      return actors.map(actor => {
        projected.copy(actor.sphere.center).project(camera);
        endpoints.copy(actor.sphere.center).addScaledVector(THREE.Object3D.DEFAULT_UP, actor.height * .5).project(camera);
        const onScreen = projected.z > -1 && projected.z < 1 && Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1;
        const apple = actor.apple && actor.root.visible && root.visible
          ? actor.apple.getWorldPosition(new THREE.Vector3()).project(camera).toArray() : undefined;
        return {
          id: actor.id, apple, animated: actor.animated, visible: root.visible && actor.root.visible && onScreen,
          x: +projected.x.toFixed(3), y: +projected.y.toFixed(3),
          height: +(Math.abs(endpoints.y - projected.y)).toFixed(3),
          position: actor.root.position.toArray(),
        };
      });
    },
    dispose() {
      root.removeFromParent();
      disposeScene(root, new Set([shadow]));
      shadow.dispose();
    },
  };
}
