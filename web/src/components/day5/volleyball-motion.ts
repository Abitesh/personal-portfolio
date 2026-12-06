import type { PlayerId, Team, Zone } from '../../content/volleyball-world';
export const clamp = (n: number) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
// A faces up; B faces down. Each six-zone pattern is a 180-degree rotation.
const lower: Record<Zone, readonly [number, number]> = { 1:[5/6,.82],2:[5/6,.585],3:[.5,.585],4:[1/6,.585],5:[1/6,.82],6:[.5,.82] };
export function courtPosition(team: Team, zone: Zone) {
  const [x,y] = lower[zone]; return team === 'A' ? {x,y} : {x:1-x,y:1-y};
}
export function nextPlayer(current: PlayerId, requested: PlayerId) { return current === requested ? null : requested; }
export function damp(current: number, goal: number, dt: number, timeConstant = 85) {
  if (Math.abs(current-goal) < .08) return goal;
  return current + (goal-current) * (1-Math.exp(-Math.max(0,Math.min(64,dt))/timeConstant));
}
export function storyGeometry(width: number, height: number, trackWidth: number) {
  const h = Math.max(1,height), horizontal = Math.max(0,trackWidth-width);
  // Two curved cream traversals, a grid interval, a curved final reveal and a hold.
  return { h, horizontal, technicalIn: .85*h, technicalHold: .65*h, technicalOut: .85*h, archive: 1.45*h, finaleIn: .9*h, finaleHold: .45*h, total: horizontal+5.15*h };
}
export function storySample(distance: number, g: ReturnType<typeof storyGeometry>) {
  let d = Math.max(0,Math.min(g.total,distance));
  const x = Math.min(d,g.horizontal); d -= g.horizontal;
  const creamIn = clamp(d/g.technicalIn); d -= g.technicalIn+g.technicalHold;
  const creamOut = clamp(d/g.technicalOut); d -= g.technicalOut;
  const archive = clamp(d/g.archive); d -= g.archive;
  const finale = clamp(d/g.finaleIn);
  const phase = finale>0 ? 'finale' : creamOut>=1 ? 'archive' : creamIn>0 ? 'technical' : 'rally';
  return { x, creamIn, creamOut, archive, finale, phase, progress: clamp(distance/g.total) };
}
export function panelCover(top: number, height: number) { return clamp(1-top/Math.max(1,height)); }

// The selector and the court share the same ordered roster.
export function browsePlayer<T>(roster: readonly T[], index: number, direction: -1 | 1): T {
  return roster[((index+direction)%roster.length+roster.length)%roster.length];
}
export function circleRadius(width: number, height: number) { return Math.ceil(Math.hypot(width,height)/2)+2; }
export function jerseyEntrance(top: number, height: number) { return clamp(1-top/Math.max(1,height)); }

// Positions uses the same measured-stage principle as the technical panel,
// with a separate, longer hold. Native distance never snaps to visual arrival.
export const positionsTiming = { entrance: 1, hold: 1.2, arrival: .92 } as const;
export function positionsGeometry(height: number) {
  const h = Math.max(1, height), entrance = h * positionsTiming.entrance, hold = h * positionsTiming.hold;
  return { h, entrance, hold, travel: entrance + hold, total: h + entrance + hold };
}
export function positionsSample(distance: number, g: ReturnType<typeof positionsGeometry>) {
  const native = clamp(distance / g.entrance);
  return { native, cover: clamp(native / positionsTiming.arrival), hold: clamp((distance-g.entrance)/g.hold) };
}
// Only a confirmed introduction may reclaim viewing space, never a wheel
// gesture or an explicit chapter navigation. Leave at least half the hold.
export function positionsCourtDistance(distance: number, g: ReturnType<typeof positionsGeometry>) {
  return distance < g.entrance * positionsTiming.arrival ? g.entrance : Math.min(g.entrance+g.hold/2, distance);
}
