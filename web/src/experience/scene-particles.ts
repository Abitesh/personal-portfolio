import * as THREE from 'three';
import { seeded } from './cinematic';

type Uniform = { value: number };

export function dissolveMaterial(material: THREE.Material, uniforms: {
  build: Uniform;
  dissolve: Uniform;
  range: number;
  city?: boolean;
}) {
  const { build, dissolve, range, city = false } = uniforms;
  const previous = material.onBeforeCompile;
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
          ? 'clamp(length(vAssemblyPosition.xz - vec2(24., -54.)) / 560. + max(0., vAssemblyPosition.y) / 1020. + 0.12 * grain, .025, .96)'
          : '0.055 + 0.89 * grain'};
        if (buildProgress < order || dissolveProgress > 0.025 + .95 * grain) discard;`);
  };
  material.customProgramCacheKey = () => `day3-dissolve-${range}-${city}`;
}

export function sampleTriangles(vertices: ArrayLike<number>, count: number) {
  const positions: number[] = [];
  const triangles = Math.floor(vertices.length / 9);
  for (let i = 0; i < count; i++) {
    const j = Math.min(triangles - 1, Math.floor(seeded(i + 149) * triangles)) * 9;
    const s = Math.sqrt(seeded(i + 309));
    const a = 1 - s, b = s * seeded(i + 793), c = 1 - a - b;
    for (let axis = 0; axis < 3; axis++) {
      positions.push(vertices[j + axis] * a + vertices[j + axis + 3] * b + vertices[j + axis + 6] * c);
    }
  }
  return positions;
}

export function cityParticles(positions: number[], compact: boolean, pixelRatio: number) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { build: { value: 0 }, leave: { value: 0 }, scale: { value: (compact ? 14 : 21) * pixelRatio } },
    vertexShader: `
      uniform float build, leave, scale;
      varying float opacity;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main() {
        float rand = hash(position);
        float order = clamp(length(position.xz - vec2(24., -54.)) / 560. +
          max(0., position.y) / 1020. + .12 * rand, .025, .96);
        float phase = smoothstep(order - .42, order + .08, build);
        vec3 source = vec3(position.x*.8, 3.45, position.z*.8);
        vec3 p = mix(source, position, phase);
        p += vec3(rand-.5, .35 + rand, hash(position.yzx)-.5) * leave * 42.;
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
  geometry.setAttribute('position', new THREE.BufferAttribute(target, 3).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.PointsMaterial({
    color: shade, size: .009, transparent: true, depthWrite: false, opacity: 0,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  function update(t: number) {
    points.visible = t > 0 && t < 1;
    if (!points.visible) return;
    for (let i = 0; i < source.length; i += 3) {
      target[i] = source[i] + (seeded(i + 87) - .5) * t * .5;
      target[i + 1] = source[i + 1] + seeded(i + 12) * t * .38;
      target[i + 2] = source[i + 2] - seeded(i + 91) * t * .55;
    }
    geometry.attributes.position.needsUpdate = true;
    material.opacity = Math.sin(t * Math.PI) * .8;
  }
  return { points, update };
}
