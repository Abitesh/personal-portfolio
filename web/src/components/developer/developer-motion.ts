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
  gardenApproach: 307, gardenNear: 372,
  projectsEnter: 380, projects: 439, projectsExit: 545, projectsGone: 610,
  house: 770, door: 875, threshold: 945, interior: 1015,
  push: 1100, interiorHold: 1230, technical: 1340, galleryRing: 1450,
  galleryReady: 1500, end: 1640,
} as const;
export const houseZ = 22;
export const oikawaPosition = {x:0, z:8.85, height:1.86} as const;
export const hachimanPosition = {x:0, z:27.392, height:1.87} as const;
export const lanternPositions = [{x:-1.56,z:11.8},{x:1.56,z:12.2}] as const;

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
  const gardenApproach = between(d, timeline.gardenApproach, timeline.gardenNear);
  const approach = between(d, timeline.projectsGone, timeline.house);
  const door = between(d, timeline.house, timeline.door);
  const threshold = between(d, timeline.door, timeline.threshold);
  const inside = between(d, timeline.threshold, timeline.interior - 28);
  const hachiman = between(d, timeline.interior - 28, timeline.interior);
  const typography = between(d, timeline.interior - 5, timeline.interior + 32);
  const push = between(d, timeline.interior, timeline.push);
  const technical = between(d, timeline.interiorHold, timeline.technical);
  const z = mix(-5.3, 3.1, pass) + 1.64 * gardenApproach + 14.26 * approach + 1.8 * door + 3.6 * threshold + .52 * push;
  // Start on-axis behind Oikawa and step to his left well before drawing level.
  const x = -1.03 * between(z, 4.74, 8.2) * (1 - between(z, 10, 17.6));
  return {d, gate, pass, garden, gardenApproach, approach, door, threshold, inside, hachiman, typography, push, technical, x, z};
}

export function technicalSample(distance: number, count: number) {
  const cover = sceneSample(distance).technical;
  const ring = linear(distance, timeline.technical, timeline.galleryRing);
  return {
    cover,
    curve: 30 * cover * (1 - cover),
    cards: Array.from({length:count}, (_, index) => ease((ring-index*.065)/.34)),
    label: between(distance, 1444, 1457),
    title: between(distance, 1453, 1475),
    description: between(distance, 1468, 1490),
    link: between(distance, 1481, timeline.galleryReady),
    ready: distance >= timeline.galleryReady - .25,
  };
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

export function ringLayout(width: number, height: number, count: number) {
  // Keep the rotated and magnified outer corners inside the shorter axis.
  // The width ratio also leaves breathing room at the inner caption edges.
  const radius = Math.max(1, (Math.min(width, height - 44) / 2 - 14) / 1.50);
  const cardWidth = Math.min(128, radius * .34);
  const step = 2 * Math.PI / count;
  const cards = Array.from({length:count}, (_, index) => {
    const theta = index * step;
    const dx = Math.sin(theta), dy = -Math.cos(theta);
    return {x:dx*radius,y:dy*radius,dx,dy,rotation:index*360/count};
  });
  return {cardWidth,radius,step,cards,compact:cardWidth < 34 || height < 410};
}

export function dockInfluence(layout: ReturnType<typeof ringLayout>, index: number, point: {x:number;y:number} | null) {
  if (!point) return 0;
  const radial = Math.hypot(point.x,point.y) / layout.radius;
  const strength = ease((radial-.60)/.22) * (1-ease((radial-1.46)/.28));
  const angle = Math.atan2(point.x,-point.y);
  const delta = angle - index * layout.step;
  const distance = Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta))) / layout.step;
  const stops = [.35,.15,.05,0] as const;
  const start = Math.min(2, Math.floor(distance));
  return strength * mix(stops[start],stops[start+1],ease(distance-start));
}

export function dockTransform(layout: ReturnType<typeof ringLayout>, index: number, influence: number) {
  const {x,y,dx,dy,rotation} = layout.cards[index];
  const travel = layout.cardWidth * .30 * influence;
  return {x:x+dx*travel,y:y+dy*travel,rotation,scale:1+influence};
}
