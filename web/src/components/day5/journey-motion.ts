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

// Navigation and composition clocks are independent, but only one requested
// edit owns either clock. No per-layer animation queues or completion promises.
export const SCROLL_TRAVEL_FACTOR = .6;
export const SCROLL_IDLE = 150;
export const SETTLE_MS = 450;
export const INTENT_PX = 12;
export const EXIT_MS = 280;
export const PHOTO_MS = 640;
export const HEADING_MS = 800;
export const VIDEO_MS = 640;
export const TITLE_MS = 400;
export const DESCRIPTION_MS = 320;
export type Direction = 1 | -1;
export const ease = (p: number) => { const t = clamp01(p); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const windowProgress = (p: number, start: number, end: number) => clamp01((p - start) / (end - start));
export function characterProgress(progress: number, character: number, length: number) {
  const start = .62 * character / Math.max(1, length - 1);
  return ease(windowProgress(progress, start, start + .38));
}
export function manualClip(progress: number, selected: number, count: number, final = false) {
  const next = journeyIndex(progress, count);
  const edge = Math.max(next, selected) / count;
  return !final && Math.abs(next - selected) === 1 && Math.abs(progress - edge) < .0015 ? selected : next;
}
export type ScrollGesture = { base: number; target: number; start: number; goal: number; direction: Direction; last: number; settle?: { from: number; since: number } };
export function beginGesture(base: number, progress: number, direction: Direction, count: number, now: number): ScrollGesture | null {
  const target = base + direction;
  if (target < 0 || target >= count) return null;
  return { base, target, start: progress, goal: clipProgress(target, count), direction, last: now };
}
export function retargetGesture(gesture: ScrollGesture, progress: number, direction: Direction, count: number, now: number): ScrollGesture {
  if (gesture.direction === direction) return { ...gesture, last: now, settle: undefined };
  const target = gesture.target === gesture.base ? Math.max(0, Math.min(count - 1, gesture.base + direction)) : gesture.base;
  return { ...gesture, target, start: progress, goal: clipProgress(target, count), direction, last: now, settle: undefined };
}
export function boundedGesturePosition(gesture: ScrollGesture, progress: number) {
  return Math.max(Math.min(gesture.start, gesture.goal), Math.min(Math.max(gesture.start, gesture.goal), progress));
}
export function gestureFraction(gesture: ScrollGesture, progress: number) {
  return Math.abs(gesture.goal - gesture.start) < 1e-8 ? 1 : clamp01((progress - gesture.start) / (gesture.goal - gesture.start));
}
export function settlePosition(from: number, to: number, elapsed: number) {
  return lerp(from, to, ease(elapsed / SETTLE_MS));
}
type Phase = 'rest' | 'exit' | 'enter';
type PhotoPose = { slot: number; photoY: number; photoScale: number; photoOpacity: number; headingProgress: number; headingOpacity: number; headingX: number };
type VideoPose = { slot: number; videoX: number; videoScale: number; videoOpacity: number; titleProgress: number; descriptionProgress: number; titleOpacity: number; descriptionOpacity: number; titleY: number; descriptionY: number };
type Channel<P> = { phase: Phase; pose: P; from: P; since: number };
type PhotoChannel = Channel<PhotoPose> & { palette: number[]; fromPalette: number[] };
type VideoChannel = Channel<VideoPose> & { progress: number; last: number; titleSince: number | null };
export type JourneyPose = Omit<PhotoPose, 'slot'> & VideoPose & { photoSlot: number; stable: boolean };
export type JourneyMotion = {
  target: number; phase: Phase; pose: JourneyPose; photo: PhotoChannel; video: VideoChannel;
  palette: number[]; serial: number; videoProgress: number; titleSince: number | null;
};
function restPhoto(slot: number): PhotoPose {
  return { slot, photoY: 0, photoScale: 1, photoOpacity: 1, headingProgress: 1, headingOpacity: 1, headingX: 0 };
}
function restVideo(slot: number): VideoPose {
  return { slot, videoX: 0, videoScale: 1, videoOpacity: 1, titleProgress: 1, descriptionProgress: 1,
    titleOpacity: 1, descriptionOpacity: 1, titleY: 0, descriptionY: 0 };
}
function hiddenPhoto(slot: number): PhotoPose {
  return { ...restPhoto(slot), photoY: 112, photoScale: .8, photoOpacity: 0, headingProgress: 0 };
}
function hiddenVideo(slot: number): VideoPose {
  return { ...restVideo(slot), videoX: 112, videoScale: .8, videoOpacity: 0, titleProgress: 0,
    descriptionProgress: 0, titleOpacity: 0, descriptionOpacity: 0, titleY: 18, descriptionY: 10 };
}
function weights(slot: number, count: number) { return Array.from({ length: count }, (_, i) => Number(i === slot)); }
function restingPhoto(slot: number, count: number, now: number): PhotoChannel {
  const pose = restPhoto(slot), palette = weights(slot, count);
  return { phase: 'rest', pose, from: pose, since: now, palette, fromPalette: palette };
}
function restingVideo(slot: number, now: number): VideoChannel {
  const pose = restVideo(slot);
  return { phase: 'rest', pose, from: pose, since: now, progress: 1, last: now, titleSince: null };
}
function combine(target: number, photo: PhotoChannel, video: VideoChannel, serial: number): JourneyMotion {
  const stable = photo.phase === 'rest' && video.phase === 'rest';
  return { target, phase: video.phase === 'rest' ? photo.phase : video.phase,
    pose: { ...photo.pose, ...video.pose, photoSlot: photo.pose.slot, stable }, photo, video,
    palette: photo.palette, serial, videoProgress: video.progress, titleSince: video.titleSince };
}
function photoPhase(state: PhotoChannel, phase: 'exit' | 'enter', now: number, pose = state.pose): PhotoChannel {
  return { ...state, phase, pose, from: pose, since: now, fromPalette: state.palette };
}
function videoPhase(state: VideoChannel, phase: 'exit' | 'enter', now: number, pose = state.pose): VideoChannel {
  return { ...state, phase, pose, from: pose, since: now, last: now, progress: 0, titleSince: null };
}
function advancePhoto(state: PhotoChannel, target: number, count: number, now: number, changed: boolean): PhotoChannel {
  if (changed && !(state.phase === 'exit' && target !== state.pose.slot)) {
    if (state.phase !== 'rest' || target !== state.pose.slot) state = photoPhase(state, target === state.pose.slot ? 'enter' : 'exit', now);
  }
  const from = state.from, elapsed = Math.max(0, now - state.since);
  if (state.phase === 'rest') return state;
  if (state.phase === 'exit') {
    const q = clamp01(elapsed / EXIT_MS), media = q * q, text = ease(q);
    if (q >= 1) return photoPhase(state, 'enter', now, hiddenPhoto(target));
    return { ...state, pose: { ...from, photoY: lerp(from.photoY, 112, media), photoScale: lerp(from.photoScale, .7, media),
      photoOpacity: from.photoOpacity * (1 - media), headingOpacity: from.headingOpacity * (1 - text), headingX: lerp(from.headingX, 12, text) } };
  }
  const photoQ = clamp01(elapsed / PHOTO_MS), headingQ = clamp01(elapsed / HEADING_MS);
  const media = 1 - (1 - photoQ) ** 3, text = ease(headingQ);
  if (headingQ >= 1 && photoQ >= 1) return restingPhoto(target, count, now);
  return { ...state, pose: { ...restPhoto(target), photoY: lerp(from.photoY, 0, media), photoScale: lerp(from.photoScale, 1, media),
    photoOpacity: lerp(from.photoOpacity, 1, media), headingProgress: lerp(from.headingProgress, 1, headingQ),
    headingOpacity: lerp(from.headingOpacity, 1, text), headingX: lerp(from.headingX, 0, text) },
    palette: state.fromPalette.map((weight, i) => lerp(weight, Number(i === target), text)) };
}
// Native video progress is bounded by the gesture's travel fraction. A slew
// limit keeps large scroll deltas from teleporting media. The photo channel
// never waits for this fraction; both channels share only the requested edit.
function advanceVideo(state: VideoChannel, target: number, now: number, nativeFraction: number | null, changed: boolean): VideoChannel {
  if (changed && !(state.phase === 'exit' && target !== state.pose.slot)) {
    if (state.phase !== 'rest' || target !== state.pose.slot) state = videoPhase(state, target === state.pose.slot ? 'enter' : 'exit', now);
  }
  if (state.phase === 'rest') return state;
  const elapsed = Math.max(0, now - state.since), dt = Math.max(0, now - state.last), from = state.from;
  const desired = nativeFraction === null ? 1 : state.phase === 'exit' ? clamp01(nativeFraction / .4) : windowProgress(nativeFraction, .4, 1);
  const progress = Math.max(state.progress, Math.min(desired, state.progress + dt / (state.phase === 'exit' ? EXIT_MS : VIDEO_MS)));
  if (state.phase === 'exit') {
    const q = clamp01(elapsed / EXIT_MS), text = ease(q), media = ease(progress);
    if (q >= 1 && progress >= 1) return videoPhase(state, 'enter', now, hiddenVideo(target));
    return { ...state, last: now, progress, pose: { ...from,
      videoX: lerp(from.videoX, 112, media), videoScale: lerp(from.videoScale, .8, media), videoOpacity: from.videoOpacity * (1 - media),
      titleOpacity: from.titleOpacity * (1 - text), descriptionOpacity: from.descriptionOpacity * (1 - text),
      titleY: lerp(from.titleY, -10, text), descriptionY: lerp(from.descriptionY, -6, text) } };
  }
  const media = 1 - (1 - progress) ** 3;
  const titleSince = state.titleSince ?? (progress >= .8 || from.titleOpacity > 0 ? now : null);
  const titleElapsed = titleSince === null ? 0 : Math.max(0, now - titleSince);
  const titleQ = clamp01(titleElapsed / TITLE_MS), descQ = clamp01((titleElapsed - .8 * TITLE_MS) / DESCRIPTION_MS);
  const title = ease(titleQ), desc = ease(descQ);
  if (progress >= 1 && titleQ >= 1 && descQ >= 1) return restingVideo(target, now);
  return { ...state, last: now, progress, titleSince, pose: { ...restVideo(target),
    videoX: lerp(from.videoX, 0, media), videoScale: lerp(from.videoScale, 1, media), videoOpacity: lerp(from.videoOpacity, 1, media),
    titleProgress: lerp(from.titleProgress, 1, titleQ), descriptionProgress: lerp(from.descriptionProgress, 1, descQ),
    titleOpacity: lerp(from.titleOpacity, 1, title), descriptionOpacity: lerp(from.descriptionOpacity, 1, desc),
    titleY: lerp(from.titleY, 0, title), descriptionY: lerp(from.descriptionY, 0, desc) } };
}
export function advanceJourney(previous: JourneyMotion | null, target: number, count: number, now: number, nativeFraction: number | null = null, reduced = false): JourneyMotion {
  target = Math.max(0, Math.min(count - 1, target));
  const changed = previous?.target !== target, serial = (previous?.serial ?? 0) + Number(changed);
  if (!previous || reduced) return combine(target, restingPhoto(target, count, now), restingVideo(target, now), serial);
  const photo = advancePhoto(previous.photo, target, count, now, changed);
  const video = advanceVideo(previous.video, target, now, nativeFraction, changed);
  if (!changed && photo === previous.photo && video === previous.video) return previous;
  return combine(target, photo, video, serial);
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
  return kind === 'photo' ? `translate3d(0,${pose.photoY}%,0) scale(${pose.photoScale})` : `translate3d(${pose.videoX}%,0,0) scale(${pose.videoScale})`;
}

// The input burst and the scroll movement are deliberately separate. A late
// inertial event cannot extend the lifetime of a destination's settle clock.
export const WHEEL_GAP = 105;
export const MAX_DRIVE_MS = 180;
export type WheelBurst = { direction: Direction; last: number; magnitude: number; peak: number; total: number; accepted: boolean; decaying: boolean; opposite: number };
export function wheelIntent(previous: WheelBurst | null, delta: number, now: number): { burst: WheelBurst; accepted: boolean; continuation: boolean } {
  const magnitude = Math.abs(delta), direction: Direction = delta > 0 ? 1 : -1;
  const gap = previous ? now - previous.last : Infinity;
  // Accumulate a genuine reversal while filtering a single tiny opposite event.
  const reversal = previous && direction !== previous.direction && gap < WHEEL_GAP ? previous.opposite + magnitude : magnitude;
  if (previous && previous.accepted && direction !== previous.direction && reversal < INTENT_PX && gap < WHEEL_GAP) {
    return { burst: { ...previous, opposite: reversal }, accepted: false, continuation: false };
  }
  const renewed = previous && previous.accepted && previous.decaying && gap >= 24 &&
    magnitude >= Math.max(INTENT_PX, previous.magnitude * 2.5, previous.peak * .35);
  // A delayed weaker sample can be the start of inertia even if no decay
  // was observed yet. Large, near-identical pixel deltas can also be a
  // single burst delivered across a busy frame; keep that envelope short.
  // Smaller discrete gestures still use WHEEL_GAP and renewed effort.
  const sameDirection = previous && direction === previous.direction;
  const weakTail = sameDirection && previous.accepted && gap < 260 &&
    (magnitude < Math.max(INTENT_PX, previous.peak * .15) ||
      (previous.decaying && magnitude <= previous.magnitude && magnitude < previous.peak * .45));
  // A stream of virtually identical large samples can be delivered with
  // longer scheduler gaps under concurrent browser load. Extend only that
  // narrow, non-decaying envelope; ordinary gestures retain WHEEL_GAP and
  // variable large samples retain the existing 200ms envelope. There is no
  // physical gesture identifier in WheelEvent, so a quiet gap still ends it.
  const repeatedLargeSample = sameDirection && previous.accepted && !previous.decaying &&
    magnitude >= 160 && previous.magnitude >= 160 &&
    Math.abs(magnitude - previous.magnitude) <= previous.magnitude * .05;
  const flatLargeBurst = sameDirection && previous.accepted && gap < (repeatedLargeSample ? 400 : 200) &&
    magnitude >= 160 && previous.magnitude >= 160 &&
    magnitude >= previous.magnitude * .8 && magnitude <= previous.magnitude * 1.25;
  const fresh = !previous || direction !== previous.direction ||
    (gap >= WHEEL_GAP && !weakTail && !flatLargeBurst) || renewed;
  const burst: WheelBurst = fresh ? { direction, last: now, magnitude, peak: magnitude, total: reversal, accepted: false, decaying: false, opposite: 0 } : {
    ...previous, last: now, magnitude, peak: Math.max(previous.peak, magnitude), total: previous.total + magnitude,
    decaying: previous.decaying || magnitude < previous.peak * .45, opposite: 0,
  };
  const accepted = !burst.accepted && burst.total >= INTENT_PX;
  burst.accepted ||= accepted;
  return { burst, accepted, continuation: !fresh && burst.accepted && !accepted };
}

// Destination -1 is Studio, 0..count-1 are edits, count is Workflow. The
// first covering gesture stops at Edit 01; the next accepted gesture is
// evaluated from the requested destination, never from the rendered video.
export function nextDestination(requested: number, direction: Direction, count: number, panelArrived: boolean) {
  if (!panelArrived && requested === 0 && direction === 1) return 0;
  return Math.max(-1, Math.min(count, requested + direction));
}
export function entranceJourney(previous: JourneyMotion | null, target: number, count: number, now: number, reduced = false): JourneyMotion {
  if (reduced) return advanceJourney(null, target, count, now, null, true);
  const photo = restingPhoto(target, count, now), video = restingVideo(target, now);
  return combine(target, photoPhase(photo, 'enter', now, hiddenPhoto(target)),
    videoPhase(video, 'enter', now, hiddenVideo(target)), (previous?.serial ?? 0) + 1);
}
// A return to Studio ends in a blank panel, not in another edit's entrance.
export function departJourney(from: JourneyMotion, since: number, now: number, reduced = false): { motion: JourneyMotion; done: boolean } {
  const q = reduced ? 1 : clamp01((now - since) / EXIT_MS), media = q * q, text = ease(q);
  const p = from.photo.pose, v = from.video.pose;
  const photo: PhotoChannel = { ...from.photo, phase: 'exit', pose: { ...p, photoY: lerp(p.photoY, 112, media),
    photoScale: lerp(p.photoScale, .7, media), photoOpacity: p.photoOpacity * (1 - media),
    headingOpacity: p.headingOpacity * (1 - text), headingX: lerp(p.headingX, 12, text) } };
  const video: VideoChannel = { ...from.video, phase: 'exit', pose: { ...v, videoX: lerp(v.videoX, 112, media),
    videoScale: lerp(v.videoScale, .8, media), videoOpacity: v.videoOpacity * (1 - media),
    titleOpacity: v.titleOpacity * (1 - text), descriptionOpacity: v.descriptionOpacity * (1 - text),
    titleY: lerp(v.titleY, -10, text), descriptionY: lerp(v.descriptionY, -6, text) } };
  return { motion: combine(from.target, photo, video, from.serial), done: q >= 1 };
}
export function resumeJourney(previous: JourneyMotion, target: number, count: number, now: number): JourneyMotion {
  // A return interrupted before the panel moves can resume from the visible
  // pose, without flashing a full resting composition or replaying an exit.
  if (previous.photo.pose.slot !== target || previous.video.pose.slot !== target) return advanceJourney(previous, target, count, now, null);
  return combine(target, photoPhase(previous.photo, 'enter', now), videoPhase(previous.video, 'enter', now), previous.serial + 1);
}
