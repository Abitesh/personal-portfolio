/** Scroll positions are normalized against the cinematic, excluding the final HTML sections. */
export type Vec3 = readonly [number, number, number];
export const shots = [
  { start: 0, label: 'Formation' }, { start: .10, label: 'Sakura-dori' },
  { start: .23, label: 'Descent' }, { start: .37, label: 'Finding the character' },
  { start: .47, label: 'Shoes to face' }, { start: .58, label: 'Portrait' },
  { start: .64, label: 'Side profile' }, { start: .70, label: 'Dissolve' },
  { start: .77, label: 'Brain exhibition' }, { start: .83, label: 'Four worlds' },
] as const;

export function clamp(value: number): number { return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0; }
export function ramp(value: number, from: number, to: number): number { return clamp((value - from) / (to - from)); }
export function smooth(value: number): number { const t = clamp(value); return t * t * (3 - 2 * t); }
export function shotAt(progress: number): number {
  const p = clamp(progress);
  return shots.reduce((index, shot, i) => p >= shot.start ? i : index, 0);
}
export function showPortrait(progress: number): boolean { return progress >= .58 && progress < .70; }

// Proxy scene coordinates; final asset bounds and framing will determine replacement keys.
const keys: ReadonlyArray<{ at: number; position: Vec3; target: Vec3 }> = [
  { at: 0, position: [25, 28, 30], target: [0, 1, 0] },
  { at: .10, position: [18, 22, 24], target: [0, 1, 0] },
  { at: .23, position: [10, 17, 21], target: [0, 1, 0] },
  { at: .37, position: [3, 5, 10], target: [0, 1, 1] },
  { at: .47, position: [0, .65, 5], target: [0, .4, 1] },
  { at: .58, position: [0, 1.85, 3.7], target: [0, 1.85, 1] },
  { at: .64, position: [0, 1.85, 3.1], target: [0, 1.85, 1] },
  { at: .70, position: [2.2, 1.85, 1.25], target: [0, 1.85, 1] },
  { at: .77, position: [3.4, 2.3, 3.4], target: [0, 1.85, 1] },
  { at: .83, position: [6, 4, 7], target: [0, 1.8, 1] },
];
function interpolate(a: Vec3, b: Vec3, t: number): Vec3 { return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t]; }
export function cameraAt(progress: number): { position: Vec3; target: Vec3 } {
  const p = clamp(progress);
  if (p >= .83) {
    const t = ramp(p, .83, 1);
    const angle = Math.atan2(6, 6) + t * Math.PI * 2;
    const radius = Math.hypot(6, 6);
    return { position: [Math.sin(angle)*radius, 4-2.3*t, 1+Math.cos(angle)*radius], target: [0, 1.8-.6*t, 1] };
  }
  const next = keys.findIndex(key => key.at > p);
  const a = keys[Math.max(0, next-1)];
  const b = keys[next];
  const t = smooth(ramp(p, a.at, b.at));
  return { position: interpolate(a.position,b.position,t), target: interpolate(a.target,b.target,t) };
}
