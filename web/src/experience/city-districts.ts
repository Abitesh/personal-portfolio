import { onCampus, onLivingPlot } from './living-layout';
import * as THREE from 'three';
import { seeded, type CityData } from './cinematic';
import { streetCoordinates, triangleSurface, type Point } from './city-streets';

export function cityTexture(size: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

const styles = [
  { wall: '#778083', frame: '#4c555a', glass: '#58737e', roof: 0x747e7b, floors: 3.65, bays: 2.7 },
  { wall: '#b6a893', frame: '#817665', glass: '#586766', roof: 0x928575, floors: 3.3, bays: 3.4 },
  { wall: '#9d8980', frame: '#665e57', glass: '#606c71', roof: 0x7a6964, floors: 2.9, bays: 3.1 },
  { wall: '#a2a9a1', frame: '#6b746d', glass: '#506268', roof: 0x767c73, floors: 3.45, bays: 4.1 },
] as const;

export function architecturalFacade(family: number) {
  const style = styles[family];
  const texture = cityTexture(512, ctx => {
    const tile = 128;
    ctx.fillStyle = style.wall;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff12' : '#17202112';
      ctx.fillRect(seeded(i) * 512, seeded(i + 131) * 512, 2 + seeded(i + 41) * 7, 1.7);
    }
    for (let i = 0; i < 16; i++) {
      const x = (i % 4) * tile, y = Math.floor(i / 4) * tile;
      const inset = [5, 18, 22, 10][family], sill = [7, 20, 33, 12][family];
      const top = [7, 12, 16, 10][family];
      ctx.fillStyle = style.frame;
      ctx.fillRect(x + inset, y + top, tile - inset * 2, tile - sill - top);
      const gradient = ctx.createLinearGradient(x, y + top, x, y + tile - sill);
      gradient.addColorStop(0, style.glass);
      gradient.addColorStop(.49, seeded(i + 42) > .68 ? '#87908c' : '#647780');
      gradient.addColorStop(1, seeded(i + 5) > .72 ? '#5e5b52' : '#39494d');
      ctx.fillStyle = gradient;
      ctx.fillRect(x + inset + 3, y + top + 4, tile - (inset + 3) * 2, tile - sill - top - 8);
      if (family !== 1 || i % 3 !== 0) {
        ctx.fillStyle = style.frame;
        ctx.fillRect(x + 62, y + top, 4, tile - sill - top);
      }
      if (family === 2) {
        ctx.fillStyle = '#343b3b';
        for (let bar = 0; bar < 7; bar++) ctx.fillRect(x + 16 + bar * 15, y + 73, 2, 28);
        ctx.fillRect(x + 14, y + 73, 101, 3);
      }
      ctx.fillStyle = style.frame;
      ctx.fillRect(x, y + tile - 4, tile, 2);
      if (family === 3) ctx.fillRect(x + 1, y, 4, tile);
    }
  });
  return {
    material: new THREE.MeshStandardMaterial({ map: texture, roughness: family === 0 ? .43 : .71,
      metalness: family === 0 ? .24 : .05, envMapIntensity: family === 0 ? 1.12 : .53 }),
    ...style,
  };
}

export function buildDistricts(data: CityData, compact: boolean, facades: ReturnType<typeof architecturalFacade>[], living = false) {
  const root = new THREE.Group();
  const { at, local, yaw } = streetCoordinates(data);
  const height = data.ground;
  const pitch = 66;
  const road = triangleSurface(data.roadTriangles);
  const built = triangleSurface(data.vertices);
  const sectors = new Map<string, THREE.Group>();
  const points: number[] = [];
  const lines: number[] = [];
  const item = new THREE.Object3D();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const roofColors = facades.map(facade => new THREE.Color(facade.roof));
  const roof = new THREE.MeshStandardMaterial({ roughness: .91 });
  const infrastructure = new THREE.MeshStandardMaterial({ roughness: .94 });
  const asphalt = new THREE.Color('#535957');
  const pavement = new THREE.Color('#97928a');
  const garden = new THREE.Color('#687453');
  const mechanical = new THREE.Color('#a8aaa1');
  const radius = compact ? 15 : 18;
  const strata = new Map<string, {
    group: THREE.Group; matrix: THREE.Matrix4[]; colors: (THREE.Color | undefined)[];
    geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[]; detail: boolean;
  }>();
  const geometries = new Map<string, THREE.BoxGeometry>();
  const skins = facades.map(facade => [facade.material, facade.material, roof, roof, facade.material, facade.material]);
  const distance = (s: number, o: number) => Math.hypot(s + 8, o - 16);
  function batch(group: THREE.Group, id: string, geometry: THREE.BufferGeometry,
    material: THREE.Material | THREE.Material[], size: readonly [number, number, number],
    x: number, y: number, z: number, color?: THREE.Color, detail = false) {
    const key = group.id + ':' + id;
    let bucket = strata.get(key);
    if (!bucket) {
      bucket = { group, geometry, material, matrix: [], colors: [], detail };
      strata.set(key, bucket);
    }
    item.position.set(x, y, z);
    item.scale.set(...size);
    item.rotation.set(0, yaw, 0);
    item.updateMatrix();
    bucket.matrix.push(item.matrix.clone());
    bucket.colors.push(color);
  }
  function line(a: Point, ay: number, b: Point, by: number) {
    lines.push(a[0], ay, a[1], b[0], by, b[1]);
  }
  function sampleBuilding(s: number, o: number, w: number, d: number, h: number, seed: number) {
    const corners = [at(s - d / 2, o - w / 2), at(s + d / 2, o - w / 2),
      at(s + d / 2, o + w / 2), at(s - d / 2, o + w / 2)];
    for (let side = 0; side < 4; side++) {
      const a = corners[side], b = corners[(side + 1) % 4];
      line(a, height, b, height);
      line(a, height + h, b, height + h);
      line(a, height, a, height + h);
      for (let j = 0; j < (compact ? 3 : 6); j++) {
        const t = seeded(seed + side * 12 + j);
        points.push(THREE.MathUtils.lerp(a[0], b[0], t), height + seeded(seed + side * 8 + j + 12) * h,
          THREE.MathUtils.lerp(a[1], b[1], t));
      }
    }
  }
  function place(group: THREE.Group, s: number, o: number, w: number, d: number, h: number, family: number, seed: number) {
    const [x, z] = at(s, o);
    const style = facades[family];
    // UVs are shared by facade modules in whole bays and floors.
    const baysX = Math.max(1, Math.round(w / style.bays)), baysZ = Math.max(1, Math.round(d / style.bays));
    const floors = Math.max(1, Math.round(h / style.floors));
    const geometryKey = [baysX, baysZ, floors].join(':');
    let geometry = geometries.get(geometryKey);
    if (!geometry) {
      geometry = new THREE.BoxGeometry(1, 1, 1);
      const uv = geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) {
        const face = Math.floor(i / 4);
        if (face === 2 || face === 3) continue;
        uv.setXY(i, uv.getX(i) * (face < 2 ? baysZ : baysX) / 4, uv.getY(i) * floors / 4);
      }
      // Alternate faces have the same wall material, so only roof and wall submit separate draws.
      geometry.clearGroups();
      geometry.addGroup(0, 12, 0);
      geometry.addGroup(12, 12, 2);
      geometry.addGroup(24, 12, 0);
      geometries.set(geometryKey, geometry);
    }
    batch(group, 'wall' + family + ':' + geometryKey, geometry, skins[family], [w, h + .55, d], x, height + (h - .55) / 2, z);
    if (distance(s, o) < 470 || seed % 4 === 0) {
      batch(group, 'roof', box, roof, [w * 1.025, .42, d * 1.025], x, height + h, z, roofColors[family]);
      const [mx, mz] = at(s + d * .18, o - w * .15);
      const service = 1.2 + seeded(seed) * 2.1;
      batch(group, 'roof', box, roof, [w * .27, service, d * .32], mx, height + h + service / 2, mz, mechanical);
      if (distance(s, o) < 325 && seed % 3 === 0) {
        const [ax, az] = at(s - d * .22, o + w * .18);
        batch(group, 'roof', box, roof, [w * .39, .65, d * .28], ax, height + h + .36, az, roofColors[family]);
      }
    }
    if (distance(s, o) < 120) {
      batch(group, 'podium', box, infrastructure, [w + .65, .23, d + .6], x, height + 3.35, z, roofColors[family], true);
    }
    if (distance(s, o) < 830) sampleBuilding(s, o, w, d, h, seed);
  }

  let buildings = 0;
  for (let row = -radius; row <= radius; row++) {
    for (let col = -radius; col <= radius; col++) {
      const s = row * pitch + 30, o = col * pitch + 29;
      if (distance(s, o) > radius * pitch * 1.2) continue;
      const key = Math.floor(row / 4) + ',' + Math.floor(col / 4);
      let group = sectors.get(key);
      if (!group) { group = new THREE.Group(); sectors.set(key, group); root.add(group); }
      const i = (row + 41) * 97 + col + 41;
      const near = distance(s, o) < 320;
      const central = distance(s, o) < 102;
      const [x, z] = at(s, o);
      const park = i % 19 === 0 && !central;
      if (!central) {
        const [sx, sz] = at(s - pitch / 2, o);
        const [ox, oz] = at(s, o - pitch / 2);
        if (!road(sx, sz) && (!living || !onCampus(s - pitch / 2, o, 8.5, pitch))) batch(group, 'site', box, infrastructure, [pitch, .16, 8.5], sx, height - .205, sz, asphalt);
        if (!road(ox, oz) && (!living || !onCampus(s, o - pitch / 2, pitch - 8.5, 8.5))) batch(group, 'site', box, infrastructure, [8.5, .155, pitch - 8.5], ox, height - .208, oz, asphalt);
        if (!road(x, z) && (!living || !onCampus(s, o, pitch - 10, pitch - 10))) batch(group, 'site', box, infrastructure, [pitch - 10, .22, pitch - 10], x, height - .24, z, park ? garden : pavement);
        if (distance(s, o) < 710) {
          line(at(s - pitch / 2, o - pitch / 2), height - .11, at(s - pitch / 2, o + pitch / 2), height - .11);
          line(at(s - pitch / 2, o - pitch / 2), height - .11, at(s + pitch / 2, o - pitch / 2), height - .11);
          for (let p = 0; p < 9; p++) {
            const [px, pz] = at(s - pitch / 2, o - pitch / 2 + p * pitch / 9);
            points.push(px, height - .105, pz);
            const [qx, qz] = at(s - pitch / 2 + p * pitch / 9, o - pitch / 2);
            points.push(qx, height - .105, qz);
          }
        }
      }
      if (park) continue;
      const plots = near ? [-14, 14] : [-12, 12];
      for (let corner = 0; corner < (near ? 4 : 3); corner++) {
        const seed = i * 7 + corner;
        const ps = s + plots[corner >> 1] + (seeded(seed + 72) - .5) * 5.8;
        const po = o + plots[corner % 2] + (seeded(seed + 16) - .5) * 5.8;
        const size = seeded(seed);
        const family = seed % facades.length;
        const base = near ? 12 : 17;
        const w = base + Math.floor(size * 3) * 3, d = base + Math.floor(seeded(seed + 4) * 3) * 3;
        if (living && onLivingPlot(ps, po, d, w)) continue;
        // Surveyed buildings, mapped roadway and the fictional waterfront take precedence.
        if (distance(s, o) < 705 && [0, -1, 1].some(a => [0, -1, 1].some(b => {
          const [px, pz] = at(ps + a * (d / 2 + 3), po + b * (w / 2 + 3));
          return road(px, pz) || built(px, pz);
        }))) continue;
        const reaches = (s0: number, s1: number, o0: number, o1: number) =>
          ps + d / 2 > s0 && ps - d / 2 < s1 && po + w / 2 > o0 && po - w / 2 < o1;
        if (reaches(12.5, 78, 21, 56) || reaches(15, 39, -36.6, 22) || reaches(15, 36, 54.5, 103.5)) continue;
        const h = central ? 12 + Math.floor(size * 3) * 3
          : 9 + Math.floor(seeded(seed + 791) ** 2 * (distance(s, o) < 540 ? 17 : 14)) * 3;
        place(group, ps, po, w, d, h, family, seed);
        buildings++;
      }
    }
  }

  // A repeated landmark-free district edge gives the descent a continuous skyline.
  // Render distant facades as one vertex-coloured mass per sector, with richer roofs nearby.
  const simple = new THREE.MeshStandardMaterial({ roughness: .93, metalness: .04 });
  const unified = new Map<THREE.Group, { matrix: THREE.Matrix4[]; colors: THREE.Color[] }>();
  for (const bucket of strata.values()) {
    if (Array.isArray(bucket.material)) {
      const tint = new THREE.Color(facades.find(f => f.material === (bucket.material as THREE.Material[])[0])!.wall);
      const data = unified.get(bucket.group) ?? { matrix: [], colors: [] };
      data.matrix.push(...bucket.matrix);
      data.colors.push(...bucket.matrix.map((_, i) => tint.clone().multiplyScalar(.81 + seeded(i + bucket.matrix.length) * .24)));
      unified.set(bucket.group, data);
      // Detailed facade batches are installed below only for sectors close to the flight.
      continue;
    }
    const mesh = new THREE.InstancedMesh(bucket.geometry, bucket.material, bucket.matrix.length);
    bucket.matrix.forEach((matrix, i) => {
      mesh.setMatrixAt(i, matrix);
      if (bucket.colors[i]) mesh.setColorAt(i, bucket.colors[i]!);
    });
    mesh.receiveShadow = true;
    mesh.castShadow = bucket.detail;
    bucket.group.add(mesh);
  }
  for (const [group, volumes] of unified) {
    const nearby: number[] = [];
    const distant: number[] = [];
    for (const [i, matrix] of volumes.matrix.entries()) {
      const [s, o] = local(matrix.elements[12], matrix.elements[14]);
      (distance(s, o) < 240 ? nearby : distant).push(i);
    }
    if (distant.length) {
      const mesh = new THREE.InstancedMesh(box, simple, distant.length);
      distant.forEach((i, slot) => { mesh.setMatrixAt(slot, volumes.matrix[i]); mesh.setColorAt(slot, volumes.colors[i]); });
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    if (!nearby.length) continue;
    // Bake nearby walls by material per sector to keep district draw calls bounded.
    const walls = facades.map(() => ({ p: [] as number[], n: [] as number[], uv: [] as number[] }));
    const tops = { p: [] as number[], n: [] as number[], uv: [] as number[] };
    const p = new THREE.Vector3(), n = new THREE.Vector3();
    const normalMatrix = new THREE.Matrix3();
    for (const bucket of strata.values()) {
      if (bucket.group !== group || !Array.isArray(bucket.material)) continue;
      const family = facades.findIndex(f => f.material === (bucket.material as THREE.Material[])[0]);
      const position = bucket.geometry.attributes.position;
      const normal = bucket.geometry.attributes.normal;
      const uv = bucket.geometry.attributes.uv;
      const indices = bucket.geometry.index!;
      for (const matrix of bucket.matrix) {
        const [s, o] = local(matrix.elements[12], matrix.elements[14]);
        if (distance(s, o) >= 240) continue;
        normalMatrix.getNormalMatrix(matrix);
        for (let i = 0; i < indices.count; i++) {
          const index = indices.getX(i), data = i >= 12 && i < 24 ? tops : walls[family];
          p.fromBufferAttribute(position, index).applyMatrix4(matrix);
          n.fromBufferAttribute(normal, index).applyMatrix3(normalMatrix).normalize();
          data.p.push(p.x, p.y, p.z);
          data.n.push(n.x, n.y, n.z);
          data.uv.push(uv.getX(index), uv.getY(index));
        }
      }
    }
    [...walls, tops].forEach((data, family) => {
      if (!data.p.length) return;
      const geometry = new THREE.BufferGeometry()
        .setAttribute('position', new THREE.Float32BufferAttribute(data.p, 3))
        .setAttribute('normal', new THREE.Float32BufferAttribute(data.n, 3))
        .setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
      const mesh = new THREE.Mesh(geometry, facades[family]?.material ?? roof);
      mesh.receiveShadow = mesh.castShadow = true;
      group.add(mesh);
    });
  }
  for (const geometry of geometries.values()) geometry.dispose();
  return { root, points, lines, buildings };
}
