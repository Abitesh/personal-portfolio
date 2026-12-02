import type { Vec3 } from './timeline';

export type CityKey = { at: number; position: Vec3; target: Vec3 };
export type CityData = {
  keys: CityKey[];
  walk: [Vec3, Vec3];
  ground: number;
  bounds: [number, number, number, number];
  vertices: number[];
  normals: number[];
  trees: Vec3[];
  people: { street: string; start: Vec3; end: Vec3; phase: number; color: Vec3 }[];
  roadTriangles: number[];
  cars: { kind: 'taxi' | 'sport'; position: Vec3; heading: Vec3 }[];
  sidewalks: Vec3[][];
  grass: Vec3[][];
  water: Vec3[];
  walkStart: number;
  walkEnd: number;
  materialURLs: Record<string, string>;
};

export const assetsOrigin = 'http://127.0.0.1:3310';
export const portrait = .62;
export const hubStart = .84;
export const hubOrbitStart = .869;
export const chapters = [
  { start: 0, name: 'City formation' },
  { start: .11, name: 'Aerial glide' },
  { start: .35, name: 'Street level' },
  { start: .53, name: 'Sakura path' },
  { start: portrait, name: 'Portrait' },
  { start: .68, name: 'Right profile' },
  { start: .73, name: 'Inside the mind' },
  { start: .80, name: 'The spiral' },
  { start: hubStart, name: 'Four worlds' },
] as const;

export const spiral = {
  radius: 2.15,
  width: .96,
  thickness: .17,
  turns: 1.56,
  height: 3.75,
  top: 2.03,
  startAngle: -.4,
  roles: [.13, .36, .60, .84],
} as const;

export const unit = (x: number) => Math.max(0, Math.min(1, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const between = (x: number, start: number, end: number) => unit((x - start) / (end - start));
export const ease = (x: number) => {
  const t = unit(x);
  return t * t * (3 - 2 * t);
};
export const beat = (x: number, start: number, end: number) => ease(between(x, start, end));
export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => a.map((value, i) => mix(value, b[i], t)) as unknown as Vec3;
export const seeded = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function cityTime(progress: number) {
  // Hold the approved wide frame while its mesh assembles, then rescale the
  // complete approved glide/street interval uniformly through the portrait.
  return progress < .11
    ? mix(-.15, -.10, between(progress, 0, .11))
    : mix(-.10, .58, between(progress, .11, portrait));
}

export function approvedCamera(keys: readonly CityKey[], time: number) {
  const index = keys.findIndex(key => key.at > time);
  const a = keys[Math.max(0, index - 1)];
  const b = keys[index];
  const q = b ? between(time, a.at, b.at) : 0;
  const travel = b && a.at >= .29 && b.at <= .48 ? .75 * q + .25 * ease(q) : ease(q);
  const focal = mix(1.7320508075688772, 2.605089, beat(time, -.10, 0));
  return {
    position: b ? lerp3(a.position, b.position, travel) : keys[keys.length - 1].position,
    target: b ? lerp3(a.target, b.target, travel) : keys[keys.length - 1].target,
    fov: 360 * Math.atan(1 / focal) / Math.PI,
  };
}

export function spiralPoint(t: number, offset = 0): Vec3 {
  const angle = spiral.startAngle + t * spiral.turns * Math.PI * 2;
  return [Math.sin(angle) * (spiral.radius + offset),
    spiral.top - t * spiral.height, Math.cos(angle) * (spiral.radius + offset)];
}

export const mindTiming = {
  profileStart: .657,
  approachStart: .700,
  approachEnd: .766,
  revealStart: .772,
  revealEnd: hubOrbitStart,
  hubBrainScale: 12.4 * 1.10,
  // Side-profile head depth is about .247 m. Keep the supplied brain at 90% of it.
  anatomicalBrainScale: .222 / .151,
  formationStart: .701,
  faceComplete: .751,
  exteriorComplete: .773,
  brainDistance: .237,
  compactBrainDistance: .279,
} as const;

export function mindFrame(progress: number, anatomicalScale = 1) {
  const reveal = beat(progress, mindTiming.revealStart, mindTiming.revealEnd);
  const face = beat(progress, mindTiming.formationStart, mindTiming.faceComplete);
  const neural = between(face, .25, 1);
  const surface = .30 * beat(neural, .60, .90) + .45 * beat(neural, .90, 1);
  const remaining = beat(progress, mindTiming.faceComplete, mindTiming.exteriorComplete);
  return {
    title: 1 - beat(progress, .649, .689),
    face,
    hair: face * (.88 + .12 * face),
    brain: surface + .25 * remaining,
    neural,
    body: beat(progress, .720, .771),
    exterior: beat(progress, .722, mindTiming.exteriorComplete),
    sky: beat(progress, .723, .773),
    ribbon: beat(progress, .792, .852),
    reveal,
    brainScale: mix(anatomicalScale, mindTiming.hubBrainScale, reveal),
  };
}

export type MindFrame = ReturnType<typeof mindFrame>;
