import * as THREE from 'three';
import { seeded, type CityData } from './cinematic';
import { cityTexture } from './city-districts';
import { streetCoordinates, triangleSurface } from './city-streets';

const pigment = {
  paint: 0xd0cdb9, curb: 0x8b8980, steel: 0x515954, dark: 0x313b3a,
  leaves: 0x838f69, bark: 0x6e5d4b, glass: 0x72898a, timber: 0x8f6b4e,
};
type Finish = keyof typeof pigment;
type Form = 'box' | 'pole' | 'foliage' | 'cover';
type Part = { matrix: THREE.Matrix4; color?: THREE.Color };

export function buildStreetDetail(data: CityData, compact: boolean, living = false) {
  const root = new THREE.Group();
  const { at, yaw } = streetCoordinates(data);
  const ground = data.ground;
  const land = triangleSurface(data.vertices);
  const roads = triangleSurface(data.roadTriangles);
  const occupied = (s: number, o: number) => land(...at(s, o));
  const item = new THREE.Object3D();
  const geometry = {
    box: new THREE.BoxGeometry(1, 1, 1),
    pole: new THREE.CylinderGeometry(.5, .66, 1, 9),
    foliage: new THREE.IcosahedronGeometry(.5, 2),
    cover: new THREE.CylinderGeometry(.5, .5, 1, 14),
  };
  const crowns = geometry.foliage.attributes.position;
  const crown = new THREE.Vector3();
  for (let i = 0; i < crowns.count; i++) {
    crown.fromBufferAttribute(crowns, i);
    const factor = .91 + Math.sin(crown.x * 42 + crown.y * 23) * Math.cos(crown.z * 36) * .15;
    crown.multiplyScalar(factor);
    crowns.setXYZ(i, crown.x, crown.y, crown.z);
  }
  geometry.foliage.computeVertexNormals();
  const normals = geometry.foliage.attributes.normal;
  const blended = new THREE.Vector3();
  for (let i = 0; i < normals.count; i++) {
    crown.fromBufferAttribute(crowns, i).normalize();
    blended.fromBufferAttribute(normals, i).lerp(crown, .72).normalize();
    normals.setXYZ(i, blended.x, blended.y, blended.z);
  }
  const materials = new Map<string, { form: Form; material: THREE.MeshStandardMaterial; parts: Part[] }>();
  function part(form: Form, finish: Finish, s: number, o: number, y: number, w: number, h: number, d: number,
    angle = 0, tint?: THREE.Color) {
    const key = form + finish;
    let batch = materials.get(key);
    if (!batch) {
      const material = new THREE.MeshStandardMaterial({ color: pigment[finish],
        roughness: finish === 'glass' ? .28 : .85, metalness: finish === 'steel' ? .38 : .02 });
      batch = { form, material, parts: [] };
      materials.set(key, batch);
    }
    const [x, z] = at(s, o);
    item.position.set(x, ground + y, z);
    item.scale.set(w, h, d);
    item.rotation.set(0, yaw + angle, 0);
    item.updateMatrix();
    batch.parts.push({ matrix: item.matrix.clone(), color: tint });
  }
  const box = (finish: Finish, s: number, o: number, y: number, w: number, h: number, d: number, angle = 0) =>
    part('box', finish, s, o, y, w, h, d, angle);
  function paint(s: number, o: number, w: number, d: number) {
    if (roads(...at(s, o))) box('paint', s, o, .024, w, .006, d);
  }

  // The parked anchors sit close to the outer edge. Use the mapped asphalt
  // as the clipping domain for each marking rather than borrowing curb UVs.
  for (let s = -49; s <= -13; s += 6) paint(s, 10.45, .108, 2.9);
  for (let o = 25; o < 58; o += 6) paint(1.55, o, 2.9, .105);
  for (const o of [1.9, 19.35]) {
    for (let s = -46; s <= -14; s += 2.8) paint(s, o, .084, 2.835);
  }
  for (let o = 2.25; o < 19.5; o += 1.06) paint(-9.55, o, .53, 2.85);
  for (let s = -4.7; s < 7; s += 1.06) paint(s, 22.65, 2.85, .53);
  for (const o of [4.85, 14.85]) {
    const direction = o > 10 ? 1 : -1;
    paint(-23, o, .14, 2.5);
    for (let q = 0; q < 6; q++) paint(-23 + direction * (1.05 + q * .12), o, .79 - q * .118, .125);
  }
  for (const [s, o] of [[-42, .55], [-30, 20.1], [-16, .55], [-4, 43.2], [5.2, 31]]) {
    if (!roads(...at(s, o))) continue;
    part('cover', 'steel', s, o, .024, .64, .011, .64);
    for (let i = 0; i < 4; i++) box('dark', s - .17 + i * .11, o, .031, .43, .006, .018);
  }

  function streetlight(s: number, o: number, toward: number, along = false) {
    if (occupied(s, o)) return;
    const angle = along ? Math.PI / 2 : 0;
    part('pole', 'steel', s, o, 2.75, .135, 5.5, .135);
    const ds = along ? toward : 0, offset = along ? 0 : toward;
    box('steel', s + ds * .53, o + offset * .53, 5.4, 1.14, .084, .08, angle);
    box('dark', s + ds, o + offset, 5.42, .49, .1, .29, angle);
    box('paint', s + ds, o + offset, 5.353, .36, .024, .21, angle);
  }
  function hardwood(s: number, o: number, seed: number) {
    if (living || occupied(s, o)) return;
    const h = 2.6 + seeded(seed) * 1.3;
    part('pole', 'bark', s, o, h / 2, .26, h, .26);
    for (let j = 0; j < 7; j++) {
      const direction = j * 2.4;
      const r = (.35 + seeded(seed + j + 19) * .95) * (j === 0 ? 0 : 1);
      const size = 1.55 + seeded(seed + j + 15) * 1.18;
      const color = new THREE.Color().setHSL(.22 + seeded(seed + j) * .08, .23, .43 + seeded(j + seed + 37) * .23);
      part('foliage', 'leaves', s + Math.sin(direction) * r, o + Math.cos(direction) * r, h + .36 + seeded(j + seed) * .67,
        size * .88, size * .88, size, direction, color);
    }
    box('curb', s, o, .11, 1.38, .20, 1.41);
    box('leaves', s, o, .22, 1.18, .06, 1.2);
  }
  for (const [i, s] of [-44, -33, -22, -13].entries()) {
    streetlight(s, -.58, 1);
    streetlight(s + 4, 22.58, -1);
    hardwood(s + 2.7, -1.8, i * 32);
    if (i !== 3) hardwood(s - 3.7, 22.78, i * 32 + 6);
  }
  for (const o of living ? [24, 47] : [24, 36, 47, 55]) streetlight(-9.4, o, 1, true);

  function sign(s: number, o: number, label: string, background: string, w: number, h: number, y: number, angle: number) {
    const map = cityTexture(256, ctx => {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#f3eee4';
      ctx.lineWidth = 5;
      ctx.strokeRect(9, 12, 238, 232);
      ctx.fillStyle = '#f5f0e6';
      ctx.font = 'bold 49px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 128, 130, 222);
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map, roughness: .79, side: THREE.DoubleSide }));
    const [x, z] = at(s, o);
    mesh.position.set(x, ground + y, z);
    mesh.rotation.y = yaw + angle;
    root.add(mesh);
  }

  for (const [s, o, side] of [[-8.4, -1.35, 1], [-10.7, 22.25, -1]] as const) {
    if (occupied(s, o)) continue;
    if (!living) {
      part('pole', 'steel', s, o, 2.3, .13, 4.6, .13);
      box('steel', s, o + .76 * side, 4.53, 1.52, .082, .08);
      box('dark', s, o + 1.55 * side, 4.52, 1.06, .32, .28);
      [0x5b9f80, 0xca9a4d, 0xa9534e].forEach((tone, i) =>
        part('cover', 'paint', s - side * .15, o + side * (1.28 + .27 * i), 4.52, .19, .04, .19, 0, new THREE.Color(tone)));
    }
    sign(s, o, 'さくら通り', '#385d66', 1.55, .41, 2.85, Math.PI);
  }

  for (const [s, o, side] of [[-39, -3.45, 1], [-26, 23.15, -1], [-18, -3.8, 1]] as const) {
    if (occupied(s, o) || (living && s === -18)) continue;
    box('curb', s, o, 1.55, 2.42, 3.1, 5.35);
    box('glass', s, o + side * 1.23, 1.33, .08, 2.47, 4.66);
    for (const ds of [-1.48, 0, 1.48]) box('dark', s + ds, o + side * 1.29, 1.33, .08, 2.47, .062);
    box('timber', s, o + side * 1.58, 2.71, .91, .13, 5.32);
    sign(s, o + side * 2.04, side === 1 ? '珈琲' : 'みなと', '#4d5850', 1.8, .35, 2.73, side * Math.PI / 2);
  }

  // Art-directed frontage across the oversized mapped intersection. Its grade
  // is above the asphalt, while the roadway footprint and traffic stay intact.
  box('curb', 22.75, -7.5, .012, 58, .09, 13.2);
  box('curb', 22.4, 79, .012, 49, .09, 12.1);
  box('curb', 16.1, -7.5, .06, 58, .13, .21);
  box('curb', 16.35, 79, .06, 49, .13, .21);
  for (let o = -33; o < 22; o += 10.95) {
    if (occupied(22, o)) continue;
    box('leaves', 22.65, o, .075, 7.6, .19, 4.2);
    box('timber', 20.47, o, .37, 2.8, .08, .42);
    box('steel', 20.47, o - .88, .23, .11, .31, .47);
    box('steel', 20.47, o + .88, .23, .11, .31, .47);
    hardwood(22.4, o - 2.3, Math.round(o * 42));
    for (let j = 0; j < 6; j++) {
      part('foliage', 'leaves', 23.9, o - 2.8 + j * 1.15, .37,
        1.24, .52, .63, j, new THREE.Color().setHSL(.21, .24, .5 + seeded(j + o) * .17));
    }
  }
  const fronts = [
    { s: 31, o: -18, name: '喫茶', tone: '#626e5e' },
    { s: 31, o: -5.4, name: '本と文具', tone: '#66686f' },
    { s: 31, o: 7.4, name: 'みなと', tone: '#776454' },
    { s: 32, o: 61.4, name: '休憩所', tone: '#526664' },
  ];
  fronts.forEach(({ s, o, name, tone }, i) => {
    if (living && i < 3) {
      sign(s - 5.3, o, name, tone, 3.0, .60, 2.92, Math.PI);
      return;
    }
    if ([-4, 0, 4].some(ds => [-5, 0, 5].some(d => occupied(s + ds, o + d)))) return;
    const width = 10.7 + i * .3;
    const floors = i % 2 === 0 ? 6.8 : 9.8;
    box('curb', s, o, floors / 2, width, floors, 8.2);
    box('dark', s - 4.12, o, 1.45, width - .7, 2.75, .11);
    box('timber', s - 4.54, o, 3.11, width + .12, .17, 1.22);
    for (let bay = -3; bay <= 3; bay++) {
      box('glass', s - 4.22, o + bay * 1.4, 1.51, 1.23, 2.48, .07);
      if (bay % 2 === 0) box('steel', s - 4.27, o + bay * 1.4, 1.62, .046, 2.25, .09);
      for (let y = 4.65; y < floors; y += 3) {
        box('dark', s - 4.115, o + bay * 1.43, y, 1.19, 1.64, .043);
        box('glass', s - 4.15, o + bay * 1.43, y + .025, 1.04, 1.47, .06);
        box('paint', s - 4.22, o + bay * 1.43, y - .84, 1.22, .085, .23);
      }
    }
    box('steel', s, o, floors, width + .23, .21, 8.45);
    box('curb', s + 1.27, o - 2.35, floors + .7, 2.8, 1.36, 2.19);
    sign(s - 5.17, o, name, tone, 3.04, .67, 3.12, Math.PI);
  });

  for (const o of [59, 69, 82, 95]) {
    streetlight(17.6, o, -1, true);
    hardwood(20.1, o + 2.8, Math.round(o * 33));
  }

  for (const o of living ? [] : [28.1, 40.8, 47.1]) {
    for (const s of [20.6, 21.4]) box('steel', s, o, .25, .45, .5, .07);
    box('timber', 21.0, o, .46, 1.72, .1, .47);
    box('timber', 21.29, o, .72, 1.72, .26, .065);
  }
  for (const o of [29.4, 34.2, 39, 43.8, 48.6, 51.7]) {
    part('pole', 'steel', 26.24, o, .35, .11, .7, .11);
    box('steel', 26.24, o + 1.15, .69, 2.33, .06, .055);
  }

  const color = new THREE.Color();
  const blades = new THREE.BufferGeometry();
  const positions = [], bladeNormals = [], colors = [];
  // Bent, tapered geometry keeps the silhouette narrow even at shoe height.
  for (let i = 0; i < 7; i++) {
    const theta = i * 2.399, high = .047 + seeded(i + 5) * .089;
    const hx = Math.cos(theta), hz = Math.sin(theta);
    const dx = -hz * .0045, dz = hx * .0045;
    const x = hx * .022, z = hz * .022;
    const a = [x - dx, 0, z - dz], b = [x + dx, 0, z + dz];
    const c = [x + dx * .68 + hx * .02, high * .55, z + dz * .68 + hz * .02];
    const d = [x - dx * .68 + hx * .02, high * .55, z - dz * .68 + hz * .02];
    const e = [x + hx * .054, high, z + hz * .054];
    color.setHSL(.205 + seeded(i) * .075, .33, .22 + seeded(i + 3) * .17).multiplyScalar(.43);
    for (const p of [a, b, c, a, c, d, d, c, e]) {
      positions.push(...p);
      bladeNormals.push(hz * .48, .88, -hx * .48);
      colors.push(color.r, color.g, color.b);
    }
  }
  blades.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  blades.setAttribute('normal', new THREE.Float32BufferAttribute(bladeNormals, 3));
  blades.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const wind = { value: 0 };
  const leaf = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .94 });
  leaf.onBeforeCompile = shader => {
    shader.uniforms.grassSeconds = wind;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float grassSeconds;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 site = instanceMatrix[3].xz;
        float gust = sin(grassSeconds * 2.0 + dot(site, vec2(.77,.53))) +
          .4 * cos(grassSeconds * 3.1 + dot(site, vec2(-.9,.46)));
        transformed.x += gust * position.y * position.y * 1.9;
        transformed.z += gust * position.y * position.y * .9;`);
  };
  const vegetation = new THREE.Group();
  for (const [side, quad] of (living ? [] : data.grass).entries()) {
    for (let section = 0; section < 4; section++) {
      const count = compact ? 310 : 760;
      const clumps = new THREE.InstancedMesh(blades, leaf, count);
      const [a, b, c, d] = quad;
      for (let i = 0; i < count; i++) {
        const seed = side * 8191 + section * 850 + i;
        const u = (section + seeded(seed + 117)) / 4, v = seeded(seed + 503);
        const p = (axis: number) => THREE.MathUtils.lerp(THREE.MathUtils.lerp(a[axis], b[axis], u),
          THREE.MathUtils.lerp(d[axis], c[axis], u), v);
        item.position.set(p(0), p(1) + .005, p(2));
        item.rotation.set(0, seeded(seed + 15) * Math.PI * 2, 0);
        item.scale.setScalar(.5 + seeded(seed + 6) * .76);
        item.updateMatrix();
        clumps.setMatrixAt(i, item.matrix);
        clumps.setColorAt(i, color.setScalar(.70 + seeded(seed) * .52));
      }
      clumps.receiveShadow = true;
      vegetation.add(clumps);
    }
  }
  if (living) { blades.dispose(); leaf.dispose(); }
  const litterCount = compact ? 235 : 500;
  const litter = new THREE.InstancedMesh(
    new THREE.CircleGeometry(.017, 6).scale(.6, 1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xddacbe, roughness: .9 }), litterCount,
  );
  for (let i = 0; i < litterCount; i++) {
    const [a, b, c, d] = data.grass[i % 2];
    const u = seeded(i + 19721), v = seeded(i + 8341) ** 1.7;
    const p = (axis: number) => THREE.MathUtils.lerp(THREE.MathUtils.lerp(a[axis], b[axis], u),
      THREE.MathUtils.lerp(d[axis], c[axis], u), v);
    item.position.set(p(0), p(1) + .008, p(2));
    item.rotation.set(0, seeded(i) * Math.PI * 2, 0);
    item.scale.setScalar(.65 + .85 * seeded(i + 17));
    item.updateMatrix();
    litter.setMatrixAt(i, item.matrix);
    litter.setColorAt(i, color.setScalar(.69 + .31 * seeded(i + 861)));
  }
  vegetation.add(litter);
  root.add(vegetation);
  for (const { form, material, parts } of materials.values()) {
    const mesh = new THREE.InstancedMesh(geometry[form], material, parts.length);
    parts.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      if (color) mesh.setColorAt(i, color);
    });
    mesh.castShadow = material.color.getHex() !== pigment.paint;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  function update(time: number, seconds: number) {
    vegetation.visible = time >= .29;
    wind.value = seconds;
  }
  return { root, update };
}
