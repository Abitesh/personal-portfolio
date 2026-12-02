import type { CityData } from './cinematic';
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

export type NpcId = keyof typeof npcPlacements;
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
};

export function npcAnchor(city: CityData, id: NpcId) {
  const placement: Placement = npcPlacements[id];
  const street = streetCoordinates(city);
  return {
    ...placement,
    from: street.at(...placement.at),
    to: placement.walkTo ? street.at(...placement.walkTo) : undefined,
    ground: city.ground + placement.level,
    yaw: placement.yaw + street.yaw,
  };
}
