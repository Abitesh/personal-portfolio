import * as THREE from 'three';
import { beat, mix, seeded, spiral, spiralPoint, type MindFrame } from './cinematic';
import { actorMesh, previewActor } from './review-actors';
import type { Vec3 } from './timeline';
import { brainSurfacePercentiles, neuralGraph } from './brain-neurons';

const ball = new THREE.SphereGeometry(1, 20, 14);
const box = new THREE.BoxGeometry(1, 1, 1);
const material = (color: number, roughness = .67) => new THREE.MeshStandardMaterial({ color, roughness });
const FORWARD = new THREE.Vector3(0, 0, 1);

function brainLobe(x: number, y: number, z: number, size: Vec3, phase: number) {
  const geometry = new THREE.SphereGeometry(1, 96, 64);
  const position = geometry.getAttribute('position');
  const vertex = new THREE.Vector3();
  const colors: number[] = [];
  const base = new THREE.Color('#dfa0a3'), valley = new THREE.Color('#af6973');
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    vertex.fromBufferAttribute(position, i);
    const bend = Math.sin(vertex.z * 8 + Math.sin(vertex.y * 7) * 1.6);
    const grooves = .5 + .5 * Math.cos(vertex.y * 29 + vertex.z * 14 + bend * 2.4 +
      Math.sin(vertex.x * 7 + vertex.z * 8) * 2.3 + phase);
    const shallow = .5 + .5 * Math.cos(vertex.z * 31 + vertex.x * 18 + bend * 4.1 - phase);
    const depth = Math.max(Math.pow(grooves, 13), .65 * Math.pow(shallow, 18));
    const radius = 1 - depth * .13 + .028 * Math.sin(vertex.z * 8 + vertex.y * 9);
    position.setXYZ(i, x + vertex.x * size[0] * radius, y + vertex.y * size[1] * radius,
      z + vertex.z * size[2] * radius);
    color.copy(base).lerp(valley, depth * .78);
    colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function previewBrain() {
  const group = new THREE.Group();
  const pink = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: .57, clearcoat: .08, clearcoatRoughness: .55,
  });
  for (const side of [-1, 1]) {
    group.add(new THREE.Mesh(brainLobe(side * .032, .006, .002, [.031, .048, .072], side * 3), pink));
    group.add(new THREE.Mesh(brainLobe(side * .021, -.035, -.041, [.025, .021, .03], side * 2), pink));
  }
  const stem = new THREE.CapsuleGeometry(.014, .03, 5, 13);
  stem.rotateX(.33);
  stem.translate(0, -.052, -.015);
  group.add(new THREE.Mesh(stem, material(0xcf9094)));
  return group;
}

// A replacement brain is an owned, metre-scale model in head-local space.
// The reveal uses that space even when imported submeshes have transforms.
function makeBrain(source?: THREE.Object3D) {
  const model = source ?? previewBrain();
  const group = new THREE.Group();
  const stage = { value: 0 };
  const threshold = { value: 0 };
  group.add(model);
  model.updateWorldMatrix(true, true);
  const anatomy = Boolean(source);
  const graph = neuralGraph(model, anatomy);
  const surfaceCut = anatomy ? brainSurfacePercentiles(model) : undefined;
  model.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh)) return;
    const toHead = mesh.matrixWorld.clone();
    const prepare = (source: THREE.Material) => {
      const mat = source.clone();
      mat.onBeforeCompile = shader => {
        shader.uniforms.stage = stage;
        shader.uniforms.threshold = threshold;
        shader.uniforms.toHead = { value: toHead };
        shader.vertexShader = shader.vertexShader.replace('#include <common>',
          '#include <common>\nvarying vec3 vBrain;\nuniform mat4 toHead;').replace('#include <project_vertex>',
          '#include <project_vertex>\nvBrain = (toHead * vec4(transformed, 1.)).xyz;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
          '#include <common>\nvarying vec3 vBrain;\nuniform float stage, threshold;')
          .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
            float edge = -.078 + stage * .156;
            float pixel = fract(sin(dot(floor(gl_FragCoord.xy), vec2(41.73, 71.39))) * 43758.54);
            float coverage = ${anatomy ? `
              1. - smoothstep(threshold - .023, threshold + .023,
                .63 * clamp(length(vBrain / vec3(.063,.069,.08)), 0., 1.) + .37 * ((vBrain.x+.068)/.136))
            ` : '1. - smoothstep(edge - .004, edge + .011, vBrain.x)'};
            if (stage <= 0. || (stage < 1. && pixel > coverage)) discard;`);
      };
      mat.customProgramCacheKey = () => anatomy ? 'day51b-outward-brain' : 'day3-directional-brain';
      return mat;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(prepare) : prepare(mesh.material);
  });
  const { positions, segments, phases } = graph;
  // Use node ranks so the shader's radial sweep follows the timeline percentages.
  const signalRanks: number[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    const [x, y, z] = positions.slice(i, i + 3);
    signalRanks.push(.65 * Math.hypot(x, y, z) / .088 + .35 * ((x + .068) / .136));
  }
  signalRanks.sort((a, b) => a - b);
  if (signalRanks.length) {
    signalRanks.unshift(signalRanks[0] - .04);
    signalRanks.push(signalRanks[signalRanks.length - 1] + .04);
  }
  if (!anatomy) {
    for (let i = 0; i < 195; i++) {
      const theta = seeded(i + 124) * Math.PI * 2, height = seeded(i + 79) * 2 - 1;
      const radial = Math.sqrt(1 - height ** 2) * (.8 + seeded(i + 913) * .34);
      positions.push(Math.cos(theta) * radial * .067, height * .054, Math.sin(theta) * radial * .079);
    }
    for (let i = 0; i < positions.length; i += 3) {
      let nearest = 0, distance = Infinity;
      for (let j = 0; j < positions.length; j += 3) {
        if (i === j) continue;
        const d = (positions[i] - positions[j]) ** 2 + (positions[i + 1] - positions[j + 1]) ** 2 +
          (positions[i + 2] - positions[j + 2]) ** 2;
        if (d < distance) { nearest = j; distance = d; }
      }
      segments.push(...positions.slice(i, i + 3), ...positions.slice(nearest, nearest + 3));
      phases.push(seeded(i + 12), seeded(i + 12) + .25);
    }
  }
  const signal = { value: 0 };
  const alpha = { value: 0 };
  const pulseClock = { value: 0 };
  function neuralMaterial(points: boolean) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { signal, alpha, pulseClock },
      vertexShader: `
        varying vec3 vNerve;
        varying float vPhase;
        attribute float phase;
        void main() {
          vNerve = position;
          vPhase = phase;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          gl_PointSize = ${anatomy ? '6.2' : '3.'};
        }`,
      fragmentShader: `
        varying vec3 vNerve;
        varying float vPhase;
        uniform float signal, alpha, pulseClock;
        void main() {
          float edge = ${anatomy ? '(.65 * length(vNerve)/.088 + .35 * ((vNerve.x+.068)/.136))' : '((vNerve.x + .087)/.182)'};
          float visible = ${anatomy ? 'smoothstep(-.04, .04, signal - edge)' : 'smoothstep(-.08, .16, signal - edge)'};
          float pulse = pow(.5 + .5 * sin(vPhase*14. - pulseClock*2.4), 4.);
          float falloff = ${points ? '1. - smoothstep(.22, .5, length(gl_PointCoord - .5))' : '.91'};
          gl_FragColor = vec4(mix(vec3(.53,.16,.27), vec3(1.,.84,.71), pulse),
            visible * alpha * falloff * (.72 + pulse * .28));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  }
  const points = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  points.setAttribute('phase', new THREE.Float32BufferAttribute(positions.filter((_, i) => i % 3 === 0).map((_, i) => seeded(i * 7)), 1));
  const lines = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(segments, 3));
  lines.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 1));
  const sparks = new THREE.Points(points, neuralMaterial(true));
  const branches = new THREE.LineSegments(lines, neuralMaterial(false));
  sparks.renderOrder = 3;
  branches.renderOrder = 2;
  group.add(sparks, branches);
  const field: number[] = [];
  for (let strand = 0; !anatomy && strand < 24; strand++) {
    const radius = .095 + seeded(strand + 831) * .22;
    const inclination = (seeded(strand + 14) - .5) * 2.7;
    const start = seeded(strand + 81) * Math.PI * 2;
    const length = .48 + seeded(strand + 171) * 1.95;
    const steps = 28;
    const position = (i: number) => {
      const theta = start + length * i / steps;
      return [Math.sin(inclination) * radius * .6 + Math.sin(theta) * radius * .45,
        Math.cos(theta) * radius, Math.sin(theta) * radius * .92];
    };
    for (let i = 0; i < steps; i++) field.push(...position(i), ...position(i + 1));
  }
  const filaments = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(field, 3)),
    new THREE.LineBasicMaterial({ color: '#bc8588', transparent: true, depthWrite: false, opacity: 0 }));
  group.add(filaments);

  function update(frame: MindFrame, seconds: number) {
    group.visible = frame.brain > 0 || frame.neural > 0;
    group.scale.setScalar(frame.brainScale);
    stage.value = frame.brain;
    threshold.value = surfaceCut?.(frame.brain) ?? frame.brain;
    const rank = frame.neural * (signalRanks.length - 1);
    const lower = Math.floor(rank);
    signal.value = signalRanks.length
      ? mix(signalRanks[lower], signalRanks[Math.min(lower + 1, signalRanks.length - 1)], rank - lower)
      : frame.neural;
    pulseClock.value = seconds;
    alpha.value = anatomy
      ? beat(frame.neural, 0, .20) * (1 - beat(frame.brain, .74, 1))
      : frame.neural * mix(.70, .34, frame.reveal);
    filaments.material.opacity = .20 * frame.neural * (1 - frame.reveal);
  }
  return { group, update, neurons: positions.length / 3 };
}

function makeRibbon() {
  const geometry = new THREE.BufferGeometry();
  const positions: number[] = [], indices: number[] = [];
  const n = 240;
  const w = spiral.width / 2, h = spiral.thickness / 2, bevel = .045;
  const profile = [
    [-w + bevel, h], [w - bevel, h], [w, h - bevel], [w, -h + bevel],
    [w - bevel, -h], [-w + bevel, -h], [-w, -h + bevel], [-w, h - bevel],
  ];
  for (let i = 0; i <= n; i++) {
    for (const [offset, height] of profile) {
      const [x, y, z] = spiralPoint(i / n, offset);
      positions.push(x, y + height, z);
    }
  }
  for (let i = 0; i < n; i++) {
    for (let edge = 0; edge < 8; edge++) {
      const a = i * 8 + edge, b = i * 8 + (edge + 1) % 8;
      indices.push(a, a + 8, b, b, a + 8, b + 8);
    }
  }
  for (let i = 1; i < 7; i++) indices.push(0, i, i + 1, n * 8, n * 8 + i + 1, n * 8 + i);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const amount = { value: 0 };
  const ceramic = new THREE.MeshPhysicalMaterial({
    color: '#FFF5F7', roughness: .37, clearcoat: .35, clearcoatRoughness: .43,
    side: THREE.DoubleSide,
  });
  ceramic.onBeforeCompile = shader => {
    shader.uniforms.ribbon = amount;
    shader.vertexShader = shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying float ribbonHeight;').replace('#include <begin_vertex>',
      '#include <begin_vertex>\nribbonHeight = position.y;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying float ribbonHeight; uniform float ribbon;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (ribbon < 1. && ribbonHeight < ${(spiral.top + h).toFixed(3)} - ribbon * ${(spiral.height + h * 2).toFixed(3)}) discard;`);
  };
  const mesh = new THREE.Mesh(geometry, ceramic);
  mesh.receiveShadow = true;
  return { mesh, amount };
}

function contours() {
  const positions: number[] = [];
  const point = (layer: number, angle: number) => {
    const radius = 4.6 + layer * .33 + .32 * Math.sin(angle * 3 + layer * .12) + .21 * Math.cos(angle * 2 - 1);
    return [Math.sin(angle) * radius, Math.cos(angle * 2) * .13 - 2.25 + layer * .004, Math.cos(angle) * radius];
  };
  for (let layer = 0; layer < 21; layer++) {
    for (let i = 0; i < 140; i++) {
      positions.push(...point(layer, i * Math.PI / 70), ...point(layer, (i + 1) * Math.PI / 70));
    }
  }
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const ink = new THREE.LineBasicMaterial({ color: '#9d7586', transparent: true, opacity: 0, depthWrite: false });
  return { lines: new THREE.LineSegments(geometry, ink), ink };
}

const outfits = [
  { top: 0x171719, trousers: 0x34323a, shoes: 0x24222a },
  { top: 0xf6f5ec, trousers: 0x22212a, shoes: 0x302b24 },
  { top: 0x182e4e, trousers: 0x162334, shoes: 0x1e2634 },
  { top: 0x182e4e, trousers: 0x23364f, jersey: true },
];

type MiniaturePart = {
  node: THREE.Object3D;
  update?: (seconds: number, active: boolean) => void;
};
type MiniatureAssets = { figure?: MiniaturePart; equipment?: MiniaturePart; envelope?: THREE.Box3 };
type MindAssets = {
  brain?: THREE.Object3D;
  roles?: readonly [editor?: MiniatureAssets, designer?: MiniatureAssets, developer?: MiniatureAssets, volleyball?: MiniatureAssets];
};

function miniature(index: number, assets?: MiniatureAssets) {
  const group = new THREE.Group();
  const figure = assets?.figure ? undefined : previewActor(outfits[index]);
  if (figure) {
    figure.root.scale.setScalar(.34);
    group.add(figure.root);
  }
  if (assets?.figure) group.add(assets.figure.node);
  const ink = material(0x24242b);
  const accent = material([0xb8a1ff, 0xd62937, 0x81baef, 0xe8b478][index]);
  const furniture = material([0x524760, 0xa69f96, 0x526977, 0xa46d47][index]);
  const prop = new THREE.Group();
  group.add(prop);
  let volley: THREE.Mesh | undefined;
  if (assets?.equipment) {
    prop.add(assets.equipment.node);
  } else if (index !== 3) {
    actorMesh(prop, box, furniture, [0, .302, .182], [.57, .039, .27]);
    for (const x of [-.23, .23]) actorMesh(prop, box, furniture, [x, .14, .19], [.035, .28, .16]);
    if (index === 0) {
      actorMesh(prop, box, ink, [0, .478, .205], [.36, .196, .026]);
      for (let i = 0; i < 4; i++) actorMesh(prop, box, accent, [(i - 1.4) * .063, .429 + i * .019, .22], [.09, .009, .004]);
      if (figure) {
        const band = new THREE.TorusGeometry(.107, .013, 7, 22, Math.PI);
        actorMesh(figure.head, band, ink, [0, .045, -.005], [1, 1.12, .8]);
        for (const x of [-.103, .103]) actorMesh(figure.head, ball, accent, [x, -.018, -.001], [.023, .039, .037]);
      }
    }
    if (index === 1) {
      const drawing = actorMesh(prop, box, material(0xfffaf1), [0, .343, .181], [.35, .012, .18]);
      drawing.rotation.x = -.16;
      if (figure) {
        const stylus = actorMesh(figure.arms[1].lower, box, accent, [0, -.248, .089], [.025, .028, .21]);
        stylus.rotation.x = .37;
      }
      actorMesh(prop, box, accent, [-.1, .354, .18], [.096, .006, .014]);
    }
    if (index === 2) {
      actorMesh(prop, box, ink, [0, .334, .182], [.325, .017, .173]);
      const display = actorMesh(prop, box, ink, [0, .427, .233], [.325, .187, .018]);
      display.rotation.x = -.22;
      for (let i = 0; i < 5; i++) actorMesh(prop, box, accent, [-.03 + (i % 2) * .03, .392 + i * .019, .245],
        [.11 + i * .016, .005, .005]);
    }
  } else {
    volley = actorMesh(prop, ball, material(0xfff4df), [.12, .72, .155], [.069, .069, .069]);
    for (const angle of [-.7, .7]) {
      const seam = actorMesh(prop, new THREE.TorusGeometry(.071, .004, 7, 30), accent, [.12, .72, .155], [1, 1, 1]);
      seam.rotation.y = angle;
      volley.attach(seam);
    }
  }

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(.34, .37, .038, 36),
    new THREE.MeshPhysicalMaterial({ color: '#FAF9F6', roughness: .54 }));
  pad.position.y = -.025;
  group.add(pad);
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(.357, .009, 6, 42), accent);
  baseRing.rotateX(-Math.PI / 2);
  baseRing.position.y = -.022;
  group.add(baseRing);

  function update(seconds: number, active: boolean) {
    assets?.figure?.update?.(seconds, active);
    assets?.equipment?.update?.(seconds, active);
    figure?.pose(0, 0, seconds + index);
    if (figure && index < 3) {
      figure.arms[0].upper.rotation.x = -.73 + Math.sin(seconds * 2 + index) * .07;
      figure.arms[1].upper.rotation.x = -.72 + Math.sin(seconds * 1.65 + 2 + index) * (index === 1 ? .19 : .10);
      figure.arms[0].lower.rotation.x = -.8;
      figure.arms[1].lower.rotation.x = -.85 - Math.cos(seconds * 1.5) * .1;
    } else if (volley) {
      const cycle = (seconds * .63) % 1;
      volley.position.y = .44 + 1.12 * cycle * (1 - cycle);
      volley.rotation.y = seconds * .9;
      if (figure) {
        figure.arms[0].upper.rotation.x = -.86 - .18 * Math.sin(cycle * 6.28);
        figure.arms[1].upper.rotation.x = -.86 - .18 * Math.sin(cycle * 6.28);
        figure.arms[0].lower.rotation.x = -.6;
        figure.arms[1].lower.rotation.x = -.6;
      }
    }
    baseRing.material.emissive.setHex(active ? 0x925469 : 0x000000);
    baseRing.material.emissiveIntensity = active ? .35 : 0;
  }
  // Capture the posed local envelope once, before the role is rotated onto the helix.
  group.updateMatrixWorld(true);
  const envelope = (assets?.envelope?.clone() ?? new THREE.Box3().setFromObject(group, true)).expandByScalar(assets?.envelope ? .012 : .045);
  return { group, update, envelope };
}

export function makeInnerWorld(origin: THREE.Vector3, yaw: number, assets: MindAssets = {}) {
  const world = new THREE.Group();
  world.position.copy(origin);
  world.rotation.y = yaw;
  const brain = makeBrain(assets.brain);
  const ribbon = makeRibbon();
  const contour = contours();
  world.add(brain.group, ribbon.mesh, contour.lines);
  const fill = new THREE.HemisphereLight(0xfff9f7, 0xbfaebc, 0);
  const softbox = new THREE.DirectionalLight(0xfff3ef, 0);
  softbox.position.set(-3.1, 6, 4.3);
  const rim = new THREE.DirectionalLight(0xe9eeff, 0);
  rim.position.set(5.3, 2, -4.5);
  const lights = [fill, softbox, rim];
  world.add(...lights, softbox.target, rim.target);
  const miniatures = spiral.roles.map((t, i) => {
    const figure = miniature(i, assets.roles?.[i]);
    figure.group.position.set(...spiralPoint(t));
    figure.group.position.y += spiral.thickness / 2 + .04;
    const angle = spiral.startAngle + t * spiral.turns * Math.PI * 2;
    figure.group.quaternion.setFromUnitVectors(FORWARD, new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)));
    world.add(figure.group);
    return figure;
  });

  function update(progress: number, frame: MindFrame, seconds: number, activeRole: number) {
    brain.update(frame, seconds);
    const blend = beat(progress, .711, .784);
    fill.intensity = blend * 1.55;
    softbox.intensity = blend * 2.55;
    rim.intensity = blend * 1.2;
    ribbon.amount.value = frame.ribbon;
    ribbon.mesh.visible = ribbon.amount.value > 0;
    contour.ink.opacity = beat(progress, .780, .86) * .27;
    contour.lines.visible = contour.ink.opacity > 0;
    for (const [i, figure] of miniatures.entries()) {
      figure.group.visible = frame.ribbon >= spiral.roles[i] + .025;
      if (figure.group.visible) figure.update(seconds, i === activeRole);
    }
  }
  return { world, anchors: miniatures.map(figure => figure.group), envelopes: miniatures.map(figure => figure.envelope),
    ribbon: ribbon.mesh, brain: brain.group, neurons: brain.neurons, update };
}
