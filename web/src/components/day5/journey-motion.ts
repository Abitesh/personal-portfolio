export const clamp01 = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
export function journeyProgress(top: number, regionHeight: number, stageHeight: number) {
  return clamp01(-top / Math.max(1, regionHeight - stageHeight));
}
export function journeyIndex(progress: number, count: number) {
  return Math.min(Math.max(0, count - 1), Math.floor(clamp01(progress) * count));
}
export function clipProgress(index: number, count: number) {
  return clamp01((index + .5) / Math.max(1, count));
}
export function inquiryURL(recipient: string, visitor: string) {
  return `mailto:${recipient}?subject=${encodeURIComponent('Video editing project inquiry')}&body=${encodeURIComponent(`Hello,\n\nI would like to discuss a video editing project.\n\nProject idea:\nTimeline:\n\nMy email: ${visitor}\n`)}`;
}

// A transition straddles each clip boundary. The rest of each clip is a
// stable viewing interval. Both directions use the same scroll distance.
export const TRANSITION_HALF = .225; // in units of one clip
export const OUTGOING_SHARE = .36;
export type Direction = 1 | -1;
export type JourneyPose = {
  slot: number; stable: boolean;
  photoY: number; videoX: number; mediaScale: number; mediaOpacity: number;
  headingProgress: number; headingOpacity: number; headingX: number;
  titleProgress: number; descriptionProgress: number;
  titleOpacity: number; descriptionOpacity: number; titleY: number; descriptionY: number;
};
export type JourneySample = {
  progress: number; direction: Direction; boundary: number | null;
  lower: number; upper: number; paletteMix: number; pose: JourneyPose;
};
export type JourneyMotion = JourneySample & {
  bridge?: { start: number; distance: number; pose: JourneyPose };
};
const ease = (p: number) => { const t = clamp01(p); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const windowProgress = (p: number, start: number, end: number) => clamp01((p - start) / (end - start));

export function incomingChoreography(progress: number) {
  const p = clamp01(progress);
  return {
    media: windowProgress(p, 0, .8), heading: p,
    title: windowProgress(p, .64, .88), description: windowProgress(p, .832, 1),
  };
}
export function characterProgress(progress: number, character: number, length: number) {
  // Keep 38% of the normalized entrance for each letter's movement.
  const start = .62 * character / Math.max(1, length - 1);
  return ease(windowProgress(progress, start, start + .38));
}
function rest(slot: number): JourneyPose {
  return { slot, stable: true, photoY: 0, videoX: 0, mediaScale: 1, mediaOpacity: 1,
    headingProgress: 1, headingOpacity: 1, headingX: 0, titleProgress: 1, descriptionProgress: 1,
    titleOpacity: 1, descriptionOpacity: 1, titleY: 0, descriptionY: 0 };
}
function incoming(slot: number, progress: number): JourneyPose {
  const p = incomingChoreography(progress), m = ease(p.media), t = ease(p.title), d = ease(p.description);
  return { ...rest(slot), stable: false, photoY: 112 * (1 - m), videoX: 112 * (1 - m),
    mediaScale: .8 + .2 * m, mediaOpacity: m, headingProgress: p.heading,
    titleProgress: p.title, descriptionProgress: p.description, titleOpacity: t, descriptionOpacity: d,
    titleY: 18 * (1 - t), descriptionY: 10 * (1 - d) };
}
function outgoing(slot: number, progress: number): JourneyPose {
  const p = ease(progress), alpha = 1 - p;
  return { ...rest(slot), stable: false, photoY: -112 * p, videoX: 112 * p,
    mediaScale: 1 - .2 * p, mediaOpacity: alpha, headingOpacity: alpha, headingX: 12 * p,
    titleOpacity: alpha, descriptionOpacity: alpha, titleY: -10 * p, descriptionY: -6 * p };
}
export function journeySample(progress: number, count: number, direction: Direction = 1, reduced = false): JourneySample {
  const p = clamp01(progress), clips = Math.max(1, count), scaled = p * clips;
  const slot = journeyIndex(p, clips), edge = Math.round(scaled);
  if (reduced || edge <= 0 || edge >= clips || Math.abs(scaled - edge) >= TRANSITION_HALF - 1e-9) {
    return { progress: p, direction, boundary: null, lower: slot, upper: slot, paletteMix: 0, pose: rest(slot) };
  }
  const fraction = windowProgress(scaled, edge - TRANSITION_HALF, edge + TRANSITION_HALF);
  const q = direction === 1 ? fraction : 1 - fraction;
  const from = direction === 1 ? edge - 1 : edge, to = direction === 1 ? edge : edge - 1;
  const pose = q < OUTGOING_SHARE ? outgoing(from, q / OUTGOING_SHARE) : incoming(to, windowProgress(q, OUTGOING_SHARE, 1));
  return { progress: p, direction, boundary: edge, lower: edge - 1, upper: edge, paletteMix: ease(fraction), pose };
}
const poseFields = ['photoY', 'videoX', 'mediaScale', 'mediaOpacity', 'headingProgress', 'headingOpacity', 'headingX', 'titleProgress', 'descriptionProgress', 'titleOpacity', 'descriptionOpacity', 'titleY', 'descriptionY'] as const;
function blendPose(a: JourneyPose, b: JourneyPose, progress: number): JourneyPose {
  const t = ease(progress);
  const result = { ...b, stable: false };
  for (const key of poseFields) result[key] = lerp(a[key], b[key], t);
  return result;
}
function bridgePose(a: JourneyPose, b: JourneyPose, progress: number): JourneyPose {
  if (a.slot === b.slot) return blendPose(a, b, progress);
  // If reversal changes the visible slot, perform a non-overlapping handover
  // instead of flashing a different fully opaque layer at the same position.
  if (progress < .5) return blendPose(a, outgoing(a.slot, 1), progress * 2);
  const hidden = { ...incoming(b.slot, 0), headingOpacity: 0 };
  return blendPose(hidden, b, (progress - .5) * 2);
}
export function advanceJourney(previous: JourneyMotion | null, progress: number, count: number, reduced = false): JourneyMotion {
  const p = clamp01(progress), delta = previous ? p - previous.progress : 0;
  const direction: Direction = delta === 0 ? previous?.direction ?? 1 : delta > 0 ? 1 : -1;
  const next = journeySample(p, count, direction, reduced);
  if (!previous || reduced || next.boundary === null || previous.boundary !== next.boundary) return next;
  let bridge = previous.bridge;
  if (direction !== previous.direction) {
    // Reversal is path-dependent: a strictly reversible transform cannot also
    // enter from below in both directions. Retarget over a short scroll distance,
    // not wall-clock time, preserving the last visible pose at the reversal.
    const edge = (next.boundary + direction * TRANSITION_HALF) / Math.max(1, count);
    bridge = { start: previous.progress, distance: Math.max(1e-6, Math.min(.012, Math.abs(edge - previous.progress))), pose: previous.pose };
  }
  if (!bridge) return next;
  const t = clamp01(Math.abs(p - bridge.start) / bridge.distance);
  if (t >= 1) return next;
  return { ...next, pose: bridgePose(bridge.pose, next.pose, t), bridge };
}
export function mixHex(a: string, b: string, progress: number) {
  const t = clamp01(progress);
  if (t === 0 || a === b) return a;
  if (t === 1) return b;
  const channel = (value: string, offset: number) => parseInt(value.slice(offset, offset + 2), 16);
  return `#${[1, 3, 5].map(offset => Math.round(lerp(channel(a, offset), channel(b, offset), t)).toString(16).padStart(2, '0')).join('')}`;
}
export function rulerProgress(x: number, left: number, width: number) {
  return clamp01((x - left) / Math.max(1, width));
}

export function layerTransform(kind: 'photo' | 'video', pose: JourneyPose) {
  return kind === 'photo' ? `translate3d(0,${pose.photoY}%,0) scale(${pose.mediaScale})` : `translate3d(${pose.videoX}%,0,0) scale(${pose.mediaScale})`;
}
