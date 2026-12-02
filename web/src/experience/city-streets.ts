import type { CityData } from './cinematic';

export type Point = readonly [number, number];
type Triangle = readonly [Point, Point, Point];
const stride = 32;
const cross = (a: Point, b: Point, p: Point) =>
  (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

export function triangleSurface(values: ArrayLike<number>) {
  const cells = new Map<string, Triangle[]>();
  for (let i = 0; i < values.length; i += 9) {
    const a: Point = [values[i], values[i + 2]];
    const b: Point = [values[i + 3], values[i + 5]];
    const c: Point = [values[i + 6], values[i + 8]];
    if (Math.abs(cross(a, b, c)) < .04) continue;
    const points = [a, b, c] as const;
    const grid = (axis: 0 | 1) => points.map(p => Math.floor(p[axis] / stride));
    const x = grid(0), z = grid(1);
    for (let ix = Math.min(...x); ix <= Math.max(...x); ix++) {
      for (let iz = Math.min(...z); iz <= Math.max(...z); iz++) {
        const key = ix + ',' + iz;
        const bucket = cells.get(key) ?? [];
        bucket.push(points);
        cells.set(key, bucket);
      }
    }
  }
  return (x: number, z: number) => (cells.get(Math.floor(x / stride) + ',' + Math.floor(z / stride)) ?? [])
    .some(([a, b, c]) => {
      const p: Point = [x, z];
      const s = cross(a, b, p), t = cross(b, c, p), u = cross(c, a, p);
      return Math.min(s, t, u) >= -.001 || Math.max(s, t, u) <= .001;
    });
}

const forward: Point = [2 / Math.sqrt(13), 3 / Math.sqrt(13)];
const sideways: Point = [forward[1], -forward[0]];

// The approved first street camera follows a line eight metres from its western edge.
export function streetCoordinates(data: Pick<CityData, 'keys'>) {
  const [x, , z] = data.keys[6].position;
  const junction: Point = [x + 14 * forward[0] - 8 * sideways[0], z + 14 * forward[1] - 8 * sideways[1]];
  return {
    at: (s: number, o: number): Point => [
      junction[0] + s * forward[0] + o * sideways[0],
      junction[1] + s * forward[1] + o * sideways[1],
    ],
    local: (x: number, z: number): Point => [
      (x - junction[0]) * forward[0] + (z - junction[1]) * forward[1],
      (x - junction[0]) * sideways[0] + (z - junction[1]) * sideways[1],
    ],
    yaw: Math.atan2(forward[0], forward[1]),
  };
}
