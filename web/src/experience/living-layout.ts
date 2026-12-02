import type { LivingId } from './living-assets';

type Building = { id: LivingId; s: number; o: number; width: number; depth: number; height: number; angle?: number };

export const schoolCampus = { s: 257, o: 39, width: 351.65, depth: 346.31, height: 20.09 };
export const foregroundVending = { s: 15.56, o: 34.66, width: 1.53, depth: .94 };
const totoroPosition = { s: 22.62, o: 28.03 };
export const totoroSite = { ...totoroPosition, yaw: Math.atan2(36 - totoroPosition.o, 18 - totoroPosition.s) };

export const livingBuildings: readonly Building[] = [
  { id: 'tower', s: 153.5, o: -261.8, width: 73, depth: 73, height: 283 },
  { id: 'tower-dark', s: 178, o: 235, width: 25, depth: 24, height: 91 },
  { id: 'midrise', s: 86, o: -57, width: 25, depth: 17, height: 39 },
  { id: 'bricks', s: 44, o: 88, width: 24, depth: 19, height: 32, angle: Math.PI / 2 },
  { id: 'corner', s: 36, o: 64, width: 22, depth: 17, height: 20 },
  { id: 'podium', s: 62, o: 110, width: 32, depth: 24, height: 37 },
  { id: 'midrise', s: 39, o: 152, width: 25, depth: 20, height: 31, angle: Math.PI },
  { id: 'bricks', s: 194, o: -155, width: 26, depth: 20, height: 35 },
  { id: 'avenue-loft', s: 139, o: 229, width: 23, depth: 16, height: 47 },
  { id: 'avenue-tower', s: -26, o: 174, width: 28, depth: 72, height: 80 },
  { id: 'shop-stone', s: 31.1, o: -18, width: 9.7, depth: 8.9, height: 12.3 },
  { id: 'shop-glass', s: 31.2, o: -5.4, width: 10.6, depth: 9.1, height: 15.4, angle: Math.PI / 2 },
  { id: 'shop-brick', s: 31.3, o: 7.4, width: 11.1, depth: 9.4, height: 11.6 },
  { id: 'avenue-loft', s: 41.4, o: 281.5, width: 18, depth: 15, height: 32 },
  { id: 'avenue-tower', s: 82.7, o: 308.3, width: 18, depth: 12, height: 58 },
  { id: 'avenue-terrace', s: -50.5, o: 347.7, width: 23, depth: 20, height: 46, angle: Math.PI / 2 },
  { id: 'podium', s: 39.7, o: 411.6, width: 23, depth: 23, height: 42 },
  { id: 'shop-stone', s: 85.1, o: 348.3, width: 23, depth: 20, height: 51 },
  { id: 'shop-brick', s: -49, o: 411.4, width: 17, depth: 23, height: 26, angle: Math.PI / 2 },
  { id: 'school', ...schoolCampus },
];

export const marketLocation = { s: -21.1, o: -3.56, height: 2.85 };
export const vendingLocation = { s: -17.3, o: -2.61, height: 1.98 };
export const ryukLocation = { s: 23.7, o: 35.1, height: 1.96 };
export const secondaryParking = [
  { id: 'taxi', s: -67, o: 114.75, heading: Math.PI },
  { id: 'supercar', s: -43, o: 129.9, heading: 0 },
] as const;

export const benchLocations = [
  { s: 21.47, o: 28.2, angle: -Math.PI / 2 - .14 }, { s: 21.62, o: 40.88, angle: -Math.PI / 2 + .08 }, { s: 21.35, o: 47.1, angle: -Math.PI / 2 + .08 },
];
// Inner street-facing corners of the surveyed roof polygons. The inset keeps the paws on the deck.
export const districtRoof = {
  rathalos: { s: -18.8, o: 31, level: 104.834, width: 18, yaw: -Math.PI / 4 },
  wyvern: { s: -17, o: -16.4, level: 45.604, width: 15, yaw: Math.PI / 4 },
};
export const flight = {
  station: 4.5, turnRadius: 3.65, near: 45, far: 91, altitude: 9.25,
  metresPerSecond: 6.7, enter: .442, wingbeatHz: 1.65,
};

export function onCampus(s: number, o: number, depth = 0, width = 0) {
  return Math.abs(s - schoolCampus.s) < (schoolCampus.depth + depth) / 2 &&
    Math.abs(o - schoolCampus.o) < (schoolCampus.width + width) / 2;
}

export function onLivingPlot(s: number, o: number, depth: number, width: number) {
  return livingBuildings.some(plot =>
    Math.abs(plot.s - s) < (plot.depth + depth) / 2 + 1.5 &&
    Math.abs(plot.o - o) < (plot.width + width) / 2 + 1.5);
}

export function inReplacedMass(s: number, o: number, y: number, offset: number) {
  const tower = livingBuildings[0];
  if (offset >= 11916 && offset < 12636) return true; // Surveyed wing identified from desktop-480's annotated sightline.
  if (y > 2 && Math.abs(tower.s - s) < 38.2 && Math.abs(tower.o - o) < 38.2) return true;
  return onCampus(s, o);
}
