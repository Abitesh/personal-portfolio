export const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function ease(n: number) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}
export function damp(current: number, target: number, ms: number, tau = 90) {
  return Math.abs(current - target) < .0001 ? target
    : mix(current, target, 1 - Math.exp(-clamp(ms, 0, 64) / tau));
}
const linear = (n: number, a: number, b: number) => clamp((n - a) / (b - a));
const between = (n: number, a: number, b: number) => ease(linear(n, a, b));

// Distances are percentages of the sticky viewport. Holds consume ordinary scroll.
export const timeline = {
  gateStart: 25, gateOpen: 140, gatePass: 220, garden: 300,
  projectsEnter: 320, projects: 395, projectsExit: 545, projectsGone: 610,
  house: 770, door: 875, threshold: 945, interior: 1015,
  push: 1100, interiorHold: 1230, technical: 1340, end: 1460,
} as const;
export const oikawaPosition = {x:0, z:6.85, height:1.86} as const;
export const hachimanPosition = {x:0, z:28.14, height:1.87} as const;

const background = { start: 0, duration: 1180 };
const house = { start: background.start + .7 * background.duration, duration: 1200 };
const left = { start: house.start + .5 * house.duration, duration: 1110 };
const right = { start: left.start + .2 * left.duration, duration: 1070 };
const bushes = { start: right.start, duration: 850 };
const stones = { start: bushes.start + .3 * bushes.duration, duration: 780 };
const oikawa = { start: stones.start + .9 * stones.duration, duration: 640 };
export const gardenCue = { background, house, left, right, bushes, stones, oikawa };
export const gardenDuration = oikawa.start + oikawa.duration;

export function gardenSample(ms: number) {
  const progress = ({start, duration}: {start: number; duration: number}) => linear(ms, start, start + duration);
  return {
    background: progress(background), house: progress(house), left: progress(left),
    right: progress(right), bushes: progress(bushes), stones: progress(stones), oikawa: progress(oikawa),
  };
}

export function sceneSample(distance: number) {
  const d = clamp(distance, 0, timeline.end);
  const gate = between(d, timeline.gateStart, timeline.gateOpen);
  const pass = between(d, timeline.gateOpen, timeline.gatePass);
  const garden = linear(d, timeline.gateOpen, timeline.garden);
  const approach = between(d, timeline.projectsGone, timeline.house);
  const door = between(d, timeline.house, timeline.door);
  const threshold = between(d, timeline.door, timeline.threshold);
  const inside = between(d, timeline.threshold, timeline.interior - 28);
  const hachiman = between(d, timeline.interior - 28, timeline.interior);
  const typography = between(d, timeline.interior - 5, timeline.interior + 32);
  const push = between(d, timeline.interior, timeline.push);
  const technical = between(d, timeline.interiorHold, timeline.technical);
  const z = mix(-5.3, 2.55, pass) + 16.45 * approach + 1.8 * door + 3.6 * threshold + .52 * push;
  // Start on-axis behind Oikawa and step to his left well before drawing level.
  const x = -1.03 * between(z, 2.55, 6.25) * (1 - between(z, 8.4, 17.6));
  return {d, gate, pass, garden, approach, door, threshold, inside, hachiman, typography, push, technical, x, z};
}

export function circlePose(index: number, distance: number, retreat: number) {
  const side = index % 2 === 0 ? -1 : 1;
  const row = Math.floor(index / 2);
  const enter = between(distance, timeline.projectsEnter + row * 9, timeline.projects + row * 5);
  const exit = between(distance, timeline.projectsExit + row * 5, timeline.projectsGone);
  return {
    offset: side * 100 * (1 - enter + exit),
    retreatX: side * 100 * retreat,
    scale: 1 - .2 * retreat,
    opacity: enter * (1 - exit),
    enabled: enter > .96 && exit < .08,
  };
}

export function ringPose(index: number, count: number, angle: number, width: number, height: number) {
  const a = index / count * Math.PI * 2 + angle;
  const radiusX = Math.min(width * .38, height * .68);
  const radiusY = Math.min(height * .34, width * (width < 650 ? .54 : .30));
  const depth = (Math.sin(a) + 1) / 2;
  return {x: Math.cos(a) * radiusX, y: Math.sin(a) * radiusY, scale: .78 + .22 * depth,
    rotation: Math.cos(a) * -16, depth};
}
