// One fractional coordinate drives scroll, dragging, spatial layout and colour.
export const limit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export function resist(v: number, last: number) {
  if (v < 0) return -.32 * (1 - Math.exp(v / .32));
  if (v > last) return last + .32 * (1 - Math.exp((last - v) / .32));
  return v;
}
export const settlePoster = (position: number, velocity: number, last: number) =>
  limit(Math.round(position + limit(velocity, -7, 7) * .19), 0, last);
// Use the right-hand poster of the interval, independent of travel direction.
// Treat tiny numerical discrepancies at exact integer boundaries as the centre.
export const travelIndex = (position: number, last: number) =>
  Math.ceil(limit(position - 1e-6, 0, last));

// The measured responsive spacing (including its height cap) grows by 30%.
export const posterSpacing = (previous: number) => previous * 1.30;

// A deliberate pause before release must not retain stale drag velocity.
// Preserve the complete first sample; decay only after the short release window.
export const releaseVelocity = (velocity: number, ageMs: number) =>
  velocity * limit((145 - Math.max(0, ageMs)) / 65, 0, 1);

// Settling completes at an exact position, not an asymptotic approximation.
export function settlePosition(from: number, to: number, elapsedMs: number) {
  const t = limit(elapsedMs / 650, 0, 1);
  return t === 1 ? to : from + (to - from) * (1 - (1 - t) ** 3);
}
export const damp = (from: number, to: number, rate: number, dt: number) =>
  to + (from - to) * Math.exp(-rate * dt);
export function posterPose(i: number, position: number, width: number, step: number, x: number, y: number, hover: boolean) {
  const d = i - position;
  const distance = Math.abs(d);
  const offset = d * step;
  const localX = limit((x - offset) / Math.max(1, width * .75), -1, 1);
  const localY = limit(y / Math.max(1, width * .9), -1, 1);
  const weight = hover ? (1 / (1 + distance * .75)) * (1 - .42 * Math.abs(localX)) : 0;
  return {
    x: offset + localX * 32 * weight,
    y: localY * 23 * weight + Math.min(distance, 3) * 9,
    z: -Math.min(distance, 4) * 105 + (1 - Math.abs(localX)) * 23 * weight,
    rx: -localY * 15 * weight,
    ry: limit(-d * 15, -47, 47) + localX * 21 * weight,
    rz: limit(-d * 3.3, -11, 11) + (localX - localY) * 2.6 * weight,
    scale: Math.max(.37, 1 - distance * .19),
  };
}
