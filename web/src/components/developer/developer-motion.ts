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
  push: 1100, interiorHold: 1230, technical: 1340, end: 1460,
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
  const cardWidth = clamp(Math.min(width * .127, height * .143, 112), 35, 112);
  const rx = Math.max(1, Math.min(width * .385, height * .75, width / 2 - cardWidth * 1.07 - 16));
  const ry = Math.max(1, Math.min(height * .34, width * (width < 650 ? .57 : .31), height / 2 - cardWidth * 1.07 - 25));
  const pitch = 2 * Math.sin(Math.PI / count);
  const cards = Array.from({length:count}, (_, i) => {
    const angle = -Math.PI / 2 + (i + .5) * 2 * Math.PI / count;
    const nx = Math.cos(angle), ny = Math.sin(angle);
    const x = nx * rx, y = ny * ry;
    const radius = Math.hypot(x,y);
    return {x,y,nx,ny,dx:x/radius,dy:y/radius,rotation:nx * (ny < 0 ? 25 : -21)};
  });
  return {cardWidth,rx,ry,pitch,cards};
}

export function dockInfluence(layout: ReturnType<typeof ringLayout>, index: number, point: {x:number;y:number} | null) {
  const {rx,ry,pitch,cards} = layout;
  if (!point) return 0;
  const nx = point.x/rx, ny = point.y/ry;
  const card = cards[index];
  const distance = Math.hypot(nx-card.nx,ny-card.ny)/pitch;
  const falloff = Math.exp(-.94*distance**1.55) * (1-ease((distance-2.25)/.8));
  return ease((Math.hypot(nx,ny)-.45)/.33) * falloff;
}

export function dockTransform(layout: ReturnType<typeof ringLayout>, index: number, influence: number) {
  const {x,y,dx,dy,rotation} = layout.cards[index];
  const travel = Math.min(22,layout.cardWidth*.20) * influence;
  return {x:x+dx*travel,y:y+dy*travel,rotation,scale:1+.42*influence};
}
