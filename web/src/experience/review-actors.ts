import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { beat, lerp3, seeded, type CityData, type MindFrame } from './cinematic';
import { dissolveMaterial, previewDust } from './scene-particles';
import { companionOffset, companionStride, livingCompanion, livingPerformer, personalStride } from './living-performer';

type Outfit = { top: number; trousers: number; skin?: number; hair?: number; shoes?: number; main?: boolean; jersey?: boolean };
type Limb = { upper: THREE.Group; lower: THREE.Group };
type Leg = Limb & { foot: THREE.Mesh };
export type RigSlot = { asset: GLTF; walk: string; idle: string };
const limbGeometry = new THREE.CapsuleGeometry(1, 1, 5, 12);
const sphereGeometry = new THREE.SphereGeometry(1, 20, 14);
const boxGeometry = new THREE.BoxGeometry(1, 1, 1);

export function actorMesh(
  group: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material,
  position: [number, number, number], scale: [number, number, number],
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

const cloth = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: .82 });

export function previewActor(outfit: Outfit) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const head = new THREE.Group();
  root.add(body, head);
  const top = cloth(outfit.top);
  const pants = cloth(outfit.trousers);
  const skin = cloth(outfit.skin ?? 0xc89377);
  const hair = cloth(outfit.hair ?? 0x211b1c);
  hair.name = 'Hair';
  const shoes = cloth(outfit.shoes ?? 0xe6e3db);
  const white = cloth(0xf0eae2);
  const eye = cloth(0x3d2925);
  const lips = cloth(0xa86460);
  const arms: Limb[] = [], legs: Leg[] = [];

  actorMesh(body, limbGeometry, top, [0, 1.13, 0], [.192, .19, .106]);
  actorMesh(body, sphereGeometry, pants, [0, .86, 0], [.165, .15, .105]);
  actorMesh(body, limbGeometry, skin, [0, 1.44, 0], [.055, .05, .055]);
  if (outfit.main) {
    actorMesh(body, sphereGeometry, white, [0, 1.155, .081], [.098, .227, .038]);
    for (const side of [-1, 1]) {
      const panel = actorMesh(body, sphereGeometry, top, [side * .095, 1.15, .102], [.062, .225, .026]);
      panel.rotation.z = side * -.1;
    }
    const chain = new THREE.TorusGeometry(.075, .0035, 5, 32, Math.PI);
    const necklace = actorMesh(body, chain, new THREE.MeshStandardMaterial({
      color: 0xdad9d6, metalness: .69, roughness: .3,
    }), [0, 1.355, .087], [1, 1.15, 1]);
    necklace.rotation.z = Math.PI;
    necklace.rotation.x = -.3;
  }
  if (outfit.jersey) {
    const orange = cloth(0xf47721);
    for (const side of [-1, 1]) {
      actorMesh(body, boxGeometry, orange, [side * .151, 1.15, .079], [.04, .37, .035]);
    }
    actorMesh(body, boxGeometry, white, [0, 1.16, .111], [.025, .13, .018]);
    const cap = actorMesh(body, boxGeometry, white, [-.017, 1.213, .113], [.053, .022, .018]);
    cap.rotation.z = .46;
  }

  // A faceted-in-detail preview head, in the same coordinate space as the brain.
  head.position.y = 1.59;
  actorMesh(head, sphereGeometry, skin, [0, 0, 0], [.101, .139, .097]);
  actorMesh(head, sphereGeometry, skin, [0, -.062, .024], [.078, .069, .077]);
  actorMesh(head, sphereGeometry, skin, [0, -.019, .096], [.024, .033, .03]);
  actorMesh(head, sphereGeometry, lips, [0, -.075, .089], [.037, .006, .009]);
  const hairCap = actorMesh(head, sphereGeometry, hair, [0, .059, -.025], [.11, .093, .102]);
  hairCap.rotation.x = .22;
  for (let i = 0; i < 9; i++) {
    const strand = actorMesh(head, sphereGeometry, hair,
      [-.088 + i * .022, .079 + Math.sin(i * .74) * .02, .036 + seeded(i + 80) * .02],
      [.032, .05 + seeded(i + 20) * .018, .04]);
    strand.rotation.z = -.48 + i * .064;
  }
  for (const side of [-1, 1]) {
    actorMesh(head, sphereGeometry, skin, [side * .097, -.015, -.001], [.021, .033, .02]);
    actorMesh(head, sphereGeometry, white, [side * .042, .013, .083], [.026, .009, .014]);
    actorMesh(head, sphereGeometry, eye, [side * .041, .013, .095], [.01, .01, .005]);
    const brow = actorMesh(head, sphereGeometry, hair, [side * .043, .037, .086], [.032, .006, .008]);
    brow.rotation.z = side * -.11;

    const upper = new THREE.Group();
    upper.position.set(side * .197, 1.335, 0);
    body.add(upper);
    actorMesh(upper, limbGeometry, top, [0, -.102, 0], [.063, .106, .062]);
    const lower = new THREE.Group();
    lower.position.y = -.257;
    upper.add(lower);
    actorMesh(lower, limbGeometry, skin, [0, -.105, 0], [.042, .095, .041]);
    actorMesh(lower, sphereGeometry, skin, [0, -.244, .013], [.043, .067, .028]);
    arms.push({ upper, lower });

    const thigh = new THREE.Group();
    thigh.position.set(side * .081, .848, 0);
    body.add(thigh);
    actorMesh(thigh, limbGeometry, pants, [0, -.19, 0], [.08, .154, .085]);
    const shin = new THREE.Group();
    shin.position.y = -.392;
    thigh.add(shin);
    actorMesh(shin, limbGeometry, pants, [0, -.177, 0], [.06, .142, .065]);
    const foot = actorMesh(shin, sphereGeometry, shoes, [0, -.378, .05], [.069, .063, .129]);
    legs.push({ upper: thigh, lower: shin, foot });
  }

  function pose(stride: number, amount: number, clock: number) {
    body.position.y = .027 * amount * Math.abs(Math.sin(stride));
    body.rotation.y = Math.sin(stride) * amount * .072;
    head.rotation.y = Math.sin(clock * .95) * .045;
    head.position.y = 1.59 + body.position.y * .35 + Math.sin(clock * 1.46) * .003;
    legs.forEach(({ upper, lower, foot }, i) => {
      const cycle = (stride / (2 * Math.PI) + i * .5) % 1;
      const swinging = cycle > .63;
      const swing = swinging ? (cycle - .63) / .37 : 0;
      const forward = (swinging ? -.30 + .60 * beat(swing, 0, 1) : .30 - .60 * (cycle / .63)) * amount;
      const down = .749 + body.position.y - Math.sin(swing * Math.PI) * .106 * amount;
      // Plant and swing each foot in the sagittal plane with two-bone IK.
      const thighLength = .392, shinLength = .378;
      const distance = Math.min(thighLength + shinLength - .0001, Math.hypot(down, forward));
      const knee = Math.PI - Math.acos((thighLength ** 2 + shinLength ** 2 - distance ** 2) /
        (2 * thighLength * shinLength));
      const hip = Math.acos((thighLength ** 2 + distance ** 2 - shinLength ** 2) /
        (2 * thighLength * distance));
      upper.rotation.x = -Math.atan2(forward, down) - hip;
      lower.rotation.x = knee;
      foot.rotation.x = -upper.rotation.x - lower.rotation.x;
    });
    arms.forEach(({ upper, lower }, i) => {
      upper.rotation.z = (i === 0 ? -1 : 1) * .12;
      upper.rotation.x = -Math.sin(stride + i * Math.PI) * .45 * amount;
      lower.rotation.x = -.12 - .16 * amount;
    });
  }
  pose(0, 0, 0);
  return { root, body, head, arms, legs, pose };
}

function bindRig(slot: RigSlot) {
  const root = clone(slot.asset.scene);
  let skinned = false;
  root.traverse(node => {
    if (node instanceof THREE.SkinnedMesh) {
      skinned = skinned || node.skeleton.bones.length > 0;
      node.castShadow = node.receiveShadow = true;
    }
    if (node instanceof THREE.Mesh) {
      const materials = (Array.isArray(node.material) ? node.material : [node.material]).map(mat => mat.clone());
      node.material = Array.isArray(node.material) ? materials : materials[0];
    }
  });
  const walk = THREE.AnimationClip.findByName(slot.asset.animations, slot.walk);
  const idle = THREE.AnimationClip.findByName(slot.asset.animations, slot.idle);
  const bounds = new THREE.Box3().setFromObject(root, true);
  const height = bounds.max.y - bounds.min.y;
  if (!skinned || !walk || !idle || !Number.isFinite(height) || height <= 0) {
    throw new Error('The actor GLB requires a compatible skin, walk and idle clips, and valid bounds.');
  }
  const center = bounds.getCenter(new THREE.Vector3());
  root.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z));
  const pivot = new THREE.Group();
  const meter = new THREE.Group();
  meter.scale.setScalar(1.73 / height);
  meter.add(root);
  pivot.add(meter);
  const walkDuration = walk.duration, idleDuration = idle.duration;
  const mixer = new THREE.AnimationMixer(root);
  const walkAction = mixer.clipAction(walk).play();
  const idleAction = mixer.clipAction(idle).play();
  function update(stride: number, weight: number, seconds: number) {
    walkAction.setEffectiveWeight(weight);
    idleAction.setEffectiveWeight(1 - weight);
    walkAction.time = ((stride / (2 * Math.PI)) % 1 + 1) % 1 * walkDuration;
    idleAction.time = seconds % idleDuration;
    mixer.update(0);
  }
  return { pivot, update, dispose: () => { mixer.stopAllAction(); mixer.uncacheRoot(root); } };
}

export function createCityActors(city: CityData, rigs: {
  main?: RigSlot & { headMesh: string };
  pedestrians?: (RigSlot | undefined)[];
  personal?: GLTF;
  pikachu?: GLTF;
} = {}) {
  const root = new THREE.Group();
  const main = previewActor({ top: 0x182d49, trousers: 0x92b4cf, main: true, shoes: 0xf6f4ed });
  root.add(main.root);
  const from = city.walk[0], to = city.walk[1];
  const headHeight = city.keys[city.keys.length - 1].target[1] - to[1] - .055;
  main.root.scale.y = headHeight / 1.59;
  const yaw = Math.atan2(to[0] - from[0], to[2] - from[2]);
  const face = { value: 0 }, hair = { value: 0 }, body = { value: 0 }, npc = { value: 0 };
  const build = { value: 1 };
  const rig = rigs.main ? bindRig(rigs.main) : undefined;
  const faceMesh = rigs.main ? rig?.pivot.getObjectByName(rigs.main.headMesh) : undefined;
  if (rigs.main && !(faceMesh instanceof THREE.Mesh)) {
    throw new Error('The portrait rig requires a named, independently dissolvable head mesh.');
  }
  if (rig) main.root.add(rig.pivot);
  if (rigs.personal) main.root.scale.y = 1;
  const equipped = rigs.personal ? livingPerformer(rigs.personal, main.root) : undefined;
  const companion = rigs.pikachu ? livingCompanion(rigs.pikachu, main.root) : undefined;
  let visibleAvatarMeshes = 0;
  equipped?.root.traverse(node => {
    if (node instanceof THREE.Mesh) node.onAfterRender = () => { visibleAvatarMeshes++; };
  });
  const processed = new Set<THREE.Material>();
  function prepare(model: THREE.Object3D, dissolve: { value: number }) {
    model.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => {
        if (processed.has(material)) return;
        processed.add(material);
        dissolveMaterial(material, { build, dissolve: dissolve === face && material.name === 'Hair' ? hair : dissolve, range: .0032, screenDissolve: true });
      });
    });
  }
  // Head and outfit share a skin palette. Clone across the dissolve boundary.
  main.head.traverse(object => {
    if (object instanceof THREE.Mesh && !Array.isArray(object.material)) object.material = object.material.clone();
  });
  prepare(main.head, face);
  prepare(main.body, body);
  if (faceMesh && rig) {
    prepare(faceMesh, face);
    prepare(rig.pivot, body);
  }
  if (equipped?.face) prepare(equipped.face, face);
  if (equipped?.hair) prepare(equipped.hair, hair);
  if (equipped) prepare(equipped.root, body);
  if (companion) prepare(companion.root, npc);
  if (equipped) {
    const texture = new THREE.CanvasTexture(document.createElement('canvas'));
    texture.image.width = texture.image.height = 32;
    const canvas = texture.image.getContext('2d')!;
    const soft = canvas.createRadialGradient(16, 16, 3, 16, 16, 16);
    soft.addColorStop(0, '#30282088');
    soft.addColorStop(1, '#30282000');
    canvas.fillStyle = soft;
    canvas.fillRect(0, 0, 32, 32);
    for (const [x, z, width, depth] of [[0, 0, .78, .64], [companionOffset[0], companionOffset[2], .51, .54]]) {
      if (x && !companion) continue;
      const contact = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), new THREE.MeshBasicMaterial({
        map: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
      }));
      contact.rotation.x = -Math.PI / 2;
      contact.position.set(x, .002, z);
      main.root.add(contact);
      prepare(contact, body);
    }
  }
  const headGroup = equipped?.face ?? faceMesh ?? main.head;
  const bodyGroup = equipped?.root ?? rig?.pivot ?? main.body;
  const headDust = previewDust(headGroup, 38, 0xffd5cc);
  const bodyDust = previewDust(bodyGroup, 32, 0x9fb7ce);
  headGroup.add(headDust.points);
  bodyGroup.add(bodyDust.points);
  if (rig || equipped) main.head.visible = main.body.visible = false;
  const extras = city.people.map((person, i) => {
    const actor = previewActor({ top: new THREE.Color(...person.color).getHex(),
      trousers: [0x393948, 0x4b546b, 0x575462][i % 3], hair: [0x21191e, 0x412e37, 0x35293b][i % 3] });
    const rigSlot = rigs.pedestrians?.[i];
    const localRig = rigSlot ? bindRig(rigSlot) : undefined;
    if (localRig) {
      actor.root.add(localRig.pivot);
      actor.head.visible = actor.body.visible = false;
    }
    prepare(actor.root, npc);
    actor.root.scale.setScalar(.88 + seeded(i + 900) * .12);
    root.add(actor.root);
    return { person, actor, rig: localRig };
  });

  let backgroundVisible = true;
  function update(time: number, progress: number, frame: MindFrame, seconds: number) {
    visibleAvatarMeshes = 0;
    root.visible = progress >= .17 && frame.exterior < 1;
    face.value = frame.face;
    hair.value = frame.hair;
    body.value = frame.body;
    npc.value = frame.exterior;
    if (!root.visible) return;
    const walk = beat(time, city.walkStart, city.walkEnd);
    const effort = beat(walk, 0, .16) * (1 - beat(walk, .81, 1));
    main.root.position.set(...lerp3(from, to, walk));
    main.root.position.y += .058;
    main.root.rotation.y = yaw;
    const stride = walk * Math.hypot(to[0] - from[0], to[2] - from[2]) * (2 * Math.PI / .95);
    main.pose(stride, effort, progress > .68 ? 0 : seconds);
    rig?.update(stride, effort, seconds);
    const distance = walk * Math.hypot(to[0] - from[0], to[2] - from[2]);
    equipped?.motion?.(distance / personalStride % 1, effort, progress > .68 ? 0 : seconds);
    if (companion) {
      companion.root.visible = progress >= .38 && frame.exterior < 1;
      companion.motion?.(distance / companionStride % 1, effort, seconds);
    }
    headDust.update(beat(progress, .701, .770));
    bodyDust.update(body.value);

    if (!backgroundVisible) return;
    for (const [i, { person, actor, rig }] of extras.entries()) {
      const idle = i === 3 || i === 7;
      const travel = (seconds * .084 + person.phase * .19) % 2;
      const forward = travel < 1;
      const t = idle ? .34 + i * .042 : forward ? travel : 2 - travel;
      actor.root.position.set(...lerp3(person.start, person.end, t));
      const angle = Math.atan2(person.end[0] - person.start[0], person.end[2] - person.start[2]);
      actor.root.rotation.y = idle ? angle + Math.PI * .48 : angle + (forward ? 0 : Math.PI);
      actor.pose(seconds * 7.6 + i, idle ? 0 : .66, seconds + i);
      rig?.update(seconds * 7.6 + i, idle ? 0 : .66, seconds + i);
    }
  }
  function hideBackground() {
    backgroundVisible = false;
    extras.forEach(({ actor }) => { actor.root.visible = false; });
  }
  return { root, yaw, update, hideBackground,
    performer: equipped ? 'supplied' : 'preview',
    companion: companion?.root,
    avatarRendered: () => visibleAvatarMeshes > 0,
    dispose: () => {
    rig?.dispose();
    extras.forEach(extra => extra.rig?.dispose());
  } };
}
