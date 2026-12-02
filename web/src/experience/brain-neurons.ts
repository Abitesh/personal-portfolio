import * as THREE from 'three';
import { seeded } from './cinematic';

function interiorSampler(model: THREE.Object3D) {
  const meshes: THREE.Mesh[] = [];
  const saved = new Map<THREE.Material, THREE.Side>();
  model.updateWorldMatrix(true, true);
  model.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    meshes.push(node);
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      if (saved.has(material)) continue;
      saved.set(material, material.side);
      material.side = THREE.DoubleSide;
    }
  });
  const ray = new THREE.Raycaster();
  const direction = new THREE.Vector3(1, .207, .133).normalize();
  ray.near = .00008;
  function inside(p: THREE.Vector3) {
    ray.set(p, direction);
    let count = 0, previous = 0;
    for (const intersection of ray.intersectObjects(meshes, false)) {
      if (intersection.distance - previous < .00012) continue;
      previous = intersection.distance;
      count++;
    }
    return count % 2 === 1;
  }
  return {
    inside,
    restore() { for (const [material, side] of saved) material.side = side; },
  };
}

export function neuralGraph(model: THREE.Object3D, supplied: boolean) {
  if (!supplied) return { positions: [], segments: [], phases: [] };
  const box = new THREE.Box3().setFromObject(model);
  const volume = interiorSampler(model);
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < 1700 && points.length < 238; i++) {
    const p = new THREE.Vector3(seeded(i * 7 + 11), seeded(i * 7 + 163), seeded(i * 7 + 403));
    p.multiply(box.getSize(new THREE.Vector3())).add(box.min);
    if (p.length() > .083 || !volume.inside(p) || points.some(other => p.distanceToSquared(other) < .00006)) continue;
    points.push(p);
  }
  points.sort((a, b) => a.lengthSq() - b.lengthSq());
  const segments: number[] = [], phases: number[] = [];
  for (const [i, point] of points.entries()) {
    if (!i) continue;
    const prior: { point: THREE.Vector3; d: number }[] = [];
    for (let j = 0; j < i; j++) {
      const neighbor = points[j], d = point.distanceToSquared(neighbor);
      prior.push({ point: neighbor, d });
    }
    prior.sort((a, b) => a.d - b.d);
    for (const { point: start, d } of prior.slice(0, i % 4 === 0 ? 3 : 2)) {
      if (d > .001 || !volume.inside(start.clone().lerp(point, .55))) continue;
      const phase = seeded(i * 3 + 13);
      const offset = new THREE.Vector3(.001 * (phase - .5), .0014, -.0007);
      const centre = start.clone().lerp(point, .52).add(offset);
      segments.push(...start.toArray(), ...centre.toArray(), ...centre.toArray(), ...point.toArray());
      phases.push(phase, phase + .2, phase + .2, phase + .4);
    }
  }
  volume.restore();
  return { positions: points.flatMap(p => p.toArray()), segments, phases };
}

export function brainSurfacePercentiles(model: THREE.Object3D) {
  const samples: { key: number; area: number }[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const point = new THREE.Vector3();
  const triangle = new THREE.Triangle(a, b, c);
  model.updateWorldMatrix(true, true);
  model.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh)) return;
    const vertices = mesh.geometry.getAttribute('position');
    const indices = mesh.geometry.index;
    const at = (i: number) => indices?.getX(i) ?? i;
    for (let start = 0; start < (indices?.count ?? vertices.count); start += 3) {
      a.fromBufferAttribute(vertices, at(start)).applyMatrix4(mesh.matrixWorld);
      b.fromBufferAttribute(vertices, at(start + 1)).applyMatrix4(mesh.matrixWorld);
      c.fromBufferAttribute(vertices, at(start + 2)).applyMatrix4(mesh.matrixWorld);
      triangle.getMidpoint(point);
      const radial = Math.min(1, Math.hypot(point.x / .063, point.y / .069, point.z / .08));
      const key = .63 * radial + .37 * ((point.x + .068) / .136);
      samples.push({ key, area: triangle.getArea() });
    }
  });
  samples.sort((a, b) => a.key - b.key);
  const total = samples.reduce((sum, sample) => sum + sample.area, 0);
  let cursor = 0, cumulative = samples[0]?.area ?? 0;
  const table = Array.from({ length: 101 }, (_, percentile) => {
    const area = total * percentile / 100;
    while (cumulative < area && cursor < samples.length - 1) cumulative += samples[++cursor].area;
    return samples[cursor]?.key ?? percentile / 100;
  });
  table[0] -= .024;
  table[100] += .024;
  return (progress: number) => {
    const position = progress * 100;
    const before = Math.floor(position);
    return THREE.MathUtils.lerp(table[before], table[Math.min(100, before + 1)], position - before);
  };
}
