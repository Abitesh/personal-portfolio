import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { assetsOrigin, beat, seeded, type CityData } from './cinematic';
import { architecturalFacade, buildDistricts, cityTexture } from './city-districts';
import { buildStreetDetail } from './city-street-detail';
import { inReplacedMass, secondaryParking } from './living-layout';
import { crossingTrafficClock } from './living-crossings';
import type { LivingAssets } from './living-assets';
import { makeTraffic } from './city-traffic';
import { reviewAsset, withReviewObjectURL } from './review-asset-cache';
import { streetCoordinates } from './city-streets';
import { disposeScene } from './scene-resources';
import type { Vec3 } from './timeline';

type Quality = 'compact' | 'full';
type Maps = { base: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture };

function surface(maps: Maps, tile: number, strength: number) {
  const { base, normal, rough } = maps;
  for (const texture of [base, normal, rough]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.setScalar(1 / tile);
  }
  base.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: base, normalMap: normal, normalScale: new THREE.Vector2(strength, strength),
    roughnessMap: rough, roughness: 1, side: THREE.DoubleSide,
  });
}

function triangles(vertices: number[], material: THREE.Material, normals?: number[], walls?: { bays: number; floors: number }) {
  const geometry = new THREE.BufferGeometry();
  // The map and scenic quads can arrive with opposite XZ winding. Pair the
  // supplied upward normals with front-facing triangles so PBR never sees
  // a downward normal while looking at the ground or water from above.
  if (!normals) {
    vertices = [...vertices];
    for (let i = 0; i < vertices.length; i += 9) {
      const ax = vertices[i + 3] - vertices[i], az = vertices[i + 5] - vertices[i + 2];
      const bx = vertices[i + 6] - vertices[i], bz = vertices[i + 8] - vertices[i + 2];
      if (az * bx - ax * bz >= 0) continue;
      for (let axis = 0; axis < 3; axis++) {
        [vertices[i + 3 + axis], vertices[i + 6 + axis]] =
          [vertices[i + 6 + axis], vertices[i + 3 + axis]];
      }
    }
  }
  const normal = normals ?? Array.from({ length: vertices.length }, (_, i) => i % 3 === 1 ? 1 : 0);
  const uv: number[] = [];
  for (let i = 0; i < vertices.length; i += 3) {
    const [x, y, z] = vertices.slice(i, i + 3);
    if (walls) uv.push((Math.abs(normal[i]) > Math.abs(normal[i + 2]) ? z : x) / (4 * walls.bays), (y - 3.45) / (4 * walls.floors));
    else uv.push(x, z);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

function quad(points: Vec3[], material: THREE.Material) {
  const [a, b, c, d] = points;
  return triangles([...a, ...b, ...c, ...a, ...c, ...d], material);
}

function paintedTexture(paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  paint(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function asphaltGrain() {
  return cityTexture(512, ctx => {
    const image = ctx.createImageData(512, 512);
    for (let i = 0; i < 512 * 512; i++) {
      const x = i % 512, y = Math.floor(i / 512);
      const noise = ((Math.imul(i ^ (i >>> 7), 1597334677) >>> 23) & 255) / 255;
      const patch = Math.sin(x * Math.PI / 128 + Math.cos(y * Math.PI / 128)) *
        Math.sin(y * Math.PI / 64 - Math.cos(x * Math.PI / 256));
      const level = 66 + 27 * noise + 5 * patch;
      const offset = i * 4;
      image.data.set([level, level + 1, level, 255], offset);
    }
    ctx.putImageData(image, 0, 0);
  });
}

function waterTexture() {
  const normal = paintedTexture(ctx => {
    const pixels = ctx.createImageData(128, 128);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const i = (y * 128 + x) * 4;
        pixels.data[i] = 128 + 32 * Math.sin((x + y * .5) * Math.PI / 16);
        pixels.data[i + 1] = 128 + 26 * Math.sin((y - x * .5) * Math.PI / 16);
        pixels.data[i + 2] = 248;
        pixels.data[i + 3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
  });
  normal.repeat.setScalar(.55);
  return normal;
}

function placeModel(source: THREE.Group, size: number, vehicle: boolean) {
  const model = source.clone(true);
  const raw = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
  if (!Number.isFinite(raw.length()) || raw.y <= 0 || Math.max(raw.x, raw.z) <= 0) {
    throw new Error('Invalid city model dimensions');
  }
  if (vehicle && raw.x > raw.z) model.rotateY(Math.PI / 2);
  const box = new THREE.Box3().setFromObject(model, true);
  const center = box.getCenter(new THREE.Vector3());
  model.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
  model.traverse(object => {
    if (object instanceof THREE.Mesh) object.castShadow = object.receiveShadow = true;
  });
  const pivot = new THREE.Group();
  pivot.scale.setScalar(size / (vehicle ? Math.max(raw.x, raw.z) : raw.y));
  pivot.add(model);
  return pivot;
}

let payload: Promise<CityData> | undefined;
function scenePayload() {
  payload ??= reviewAsset('/scene.json')
    .then(blob => blob.text())
    .then(text => JSON.parse(text) as CityData)
    .catch(error => { payload = undefined; throw error; });
  return payload;
}

export async function loadDetailedEnvironment(renderer: THREE.WebGLRenderer, quality: Quality, signal: AbortSignal,
  livingJob?: Promise<LivingAssets | undefined>) {
  const data = await scenePayload();
  signal.throwIfAborted();
  if (data.keys.length !== 16 || data.trees.length !== 15 || data.cars.length !== 6) {
    throw new Error('The city payload differs from the approved layout.');
  }

  const compact = quality === 'compact';
  const root = new THREE.Group();
  const hdrLoader = new HDRLoader();
  const textureLoader = new THREE.TextureLoader();
  const ktx = new KTX2Loader().setTranscoderPath(assetsOrigin + '/decoders/basis/').detectSupport(renderer);
  const draco = new DRACOLoader().setDecoderPath(assetsOrigin + '/decoders/draco/gltf/');
  const gltf = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(draco);
  const textures = new Set<THREE.Texture>();
  const models = new Map<string, THREE.Group>();
  const ids = ['sakura-medium', 'taxi', 'supercar-medium', 'sakura', 'supercar'];
  const daytime = new THREE.Color('#b6cad7');
  const url = (key: string) => data.materialURLs[key];
  let environment: THREE.WebGLRenderTarget | undefined;
  let reflection: Reflector | undefined;

  function dispose() {
    ktx.dispose();
    draco.dispose();
    reflection?.dispose();
    reflection?.removeFromParent();
    reflection?.geometry.dispose();
    disposeScene(root, textures);
    for (const texture of textures) texture.dispose();
    environment?.dispose();
  }

  async function readMaps(name: string, diffuse?: THREE.Texture): Promise<Maps> {
    const jobs = ['base', 'normal', 'rough'].map(async suffix => {
      if (suffix === 'base' && diffuse) return diffuse;
      const texture = await withReviewObjectURL(url(name + '-' + suffix), path => textureLoader.loadAsync(path));
      textures.add(texture);
      texture.anisotropy = Math.min(compact ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
      return texture;
    });
    const [base, normal, rough] = await complete(jobs);
    return { base, normal, rough };
  }
  // Wait for sibling work on a failed request so every completed resource can be released.
  async function complete<T>(jobs: Promise<T>[]): Promise<T[]> {
    return (await Promise.allSettled(jobs)).map(result => {
      if (result.status === 'rejected') throw result.reason;
      return result.value;
    });
  }

  try {
    const grain = asphaltGrain();
    textures.add(grain);
    const hdrJob = withReviewObjectURL(url('sky-hdri'), path => hdrLoader.loadAsync(path)).then(hdr => {
      textures.add(hdr);
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      return hdr;
    });
    const modelsJob = complete(ids.slice(0, compact ? 3 : 5).map(async id => {
      const buffer = await (await reviewAsset('/assets/' + id + '.glb')).arrayBuffer();
      signal.throwIfAborted();
      const result = await gltf.parseAsync(buffer, assetsOrigin + '/assets/');
      models.set(id, result.scene);
    }));
    const [hdrResult, materialResult, modelResult, livingResult] = await Promise.allSettled([
      hdrJob, complete([readMaps('asphalt', grain), readMaps('pavement'), readMaps('grass')]), modelsJob, livingJob,
    ] as const);
    if (hdrResult.status === 'rejected') throw hdrResult.reason;
    if (materialResult.status === 'rejected') throw materialResult.reason;
    if (modelResult.status === 'rejected') throw modelResult.reason;
    const living = livingResult.status === 'fulfilled' && livingResult.value;
    if (living) daytime.set('#bdcad2');
    const hdr = hdrResult.value;
    const groundMaps = materialResult.value;
    signal.throwIfAborted();
    const pmrem = new THREE.PMREMGenerator(renderer);
    try {
      environment = pmrem.fromEquirectangular(hdr);
    } finally {
      pmrem.dispose();
    }

    const [asphalt, sidewalk, verge] = groundMaps;
    const shade = surface(asphalt, 1.45, .055);
    shade.roughness = .87;
    const paving = surface(sidewalk, 2.4, .25);
    const grass = surface(verge, 2.35, .35);
    grass.color.set(0x9c9e76);
    const ground = data.ground;
    const extent = 1740;
    const bed = ground - .44;
    const base = new THREE.MeshStandardMaterial({ color: 0x697064, roughness: .97, side: THREE.DoubleSide });
    root.add(quad([[-extent, bed, -extent], [-extent, bed, extent], [extent, bed, extent], [extent, bed, -extent]], base));
    const roads = triangles(data.roadTriangles, shade);
    root.add(roads);
    data.sidewalks.forEach(points => root.add(quad(points, paving)));
    data.grass.forEach(points => root.add(quad(points, grass)));

    const facades = [0, 1, 2, 3].map(architecturalFacade);
    const districts = buildDistricts(data, compact, facades, !!living);
    const street = buildStreetDetail(data, compact, !!living);
    root.add(districts.root, street.root);

    // Keep the surveyed vertices and skip the single replaced tower footprint.
    const { local, at, yaw } = streetCoordinates(data);
    const walls = facades.map(() => ({ v: [] as number[], n: [] as number[] }));
    const roof = { v: [] as number[], n: [] as number[] };
    for (let i = 0; i < data.vertices.length; i += 9) {
      const x = data.vertices[i];
      const z = data.vertices[i + 2];
      if (living) {
        const [s, o] = local(x, z);
        if (inReplacedMass(s, o, data.vertices[i + 1], i)) continue;
      }
      const type = Math.abs(Math.round(x * .023 + z * .035)) % walls.length;
      const bucket = Math.abs(data.normals[i + 1]) > .7 ? roof : walls[type];
      bucket.v.push(...data.vertices.slice(i, i + 9));
      bucket.n.push(...data.normals.slice(i, i + 9));
    }
    for (const [i, wall] of walls.entries()) {
      const style = facades[i];
      style.material.side = THREE.DoubleSide;
      const mesh = triangles(wall.v, style.material, wall.n, style);
      mesh.castShadow = true;
      root.add(mesh);
    }
    const roofs = triangles(roof.v, new THREE.MeshStandardMaterial({
      color: 0x817e75, roughness: .9, side: THREE.DoubleSide,
      map: cityTexture(128, ctx => {
        ctx.fillStyle = '#aba69a'; ctx.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 2200; i++) {
          ctx.fillStyle = i % 2 ? '#ffffff28' : '#42392e22';
          ctx.fillRect(seeded(i + 12) * 128, seeded(i + 182) * 128, 1.4, 1.4);
        }
        ctx.fillStyle = '#696759';
        ctx.fillRect(0, 0, 128, .72); ctx.fillRect(0, 0, .72, 128);
      }),
    }), roof.n);
    (roofs.material as THREE.MeshStandardMaterial).map!.repeat.setScalar(.25);
    roofs.castShadow = true;
    root.add(roofs);

    const concrete = new THREE.MeshStandardMaterial({ color: 0xbec0b8, roughness: .91 });
    const curb = new THREE.BoxGeometry(1, .075, .11);
    const addCurb = (a: Vec3, b: Vec3) => {
      const edge = new THREE.Mesh(curb, concrete);
      edge.position.set((a[0] + b[0]) / 2, a[1] - .013, (a[2] + b[2]) / 2);
      edge.rotation.y = -Math.atan2(b[2] - a[2], b[0] - a[0]);
      edge.scale.x = Math.hypot(b[0] - a[0], b[2] - a[2]);
      edge.receiveShadow = true;
      root.add(edge);
    };
    for (const q of data.sidewalks) {
      addCurb(q[0], q[1]);
      addCurb(q[2], q[3]);
    }
    const item = new THREE.Object3D();
    const shore = data.water.map(([x, y, z]) => [x, y + .034, z] as Vec3);
    shore.forEach((p, i) => addCurb(p, shore[(i + 1) % 4]));
    const waterPoints = data.water.map(([x, y, z]) => [x, y + .015, z] as Vec3);

    const ripples = waterTexture();
    const water = quad(waterPoints, new THREE.MeshStandardMaterial({
      color: 0x386567, metalness: .25, roughness: .46, envMapIntensity: .36, normalMap: ripples,
      normalScale: new THREE.Vector2(.37, .31), side: THREE.DoubleSide,
    }));
    root.add(water);
    // A bounded reflection pass is used only at path height on the full tier.
    if (!compact) {
      const stock = (Reflector as typeof Reflector & {
        ReflectorShader: Pick<THREE.ShaderMaterial, 'uniforms' | 'vertexShader' | 'fragmentShader'>;
      }).ReflectorShader;
      const [a, b, c] = waterPoints;
      const width = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const length = Math.hypot(c[0] - b[0], c[2] - b[2]);
      const shader = {
        ...stock,
        uniforms: { ...stock.uniforms, seconds: { value: 0 } },
        fragmentShader: stock.fragmentShader
          .replace('uniform vec3 color;', 'uniform vec3 color; uniform float seconds;')
          .replace('texture2DProj( tDiffuse, vUv )',
            'texture2DProj(tDiffuse, vUv + vec4(vec2(sin(vUv.y*2.4 + seconds), cos(vUv.x*2.7 - seconds))*0.0028*vUv.w, 0., 0.))')
          .replace('blendOverlay( base.rgb, color )', living
            ? 'mix(color, base.rgb, .26 + .18 * smoothstep(.05, .56, abs(vUv.y / vUv.w - .45)))'
            : 'mix(color, base.rgb, .38)'),
      };
      reflection = new Reflector(new THREE.PlaneGeometry(width, length), {
        textureWidth: 448, textureHeight: 256, multisample: 0,
        color: 0x537772, clipBias: .006, shader,
      });
      reflection.position.set((a[0] + c[0]) / 2, a[1] + .004, (a[2] + c[2]) / 2);
      reflection.rotation.set(-Math.PI / 2, 0, -Math.atan2(b[2] - a[2], b[0] - a[0]));
      reflection.visible = false;
      root.add(reflection);
    }

    const lods: { full?: THREE.Group; medium: THREE.Group; distance: number; max: number; tree: boolean; index: number }[] = [];
    function addModel(id: string, position: Vec3, angle: number, size: number, vehicle = false) {
      const medium = placeModel(models.get(id === 'taxi' ? id : id + '-medium')!, size, vehicle);
      medium.position.set(...position);
      medium.rotation.y = angle;
      root.add(medium);
      const high = id === 'taxi' ? undefined : models.get(id);
      const full = high && placeModel(high, size, vehicle);
      if (full) {
        full.position.copy(medium.position);
        full.rotation.copy(medium.rotation);
        full.visible = false;
        root.add(full);
      }
      lods.push({ full, medium, distance: vehicle ? 38 : 26, max: vehicle ? 183 : 135,
        tree: !vehicle, index: lods.length });
      return { medium, full };
    }
    for (const id of ['sakura-medium', 'sakura']) {
      models.get(id)?.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (!(material instanceof THREE.MeshStandardMaterial)) continue;
          if (material.map) material.map.anisotropy = Math.min(compact ? 2 : 8, renderer.capabilities.getMaxAnisotropy());
          if (material.alphaTest > 0) {
            material.alphaTest = Math.max(material.alphaTest, .53);
            material.roughness = .82;
          }
        }
      });
    }
    const farCanopies = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: 0xf1c6d5, roughness: .88 }), data.trees.length * 3);
    const bloomColor = new THREE.Color();
    data.trees.forEach((position, i) => {
      const [s, o] = local(position[0], position[2]);
      // The original cards are very broad in the two rows adjoining the path.
      // Keep their height and anchor while narrowing the near-portrait canopy.
      const portraitRow = s > 10 && o >= 30 && o <= 46;
      const tree = addModel('sakura', position, seeded(i) * Math.PI * 2, 5.8 + seeded(i + 4) * .43);
      if (portraitRow) {
        for (const model of [tree.medium, tree.full]) {
          if (!model) continue;
          model.scale.x *= .73;
          model.scale.z *= .73;
        }
      }
      for (let j = 0; j < 3; j++) {
        item.position.set(position[0] + Math.cos(i + j * 2.4) * .9, position[1] + 4.2 + j * .36,
          position[2] + Math.sin(i + j * 2.4) * .9);
        item.rotation.set(0, j + i, 0);
        item.scale.set(1.15 + seeded(i + j) * .45, .76, 1.35);
        item.updateMatrix();
        farCanopies.setMatrixAt(i * 3 + j, item.matrix);
        farCanopies.setColorAt(i * 3 + j, bloomColor.setScalar(.73 + .32 * seeded(i * 9 + j)));
      }
    });
    root.add(farCanopies);
    data.cars.forEach(car => {
      const taxi = car.kind === 'taxi';
      addModel(taxi ? 'taxi' : 'supercar', car.position, Math.atan2(car.heading[0], car.heading[2]),
        taxi ? 4.5 : 4.55, true);
    });

    const parked = living ? secondaryParking.map(car => {
      const [x, z] = at(car.s, car.o);
      const position: Vec3 = [x, ground + .018, z];
      const heading: Vec3 = [Math.sin(yaw + car.heading), 0, Math.cos(yaw + car.heading)];
      addModel(car.id, position, yaw + car.heading, 4.5, true);
      return { position, heading };
    }) : [];

    item.scale.setScalar(1);
    const contactMap = paintedTexture(ctx => {
      const gradient = ctx.createRadialGradient(64, 64, 3, 64, 64, 62);
      gradient.addColorStop(0, '#20242d99');
      gradient.addColorStop(1, '#20242d00');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
    });
    const parkedCars = [...data.cars, ...parked];
    const contact = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: contactMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    }), parkedCars.length + data.trees.length);
    [...parkedCars.map(car => car.position), ...data.trees].forEach((position, i) => {
      const car = parkedCars[i];
      item.position.set(position[0], position[1] + .018, position[2]);
      item.rotation.set(-Math.PI / 2, 0, car ? -Math.atan2(car.heading[0], car.heading[2]) : 0);
      item.scale.set(car ? 2.5 : 2, car ? 5.2 : 2, 1);
      item.updateMatrix();
      contact.setMatrixAt(i, item.matrix);
    });
    root.add(contact);
    item.scale.setScalar(1);

    const traffic = makeTraffic(data, () => placeModel(models.get('taxi')!, 4.5, true));
    root.add(traffic.root);

    const petalCount = compact ? 64 : 160;
    const petals = new THREE.InstancedMesh(new THREE.CircleGeometry(.02, 6), new THREE.MeshStandardMaterial({
      color: 0xf7cbdc, side: THREE.DoubleSide, roughness: .8,
    }), petalCount);
    petals.frustumCulled = false;
    root.add(petals);
    const sun = new THREE.DirectionalLight(living ? 0xffe5c9 : 0xfff5e8, 2.25);
    sun.shadow.mapSize.set(compact ? 512 : 1536, compact ? 512 : 1536);
    sun.shadow.normalBias = .028;
    sun.shadow.bias = -.00015;
    const ambient = new THREE.HemisphereLight(0xe2efff, 0xa9a899, .81);

    const sunlight = new THREE.Vector3(-83, living ? 69 : 102, 73);
    function update(camera: THREE.PerspectiveCamera, target: Vec3, progress: number, time: number, seconds: number) {
      const daylight = 1 - beat(progress, .72, .79);
      sun.intensity = (living ? 2.5 : 2.25) * daylight;
      sun.castShadow = progress >= .11 && progress < .749;
      ambient.intensity = .81 * daylight;
      if (progress >= .81) return;
      street.update(time, seconds);
      traffic.root.visible = time >= .11;
      if (traffic.root.visible) {
        traffic.update(living && traffic.lapSeconds ? crossingTrafficClock(seconds, traffic.lapSeconds) : seconds, living ? camera : undefined);
      }
      const span = time < .03 ? 310 : time < .19 ? 128 : 32;
      sun.target.position.set(target[0], ground, target[2]);
      sun.position.copy(sun.target.position).add(sunlight);
      const shadow = sun.shadow.camera;
      Object.assign(shadow, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 450 });
      shadow.updateProjectionMatrix();
      farCanopies.visible = camera.position.y > ground + 125;
      for (const lod of lods) {
        const squared = camera.position.distanceToSquared(lod.medium.position);
        const threshold = lod.distance * (lod.full?.visible ? 1.1 : .92);
        const near = !!lod.full && squared < threshold ** 2;
        if (lod.full) lod.full.visible = near;
        const nearCamera = living && !lod.tree && squared < 3.7 ** 2;
        if (lod.full && nearCamera) lod.full.visible = false;
        lod.medium.visible = !near && !nearCamera && (lod.tree ? !farCanopies.visible : squared < lod.max ** 2);
        if (lod.tree && time >= .29) {
          const tilt = Math.sin(seconds * .8 + lod.index * 1.7) * .004;
          lod.medium.rotation.z = tilt;
          if (lod.full) lod.full.rotation.z = tilt;
        }
      }
      const movingPetals = progress >= .31 && progress < .751;
      petals.visible = movingPetals;
      if (movingPetals) {
        item.scale.setScalar(1);
        for (let i = 0; i < petalCount; i++) {
          const p = data.trees[i % data.trees.length], s = seconds * (.3 + seeded(i) * .3);
          item.position.set(p[0] + Math.sin(s + i) * .5 + (seeded(i + 33) - .5) * 4,
            ground + .15 + (1 - (seeded(i + 14) + s / 6) % 1) * 5.4,
            p[2] + Math.cos(s + i) * .4 + (seeded(i + 55) - .5) * 4);
          item.rotation.set(s + i, s * .7 + i, s * 1.3 + i);
          item.updateMatrix();
          petals.setMatrixAt(i, item.matrix);
        }
        petals.instanceMatrix.needsUpdate = true;
      }
      ripples.offset.set(seconds * .014, seconds * .009);
      if (reflection) {
        reflection.visible = progress >= .53 && progress < .717;
        water.visible = !reflection.visible;
        const material = reflection.material as THREE.ShaderMaterial;
        material.uniforms.seconds.value = seconds;
      }
    }

    return { root, data, hdr, districts, traffic, environment: environment.texture, daytime,
      lights: [sun, sun.target, ambient], update, dispose };
  } catch (error) {
    // Model definitions can exist even when scene construction never began.
    for (const model of models.values()) root.add(model);
    dispose();
    throw error;
  }
}
