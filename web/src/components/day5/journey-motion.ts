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
export function layerTransform(kind: 'photo' | 'video', phase: 'enter' | 'exit' | 'rest') {
  if (phase === 'rest') return 'translate3d(0,0,0)';
  return kind === 'photo' ? `translate3d(0,${phase === 'enter' ? 112 : -112}%,0)` : 'translate3d(112%,0,0)';
}
export function inquiryURL(recipient: string, visitor: string) {
  return `mailto:${recipient}?subject=${encodeURIComponent('Video editing project inquiry')}&body=${encodeURIComponent(`Hello,\n\nI would like to discuss a video editing project.\n\nProject idea:\nTimeline:\n\nMy email: ${visitor}\n`)}`;
}
