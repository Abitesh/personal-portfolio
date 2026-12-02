import * as THREE from 'three';
import { seeded } from './cinematic';

type Uniform = { value: number };

export function dissolveMaterial(material: THREE.Material, uniforms: {
  build: Uniform;
  dissolve: Uniform;
  range: number;
  city?: boolean;
  screenDissolve?: boolean;
}) {
  const { build, dissolve, range, city = false, screenDissolve = false } = uniforms;
  const previous = material.onBeforeCompile;
  const existingCacheKey = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.buildProgress = build;
    shader.uniforms.dissolveProgress = dissolve;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAssemblyPosition;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 location = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          location = instanceMatrix * location;
        #endif
        vAssemblyPosition = (modelMatrix * location).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vAssemblyPosition;
        uniform float buildProgress, dissolveProgress;
        float hashAssembly(vec3 p) {
          return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
        }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec3 cell = floor(vAssemblyPosition / ${range.toFixed(4)});
        float grain = hashAssembly(cell);
        float order = ${city
          ? 'clamp(length(vAssemblyPosition.xz - vec2(24., -54.)) / 1620. + max(0., vAssemblyPosition.y - 3.45) / 900. + .07 * grain, .025, .96)'
          : '0.055 + 0.89 * grain'};
        ${city || screenDissolve ? 'grain = hashAssembly(vec3(floor(gl_FragCoord.xy), 12.));' : ''}
        if (buildProgress < order || dissolveProgress > .025 + .95 * grain) discard;`);
  };
  material.customProgramCacheKey = () => `day3-dissolve-${range}-${city}-${screenDissolve}-${existingCacheKey}`;
}

export function sampleTriangles(vertices: ArrayLike<number>, count: number) {
  const positions: number[] = [];
  const areas = [];
  let total = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < vertices.length; i += 9) {
    a.fromArray(vertices, i);
    b.fromArray(vertices, i + 3).sub(a);
    c.fromArray(vertices, i + 6).sub(a);
    total += b.cross(c).length();
    areas.push(total);
  }
  if (total === 0) return positions;
  for (let i = 0; i < count; i++) {
    const area = (i + seeded(i + 149)) * total / count;
    let low = 0, high = areas.length - 1;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (areas[middle] < area) low = middle + 1;
      else high = middle;
    }
    const j = low * 9;
    const s = Math.sqrt(seeded(i + 309));
    const first = 1 - s, second = s * seeded(i + 793), third = 1 - first - second;
    for (let axis = 0; axis < 3; axis++) {
      positions.push(vertices[j + axis] * first + vertices[j + axis + 3] * second + vertices[j + axis + 6] * third);
    }
  }
  return positions;
}

export function cityParticles(positions: number[], compact: boolean, pixelRatio: number) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { build: { value: 0 }, leave: { value: 0 }, scale: { value: (compact ? 26 : 38) * pixelRatio } },
    vertexShader: `
      uniform float build, leave, scale;
      varying float opacity;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main() {
        float rand = hash(position);
        float order = clamp(length(position.xz - vec2(24., -54.)) / 1620. +
          max(0., position.y - 3.45) / 900. + .07 * rand, .025, .96);
        float phase = smoothstep(order - .26, order + .035, build);
        vec3 source = vec3(position.x*.91, 3.45 + rand * 12., position.z*.91);
        vec3 p = mix(source, position, phase);
        p.xz += vec2(.55, .83) * 11. * sin(phase * 3.14159) * (rand - .45);
        p += vec3(rand-.5, .35 + rand, hash(position.yzx)-.5) * leave * 17.;
        vec4 eye = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp(scale * inversesqrt(max(1., -eye.z)), 1.5, 6.);
        float formation = (.25 + .75 * phase) * (1. - smoothstep(order + .03, order + .27, build));
        opacity = max(formation, sin(leave * 3.14159265) * .65) * (.55 + rand*.45);
      }`,
    fragmentShader: `
      varying float opacity;
      void main() {
        float radius = length(gl_PointCoord - .5);
        if (radius > .5) discard;
        gl_FragColor = vec4(mix(vec3(.30,.51,.72), vec3(1.,.83,.91), (1. - smoothstep(0.,.48,radius))),
          opacity * (1. - smoothstep(.18,.5,radius)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

export function previewDust(root: THREE.Object3D, count: number, shade: number) {
  root.updateWorldMatrix(true, true);
  const worldToLocal = root.matrixWorld.clone().invert();
  const sampled: number[] = [];
  const vector = new THREE.Vector3();
  const transform = new THREE.Matrix4();
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    const position = object.geometry.getAttribute('position');
    transform.multiplyMatrices(worldToLocal, object.matrixWorld);
    const samples = Math.max(6, Math.min(count, Math.round(position.count / 6)));
    for (let i = 0; i < samples; i++) {
      vector.fromBufferAttribute(position, Math.floor(seeded(i + sampled.length) * position.count)).applyMatrix4(transform);
      sampled.push(vector.x, vector.y, vector.z);
    }
  });
  const geometry = new THREE.BufferGeometry();
  const source = new Float32Array(sampled);
  const target = new Float32Array(source);
  const velocities = new Float32Array(source.length);
  for (let i = 0; i < source.length; i += 3) {
    velocities[i] = (seeded(i + 87) - .5) * .46;
    velocities[i + 1] = seeded(i + 12) * .27;
    velocities[i + 2] = -seeded(i + 91) * .41;
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(target, 3).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.PointsMaterial({
    color: shade, size: .0023, transparent: true, depthWrite: false, opacity: 0,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  function update(t: number) {
    points.visible = t > 0 && t < 1;
    if (!points.visible) return;
    for (let i = 0; i < source.length; i++) target[i] = source[i] + velocities[i] * t;
    geometry.attributes.position.needsUpdate = true;
    material.opacity = Math.sin(t * Math.PI) * .8;
  }
  return { points, update };
}
