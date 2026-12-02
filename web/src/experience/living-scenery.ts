import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { AnimationClip, LoopRepeat } from 'three';
import { beat, seeded, type CityData } from './cinematic';
import { streetCoordinates, triangleSurface } from './city-streets';
import { dissolveMaterial } from './scene-particles';
import { flightPose } from './living-flight';
import type { LivingAssets, LivingId } from './living-assets';
import { benchLocations, districtRoof, flight, foregroundVending, livingBuildings, marketLocation, ryukLocation, schoolCampus, totoroSite, vendingLocation } from './living-layout';

export function fittedModel(source: THREE.Object3D, height: number, yaw = 0, footprint?: readonly [number, number]) {
  const model = clone(source);
  model.rotation.y += yaw;
  const box = new THREE.Box3().setFromObject(model, true);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const fixed = new THREE.Group();
  model.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
  fixed.add(model);
  const scalar = height / Math.max(.000001, size.y);
  if (footprint) fixed.scale.set(footprint[0] / Math.max(.000001, size.x), scalar, footprint[1] / Math.max(.000001, size.z));
  else fixed.scale.setScalar(scalar);
  return { fixed, model, size, box };
}

export function buildLivingScenery(data: CityData, assets: LivingAssets, compact: boolean, build: { value: number }, exterior: { value: number }) {
  const root = new THREE.Group();
  const { at, yaw } = streetCoordinates(data);
  const materials = new Set<THREE.Material>();
  const nearProps = new THREE.Group();
  const hills = new THREE.Group();
  root.add(hills, nearProps);
  const tracked: { name: string; node: THREE.Object3D }[] = [];
  function prep(object: THREE.Object3D, cast: boolean) {
    object.traverse(mesh => {
      if (!(mesh instanceof THREE.Mesh)) return;
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (materials.has(material)) continue;
        materials.add(material);
        if (material instanceof THREE.MeshStandardMaterial) {
          material.envMapIntensity = .72;
          if (material.map) material.map.anisotropy = compact ? 2 : 6;
        }
        dissolveMaterial(material, { build, dissolve: exterior, range: .55, city: true });
      }
    });
  }
  function place(id: LivingId, s: number, o: number, height: number, angle = 0, level = data.ground + .048,
    parent: THREE.Group = nearProps, footprint?: [number, number], cast = true) {
    const source = assets.get(id)!.scene;
    const { fixed, model } = fittedModel(source, height, angle, footprint);
    const [x, z] = at(s, o);
    fixed.position.set(x, level, z);
    fixed.rotation.y = yaw;
    fixed.name = 'Living city / ' + id;
    parent.add(fixed);
    prep(fixed, cast);
    return { fixed, model };
  }
  for (const parcel of livingBuildings) {
    const level = parcel.id === 'school' ? data.ground - 6.9 : data.ground - .13;
    const { fixed } = place(parcel.id, parcel.s, parcel.o, parcel.height, parcel.angle, level, hills,
      parcel.id === 'school' ? undefined : [parcel.width, parcel.depth], parcel.height < 110);
    tracked.push({ name: parcel.id, node: fixed });
  }
  const market = place('market', marketLocation.s, marketLocation.o, marketLocation.height, 2.24);
  const ramen = place('ramen', 24.3, 53.9, 3.05, Math.PI / 2, data.ground + .03);
  const vending = place('vending', vendingLocation.s, vendingLocation.o, vendingLocation.height, .8);
  for (const [name, node] of [['market', market.fixed], ['ramen', ramen.fixed], ['vending', vending.fixed]] as const) tracked.push({ name, node });
  place('vending-two', -17.9, 23.95, 1.87, Math.PI / 2);
  place('pole', ryukLocation.s, ryukLocation.o, ryukLocation.height, 0, data.ground + .045);
  const redMachine = place('nuka', foregroundVending.s, foregroundVending.o, 1.84, -.26, data.ground + .086);
  tracked.push({ name: 'path-vending', node: redMachine.fixed });
  place('menu', marketLocation.s + 1.25, marketLocation.o + 1.05, .96, Math.PI / 2);
  for (const [s, o] of [[-12.2, -1.1], [-10.8, 22.2], [-9.6, 35.2], [-9.6, 51.2], [-42, 110.7], [-71, 110.7], [-45, 133.6]]) {
    place('lantern', s, o, 4.9, o < 1 ? Math.PI : 0, data.ground + .06);
  }
  const slat = new THREE.BoxGeometry(1, 1, 1);
  const cedar = new THREE.MeshStandardMaterial({ color: '#886448', roughness: .83 });
  for (const [i, bench] of benchLocations.entries()) {
    const base = place('bench', bench.s, bench.o, .34, 0, data.ground + .04, nearProps, [.51, 1.43], true);
    base.fixed.rotation.y += bench.angle;
    tracked.push({ name: 'bench', node: base.fixed });
    const benchTop = new THREE.Group();
    nearProps.add(benchTop);
    benchTop.position.copy(base.fixed.position);
    benchTop.rotation.y = yaw + bench.angle;
    for (const [x, y, height, thickness] of [[-.15, .375, .07, .10], [0, .375, .07, .10], [.15, .375, .07, .10],
      [.19, .66, .10, .06], [.19, .82, .10, .06]]) {
      const board = new THREE.Mesh(slat, cedar);
      board.position.set(x, y, 0);
      board.scale.set(thickness, height, 1.51);
      benchTop.add(board);
    }
    for (const z of [-.63, .63]) {
      const upright = new THREE.Mesh(slat, cedar);
      upright.position.set(.19, .59, z);
      upright.scale.set(.055, .52, .055);
      benchTop.add(upright);
    }
    prep(benchTop, true);
    const near = i === 0 || i === 1;
    if (near) place('pole', bench.s + 1.54, bench.o + (i === 0 ? -1.55 : 1.12), 3.65, .26,
      data.ground + .03, nearProps, undefined, false);
  }
  const street = triangleSurface(data.roadTriangles);
  const mass = triangleSurface(data.vertices);
  const landscaped = (s: number, o: number) => {
    const [x, z] = at(s, o);
    return !street(x, z) && !mass(x, z);
  };
  for (const [i, [s, o]] of [[-40,-5.7],[-29,-6.2],[-16,-7.6],[19.5,70],[20,83],[23.9,53.9],
    [-32,110.2],[-54,110.4],[-78,109.9],[-27,136.4],[-52,134.7]].entries()) {
    if (landscaped(s, o)) place(i % 3 ? 'green-tree' : 'foliage-tree', s, o, 4.5 + seeded(i * 9) * 1.5,
      i * 1.1, data.ground + .015);
  }

  const lake = place('water', 50.5, 38.5, .014, 0, data.water[0][1] + .031, root, [28.95, 48.85], false);
  const lakeLevel = lake.fixed.position.y;
  lake.model.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue;
      material.envMapIntensity = .24;
      material.roughness = .7;
      material.metalness = .03;
      material.color.set('#275b59');
    }
  });
  const pavement = new THREE.MeshStandardMaterial({ color: '#8a8b80', roughness: .92 });
  const garden = new THREE.MeshStandardMaterial({ color: '#5b684a', roughness: .91 });
  const block = new THREE.BoxGeometry(1, 1, 1);
  function bed(s: number, o: number, depth: number, width: number, material: THREE.Material, level: number) {
    const position = at(s, o);
    const mesh = new THREE.Mesh(block, material);
    mesh.scale.set(width, .13, depth);
    mesh.rotation.y = yaw;
    mesh.position.set(position[0], level - .065, position[1]);
    nearProps.add(mesh);
    prep(mesh, false);
  }
  bed(totoroSite.s, totoroSite.o, 2.65, 2.8, garden, data.ground + .045);
  bed(foregroundVending.s, foregroundVending.o, foregroundVending.depth, foregroundVending.width, pavement, data.ground + .086);
  bed(schoolCampus.s, schoolCampus.o, schoolCampus.depth + 7, schoolCampus.width + 7, garden, data.ground - .075);
  // The model's scan includes its own lots. Only the shore approach and outer service lane are authored here.
  bed(82.7, schoolCampus.o, 14.5, 6, pavement, data.ground + .018);
  bed(84.6, schoolCampus.o, 3.2, 114, pavement, data.ground + .035);
  bed(schoolCampus.s + schoolCampus.depth / 2 + 8.6, schoolCampus.o, 9.4, schoolCampus.width + 22,
    pavement, data.ground - .085);
  for (const o of [109.9, 134.8]) for (const s of [-76,-65,-54,-43,-32,-21]) {
    if (!landscaped(s, o)) continue;
    bed(s, o, 10.9, 2.6, pavement, data.ground + .065);
    if (s % 3 === -1) place('vending-two', s, o + (o < 120 ? -.4 : .4), 1.8, Math.PI / 2);
  }

  // Reserve the connector, path edges, tree trunks, benches and the lakeside perch.
  const splay = [
    (s: number, o: number) => s > 13.55 && s < 15.62 && o > 29.8 && o < 52.6,
    (s: number, o: number) => s > 22.0 && s < 25.48 && o > 24.75 && o < 52.1,
  ];
  const paving = triangleSurface(data.sidewalks.flatMap(([a, b, c, d]) => [...a, ...b, ...c, ...a, ...c, ...d]));
  const planting: { s: number; o: number; seed: number }[] = [];
  for (let i = 0; i < (compact ? 43 : 72); i++) {
    const s = i % 2 ? 13.83 + seeded(i * 19) * 1.62 : 22.12 + seeded(i * 17) * 3.25;
    const o = 25 + seeded(i * 13 + 71) * 27.8;
    if (!splay.some(mask => mask(s, o))) continue;
    if ([-.28, 0, .28].some(ds => [-.28, 0, .28].some(offset => paving(...at(s + ds, o + offset))))) continue;
    if (benchLocations.some(bench => Math.hypot(s - bench.s, o - bench.o) < 1.32) ||
      Math.hypot(s - ryukLocation.s, o - ryukLocation.o) < 1.2 ||
      Math.hypot(s - totoroSite.s, o - totoroSite.o) < 1.3 ||
      Math.hypot(s - foregroundVending.s, o - foregroundVending.o) < 1.24) continue;
    planting.push({ s, o, seed: i });
  }
  for (const id of ['grass', 'ferns', 'shrubs'] as const) {
    const selected = planting.filter(point => (point.seed % 11 < 7 ? 'grass' : point.seed % 2 === 0 ? 'ferns' : 'shrubs') === id);
    const example = fittedModel(assets.get(id)!.scene, 1).fixed;
    example.updateMatrixWorld(true);
    example.traverse(object => {
      if (!(object instanceof THREE.Mesh) || object instanceof THREE.SkinnedMesh) return;
      const instances = new THREE.InstancedMesh(object.geometry, object.material, selected.length);
      const item = new THREE.Object3D();
      selected.forEach(({ s, o, seed }, index) => {
        const [x, z] = at(s, o);
        const height = id === 'grass' ? .18 + seeded(seed + 395) * .12 : .21 + seeded(seed + 216) * .17;
        item.position.set(x, data.ground + .047, z);
        item.scale.setScalar(height);
        item.rotation.y = seeded(seed + 3) * Math.PI * 2;
        item.updateMatrix();
        instances.setMatrixAt(index, item.matrix.clone().multiply(object.matrixWorld));
      });
      nearProps.add(instances);
      prep(instances, false);
    });
  }

  const creature = (id: 'wyvern' | 'rathalos', anchor: typeof districtRoof[keyof typeof districtRoof], flying = false) => {
    const source = assets.get(id)!;
    const first = new THREE.Box3().setFromObject(source.scene, true).getSize(new THREE.Vector3());
    const ratio = first.y / first.x;
    const { fixed, model } = place(id, anchor.s, anchor.o, ratio * anchor.width, 0, anchor.level,
      hills, undefined, false);
    fixed.rotation.y = yaw + anchor.yaw;
    const mixer = new THREE.AnimationMixer(model);
    const clip = flying ? undefined : AnimationClip.findByName(source.animations, 'Idle');
    const action = clip ? mixer.clipAction(clip).setLoop(LoopRepeat, Infinity).play() : undefined;
    if (action) action.paused = true;
    return { fixed, model, mixer, action, heightScale: fixed.scale.y };
  };
  const perched = creature('wyvern', districtRoof.wyvern);
  const rathalos = creature('rathalos', districtRoof.rathalos);
  const flyer = creature('wyvern', {
    s: flight.station + flight.turnRadius, o: flight.near, level: data.ground + flight.altitude, width: 9.8, yaw: Math.PI / 2,
  }, true);
  const bindForward = new THREE.Vector3(0, 0, 1).applyQuaternion(flyer.fixed.getWorldQuaternion(new THREE.Quaternion()));
  const wings = ['Bip001_L_UpperArm_027_36', 'Bip001_R_UpperArm_048_57'].flatMap((name, i) => {
    const shoulder = flyer.model.getObjectByName(name);
    if (!shoulder) return [];
    const axis = bindForward.clone().applyQuaternion(shoulder.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
    return [{ shoulder, axis, sign: i ? -1 : 1, rest: shoulder.quaternion.clone() }];
  });
  const flap = new THREE.Quaternion();
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 32;
  const shadowContext = shadowCanvas.getContext('2d')!;
  const penumbra = shadowContext.createRadialGradient(16, 16, 2, 16, 16, 16);
  penumbra.addColorStop(0, '#17161d83');
  penumbra.addColorStop(1, '#17161d00');
  shadowContext.fillStyle = penumbra;
  shadowContext.fillRect(0, 0, 32, 32);
  const shadowMaterial = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false,
  });
  const roofShadows = [perched, rathalos].map(({ fixed }) => {
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.5), shadowMaterial);
    shadow.position.copy(fixed.position);
    shadow.position.y -= .004;
    shadow.rotation.x = -Math.PI / 2;
    hills.add(shadow);
    return shadow;
  });
  dissolveMaterial(shadowMaterial, { build, dissolve: exterior, range: .55, city: true });
  tracked.push({ name: 'roof-wyvern', node: perched.fixed }, { name: 'rathalos', node: rathalos.fixed }, { name: 'flying-wyvern', node: flyer.fixed });

  let flightStart: number | undefined;
  function update(progress: number, clock: number) {
    lake.fixed.visible = progress >= .47 && progress < .735 && (compact || progress < .53 || progress >= .717);
    lake.fixed.position.y = lakeLevel + Math.sin(clock * 1.21) * .004;
    nearProps.visible = progress > .13 && progress < .779;
    const roof = progress < .39;
    perched.fixed.visible = rathalos.fixed.visible = roof;
    for (const shadow of roofShadows) shadow.visible = roof;
    if (roof) rathalos.fixed.scale.y = rathalos.heightScale * (1 + .008 * Math.sin(clock * 1.6));
    if (roof && perched.action) {
      perched.action.time = clock % perched.action.getClip().duration;
      perched.mixer.update(0);
    }
    const onFlight = progress >= flight.enter;
    if (!onFlight) flightStart = undefined;
    else flightStart ??= clock;
    flyer.fixed.visible = onFlight;
    if (!onFlight) return;
    const pose = flightPose((clock - (flightStart ?? clock)) * flight.metresPerSecond +
      beat(progress, flight.enter, .48) * 13);
    const [x, z] = at(pose.s, pose.o);
    const wingPhase = clock * flight.wingbeatHz * Math.PI * 2;
    const stroke = .71 * Math.sin(wingPhase) + .10 * Math.sin(2 * wingPhase);
    flyer.fixed.position.set(x, data.ground + flight.altitude + .26 * Math.sin(wingPhase - .4), z);
    flyer.fixed.rotation.set(-.032 + .028 * Math.cos(wingPhase), yaw + pose.heading, pose.bank);
    for (const wing of wings) {
      wing.shoulder.quaternion.copy(wing.rest).multiply(flap.setFromAxisAngle(wing.axis, stroke * wing.sign));
    }
  }
  const projected = new THREE.Vector3();
  return { root, update,
    diagnostics(camera: THREE.Camera) { return tracked.map(({ name, node }) => {
      node.getWorldPosition(projected);
      projected.y += name === 'school' ? 4 : name === 'market' ? 1.45 : .7;
      const location = node.position.toArray();
      projected.project(camera);
      const wingAngles = name === 'flying-wyvern' && node.visible
        ? wings.map(wing => wing.shoulder.quaternion.angleTo(wing.rest)) : undefined;
      return { name, location, wingAngles, yaw: node.rotation.y, x: projected.x, y: projected.y, visible: root.visible && node.visible && node.parent!.visible && projected.z > -1 && projected.z < 1 &&
        Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1 };
    }); },
    dispose() { for (const actor of [perched, rathalos, flyer]) {
      actor.mixer.stopAllAction();
      actor.mixer.uncacheRoot(actor.mixer.getRoot());
    } },
  };
}
