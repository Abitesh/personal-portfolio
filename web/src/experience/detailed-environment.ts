import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { assetsOrigin, beat, lerp3, seeded, type CityData } from './cinematic';
import { disposeScene } from './scene-resources';
import type { Vec3 } from './timeline';

type Quality = 'compact' | 'full';
type Maps = { base: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture };

function surface(maps: Maps, tile: number) {
  const { base, normal, rough } = maps;
  for (const texture of [base, normal, rough]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.setScalar(1 / tile);
  }
  base.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: base, normalMap: normal, roughnessMap: rough, roughness: 1, side: THREE.DoubleSide,
  });
}

function triangles(vertices: number[], material: THREE.Material, normals?: number[], walls = false) {
  const geometry = new THREE.BufferGeometry();
  const normal = normals ?? Array.from({ length: vertices.length }, (_, i) => i % 3 === 1 ? 1 : 0);
  const uv: number[] = [];
  for (let i = 0; i < vertices.length; i += 3) {
    const [x, y, z] = vertices.slice(i, i + 3);
    if (walls) uv.push((Math.abs(normal[i]) > Math.abs(normal[i + 2]) ? z : x) / 3.4, y / 3.3);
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

function facade(kind: number) {
  const stone = ['#abb3b6', '#b2a99f', '#b9bfbd'][kind];
  const texture = paintedTexture(ctx => {
    ctx.fillStyle = stone;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#354653';
    ctx.fillRect(8, 8, 112, 109);
    const glass = ctx.createLinearGradient(0, 8, 0, 111);
    glass.addColorStop(0, '#a8c1cc');
    glass.addColorStop(.57, '#687f91');
    glass.addColorStop(1, '#435969');
    ctx.fillStyle = glass;
    ctx.fillRect(12, 12, 104, 98);
    ctx.fillStyle = '#d1d8db';
    ctx.fillRect(61, 11, 4, 100);
    ctx.fillStyle = '#878f92';
    ctx.fillRect(6, 114, 116, 4);
    ctx.fillStyle = '#f1ebe0';
    ctx.fillRect(3, 119, 122, 3);
    ctx.fillStyle = '#4e5b5d';
    ctx.fillRect(0, 126, 128, 2);
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: texture, metalness: .12, roughness: .48, side: THREE.DoubleSide });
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

export async function loadDetailedEnvironment(renderer: THREE.WebGLRenderer, quality: Quality, signal: AbortSignal) {
  const response = await fetch(assetsOrigin + '/scene.json', { signal });
  if (!response.ok) throw new Error('The validated city scene is unavailable.');
  const data: CityData = await response.json();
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
  const daytime = new THREE.Color('#dce8f1');
  const url = (key: string) => assetsOrigin + data.materialURLs[key];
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

  async function readMaps(name: string): Promise<Maps> {
    const jobs = ['base', 'normal', 'rough'].map(async suffix => {
      const texture = await textureLoader.loadAsync(url(name + '-' + suffix));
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
    const hdrJob = hdrLoader.loadAsync(url('sky-hdri')).then(hdr => {
      textures.add(hdr);
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      return hdr;
    });
    const modelsJob = complete(ids.slice(0, compact ? 3 : 5).map(async id => {
      const result = await gltf.loadAsync(assetsOrigin + '/assets/' + id + '.glb');
      models.set(id, result.scene);
    }));
    const [hdrResult, materialResult, modelResult] = await Promise.allSettled([
      hdrJob, complete(['asphalt', 'pavement', 'grass'].map(readMaps)), modelsJob,
    ] as const);
    if (hdrResult.status === 'rejected') throw hdrResult.reason;
    if (materialResult.status === 'rejected') throw materialResult.reason;
    if (modelResult.status === 'rejected') throw modelResult.reason;
    const hdr = hdrResult.value;
    const groundMaps = materialResult.value;
    signal.throwIfAborted();
    const pmrem = new THREE.PMREMGenerator(renderer);
    try {
      environment = pmrem.fromEquirectangular(hdr);
    } finally {
      pmrem.dispose();
    }

    const shade = surface(groundMaps[0], 3);
    const paving = surface(groundMaps[1], 1.8);
    const grass = surface(groundMaps[2], 2);
    const ground = data.ground;
    const [west, east, north, south] = data.bounds;
    const base = new THREE.MeshStandardMaterial({ color: 0xaeb6a8, roughness: 1, side: THREE.DoubleSide });
    root.add(quad([[west, ground, north], [west, ground, south], [east, ground, south], [east, ground, north]], base));
    root.add(triangles(data.roadTriangles, shade));
    data.sidewalks.forEach(points => root.add(quad(points, paving)));
    data.grass.forEach(points => root.add(quad(points, grass)));

    // Subdivide by material without changing a single PLATEAU vertex.
    const walls = [0, 1, 2].map(() => ({ v: [] as number[], n: [] as number[] }));
    const roof = { v: [] as number[], n: [] as number[] };
    for (let i = 0; i < data.vertices.length; i += 9) {
      const x = data.vertices[i];
      const z = data.vertices[i + 2];
      const type = Math.abs(Math.round(x * .023 + z * .035)) % walls.length;
      const bucket = Math.abs(data.normals[i + 1]) > .7 ? roof : walls[type];
      bucket.v.push(...data.vertices.slice(i, i + 9));
      bucket.n.push(...data.normals.slice(i, i + 9));
    }
    for (const [i, wall] of walls.entries()) {
      const mesh = triangles(wall.v, facade(i), wall.n, true);
      mesh.castShadow = true;
      root.add(mesh);
    }
    const roofs = triangles(roof.v, new THREE.MeshStandardMaterial({
      color: 0x8c999e, roughness: .83, side: THREE.DoubleSide,
    }), roof.n);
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
    const lineMaterial = new THREE.MeshStandardMaterial({ color: 0xebe9dd, roughness: .94 });
    const paint = new THREE.InstancedMesh(new THREE.BoxGeometry(.095, .004, 2), lineMaterial, 13);
    const item = new THREE.Object3D();
    // Inset from the two existing curb runs. Keep the junction and path entrance clear.
    data.sidewalks.slice(0, 3).forEach((points, road) => {
      const [a, b, farB] = points;
      const dx = b[0] - a[0], dz = b[2] - a[2], length = Math.hypot(dx, dz);
      const acrossX = farB[0] - b[0], acrossZ = farB[2] - b[2];
      const width = Math.hypot(acrossX, acrossZ);
      const count = road === 2 ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const t = (5 + i * 5.1) / length;
        item.position.set(a[0] + dx * t - acrossX / width * 2.8, ground + .016,
          a[2] + dz * t - acrossZ / width * 2.8);
        item.rotation.y = Math.atan2(dx, dz);
        item.updateMatrix();
        paint.setMatrixAt(road * 4 + i, item.matrix);
      }
    });
    paint.receiveShadow = true;
    root.add(paint);

    const ripples = waterTexture();
    const water = quad(data.water, new THREE.MeshStandardMaterial({
      color: 0x5e8b94, metalness: .59, roughness: .26, normalMap: ripples,
      normalScale: new THREE.Vector2(.25, .25), side: THREE.DoubleSide,
    }));
    root.add(water);
    // A bounded reflection pass is used only at path height on the full tier.
    if (!compact) {
      const stock = (Reflector as typeof Reflector & {
        ReflectorShader: Pick<THREE.ShaderMaterial, 'uniforms' | 'vertexShader' | 'fragmentShader'>;
      }).ReflectorShader;
      const [a, b, c] = data.water;
      const width = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const length = Math.hypot(c[0] - b[0], c[2] - b[2]);
      const shader = {
        ...stock,
        uniforms: { ...stock.uniforms, seconds: { value: 0 } },
        fragmentShader: stock.fragmentShader
          .replace('uniform vec3 color;', 'uniform vec3 color; uniform float seconds;')
          .replace('texture2DProj( tDiffuse, vUv )',
            'texture2DProj(tDiffuse, vUv + vec4(vec2(sin(vUv.y*2.4 + seconds), cos(vUv.x*2.7 - seconds))*0.0028*vUv.w, 0., 0.))')
          .replace('blendOverlay( base.rgb, color )', 'mix(color, base.rgb, .38)'),
      };
      reflection = new Reflector(new THREE.PlaneGeometry(width, length), {
        textureWidth: 384, textureHeight: 256, multisample: 0,
        color: 0x597e86, clipBias: .006, shader,
      });
      reflection.position.set((a[0] + c[0]) / 2, a[1] + .004, (a[2] + c[2]) / 2);
      reflection.rotation.set(-Math.PI / 2, 0, -Math.atan2(b[2] - a[2], b[0] - a[0]));
      reflection.visible = false;
      root.add(reflection);
    }

    const lods: { full: THREE.Group; medium: THREE.Group; distance: number }[] = [];
    function addModel(id: string, position: Vec3, angle: number, size: number, vehicle = false) {
      const medium = placeModel(models.get(id === 'taxi' ? id : id + '-medium')!, size, vehicle);
      medium.position.set(...position);
      medium.rotation.y = angle;
      root.add(medium);
      if (id === 'taxi' || !models.has(id)) return;
      const full = placeModel(models.get(id)!, size, vehicle);
      full.position.copy(medium.position);
      full.rotation.copy(medium.rotation);
      full.visible = false;
      root.add(full);
      lods.push({ full, medium, distance: vehicle ? 45 : 32 });
    }
    data.trees.forEach((position, i) =>
      addModel('sakura', position, seeded(i) * Math.PI * 2, 5.8 + seeded(i + 4) * .7));
    data.cars.forEach(car => {
      const taxi = car.kind === 'taxi';
      addModel(taxi ? 'taxi' : 'supercar', car.position, Math.atan2(car.heading[0], car.heading[2]),
        taxi ? 4.5 : 4.55, true);
    });

    const contactMap = paintedTexture(ctx => {
      const gradient = ctx.createRadialGradient(64, 64, 3, 64, 64, 62);
      gradient.addColorStop(0, '#20242d99');
      gradient.addColorStop(1, '#20242d00');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
    });
    const contact = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: contactMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    }), data.cars.length + data.trees.length);
    [...data.cars.map(car => car.position), ...data.trees].forEach((position, i) => {
      const car = data.cars[i];
      item.position.set(position[0], position[1] + .018, position[2]);
      item.rotation.set(-Math.PI / 2, 0, car ? -Math.atan2(car.heading[0], car.heading[2]) : 0);
      item.scale.set(car ? 2.5 : 2, car ? 5.2 : 2, 1);
      item.updateMatrix();
      contact.setMatrixAt(i, item.matrix);
    });
    root.add(contact);
    item.scale.setScalar(1);

    const blade = new THREE.PlaneGeometry(.042, .19).translate(0, .092, 0);
    const bladeCount = compact ? 640 : 2000;
    const blades = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({
      color: 0x748756, roughness: .93, side: THREE.DoubleSide,
    }), bladeCount);
    for (let i = 0; i < bladeCount; i++) {
      const q = data.grass[i % data.grass.length], a = seeded(i + 81), b = seeded(i + 171);
      item.position.set(...lerp3(lerp3(q[0], q[1], a), lerp3(q[3], q[2], a), b));
      item.position.y += .007;
      item.rotation.set(0, seeded(i + 15) * Math.PI * 2, seeded(i + 19) * .55 - .275);
      item.scale.setScalar(.6 + seeded(i + 6) * .75);
      item.updateMatrix();
      blades.setMatrixAt(i, item.matrix);
    }
    blades.receiveShadow = true;
    root.add(blades);

    const petalCount = compact ? 96 : 240;
    const petals = new THREE.InstancedMesh(new THREE.CircleGeometry(.035, 5), new THREE.MeshStandardMaterial({
      color: 0xf7cbdc, side: THREE.DoubleSide, roughness: .8,
    }), petalCount);
    petals.frustumCulled = false;
    root.add(petals);
    const sun = new THREE.DirectionalLight(0xfff4e3, 2.85);
    sun.shadow.mapSize.set(compact ? 512 : 1536, compact ? 512 : 1536);
    sun.shadow.normalBias = .028;
    sun.shadow.bias = -.00015;
    const ambient = new THREE.HemisphereLight(0xe5f1ff, 0xc3b9a7, 1.2);

    function update(camera: THREE.PerspectiveCamera, target: Vec3, progress: number, time: number, seconds: number) {
      const daylight = 1 - beat(progress, .735, .805);
      sun.intensity = 2.85 * daylight;
      sun.castShadow = progress >= .11 && progress < .749;
      ambient.intensity = 1.2 * daylight;
      if (progress >= .81) return;
      const span = time < .19 ? 220 : 32;
      sun.target.position.set(target[0], ground, target[2]);
      sun.position.copy(sun.target.position).add(new THREE.Vector3(-80, 135, 65));
      const shadow = sun.shadow.camera;
      Object.assign(shadow, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 450 });
      shadow.updateProjectionMatrix();
      for (const lod of lods) {
        const near = camera.position.distanceToSquared(lod.full.position) < lod.distance ** 2;
        lod.full.visible = near;
        lod.medium.visible = !near;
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
        reflection.visible = progress >= .52 && progress < .728;
        water.visible = !reflection.visible;
        const material = reflection.material as THREE.ShaderMaterial;
        material.uniforms.seconds.value = seconds;
      }
    }

    return { root, data, hdr, environment: environment.texture, daytime,
      lights: [sun, sun.target, ambient], update, dispose };
  } catch (error) {
    // Model definitions can exist even when scene construction never began.
    for (const model of models.values()) root.add(model);
    dispose();
    throw error;
  }
}
