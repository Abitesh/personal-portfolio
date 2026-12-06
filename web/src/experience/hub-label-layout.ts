// All coordinates are CSS pixels in the cinematic stage, not device pixels.
export type Rect = { left: number; top: number; right: number; bottom: number };
export type LabelSize = { width: number; height: number };
export type Placement = { slot: number; rect: Rect };
export const overlaps = (a: Rect, b: Rect, gap = 0) =>
  a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
export function labelPlacement(model: Rect, size: LabelSize, viewport: LabelSize,
  obstacles: readonly Rect[], previous?: number): Placement | undefined {
  const gap = viewport.width < 600 ? 12 : 18;
  const edge = 8;
  const cx = (model.left + model.right - size.width) / 2;
  const cy = (model.top + model.bottom - size.height) / 2;
  const x = model.right + gap, l = model.left - size.width - gap;
  const upper = model.top - size.height - gap, lower = model.bottom + gap;
  const clamp = (v: number, max: number) => Math.max(edge, Math.min(v, max - edge));
  const candidates = [[x, cy], [x, model.top - size.height / 2], [x, model.bottom - size.height / 2],
    [l, cy], [l, model.top - size.height / 2], [l, model.bottom - size.height / 2], [cx, upper], [cx, lower]];
  // Keep the current side while it is safe. Never keep a collision for smoothing.
  const order = [...new Set([...(previous === undefined ? [] : [previous]), ...candidates.keys()])];
  for (const slot of order) {
    const point = candidates[slot];
    if (!point) continue;
    const left = slot < 6 ? point[0] : clamp(point[0], viewport.width - size.width);
    const top = slot < 6 ? clamp(point[1], viewport.height - size.height) : point[1];
    const rect = { left, top, right: left + size.width, bottom: top + size.height };
    if (left < edge || top < edge || rect.right > viewport.width - edge || rect.bottom > viewport.height - edge) continue;
    if ([model, ...obstacles].some(other => overlaps(rect, other, 5))) continue;
    return { slot, rect };
  }
}
// Two consecutive substantially blocked samples hide a nonselected label;
// two clear samples restore it. Selected navigation is never occlusion-gated.
export function visibilityStep(previous: number, blocked: boolean) {
  return blocked ? Math.min(2, Math.max(0, previous) + 1) : Math.max(-2, Math.min(0, previous) - 1);
}
