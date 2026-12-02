import type { CityData } from './cinematic';
import { marketLocation, ryukLocation, totoroSite, vendingLocation } from './living-layout';
import { streetCoordinates } from './city-streets';

export const npcPlacements = {
  naruto: { at: [19.18, 37.2], walkTo: [19.18, 33.5], level: .06, height: 1.69, yaw: 0, pace: .78, stride: .79, range: 28, leaveBy: .62 },
  gojo: { at: [12.5, 24.45], walkTo: [15.35, 27.62], level: .07, height: 1.92, yaw: 0, pace: .69, stride: .83, range: 28 },
  goku: { at: [-19.75, -.56], level: .04, height: 1.78, yaw: 2.65 },
  'all-might': { at: [-16.95, 21.24], level: .04, height: 2.31, yaw: 3.94 },
  'sailor-moon': { at: [-12.9, 21.77], level: .04, height: 1.75, yaw: 3.83 },
  doraemon: { at: [-21.15, -.55], level: .04, height: .96, yaw: 2.87 },
  totoro: { at: [22.24, 29.65], level: .04, height: 2.48, yaw: 3.6, range: 28 },
  jotaro: { at: [-27.4, -.33], level: .04, height: 1.93, yaw: 2.63 },
  ryuk: { at: [21.35, 42.05], level: .04, height: 2.59, yaw: 3.78, range: 28 },
} as const;

export type NpcId = keyof typeof npcPlacements | 'chainsaw' | 'conan' | 'yugi' | 'ichigo' | 'eva';
export const npcIds = Object.keys(npcPlacements) as NpcId[];
export const perchHeight = 1.67;

type Placement = {
  at: readonly [number, number];
  walkTo?: readonly [number, number];
  level: number;
  height: number;
  yaw: number;
  pace?: number;
  stride?: number;
  range?: number;
  leaveBy?: number;
  crossing?: number;
  phase?: number;
  seat?: number;
  enterAt?: number;
};

const livingPlacements: Partial<Record<NpcId, Placement>> = {
  naruto: { ...npcPlacements.naruto, leaveBy: undefined },
  gojo: { at: [-7.25, 39.1], walkTo: [-7.25, 45.7], level: .06, height: 1.92, yaw: 0, pace: .92, stride: .87, phase: 2.1 },
  goku: { at: [-19.8, -.62], walkTo: [-13.4, -.62], level: .06, height: 1.78, yaw: 0, pace: .98, stride: .85 },
  'all-might': { at: [-9.8, 21.8], walkTo: [-9.8, -.68], level: .036, height: 2.31, yaw: 3.94, stride: 1.10, crossing: 0 },
  'sailor-moon': { at: [-8.9, 21.65], walkTo: [-8.9, -.61], level: .036, height: 1.75, yaw: 3.83, stride: .88, crossing: .7 },
  jotaro: { at: [marketLocation.s + .33, marketLocation.o - .44], level: .062, height: 1.93, yaw: 2.51, seat: .56 },
  doraemon: { at: [vendingLocation.s + .05, vendingLocation.o + .14], level: .048, height: .96,
    yaw: 2.38, seat: vendingLocation.height },
  totoro: { at: [totoroSite.s, totoroSite.o], level: .047, height: 2.23, yaw: totoroSite.yaw, range: 28 },
  ryuk: { at: [ryukLocation.s, ryukLocation.o], level: .045, height: 2.59, yaw: 4.32, range: 31 },
  conan: { at: [-31.6, 21.63], walkTo: [-24.6, 21.63], level: .06, height: 1.27, yaw: 0, stride: .65, pace: .83, phase: 1.8 },
  yugi: { at: [-8.86, 34.7], walkTo: [-8.86, 28.1], level: .058, height: 1.59, yaw: 0, stride: .74, pace: .81, phase: 2.8 },
  // The entrance camera cuts diagonally across the connector. Use the adjoining
  // pedestrian path so the camera can pass this actor without a visibility cut.
  chainsaw: { at: [19.2, 29.55], walkTo: [19.3, 31.7], level: .069, height: 1.82, yaw: 0, stride: .82, pace: .86, phase: 1.5 },
  ichigo: { at: [16.63, 43], walkTo: [16.63, 38.52], level: .061, height: 2.04, yaw: 0, stride: .81, pace: .82, phase: 3.1, leaveBy: .60 },
  eva: { at: [-5.9, 22.65], walkTo: [7.1, 22.65], level: .04, height: 6.4, yaw: 0, stride: 2.15, pace: 1.16, range: 70, phase: 3.1 },
};

export function npcAnchor(city: CityData, id: NpcId, living = false) {
  const placement = (living ? livingPlacements[id] : undefined) ?? npcPlacements[id as keyof typeof npcPlacements] as Placement | undefined;
  if (!placement) throw new Error('No cinematic placement for ' + id);
  const street = streetCoordinates(city);
  return {
    ...placement,
    from: street.at(...placement.at),
    to: placement.walkTo ? street.at(...placement.walkTo) : undefined,
    ground: city.ground + placement.level,
    yaw: placement.yaw + street.yaw,
  };
}
