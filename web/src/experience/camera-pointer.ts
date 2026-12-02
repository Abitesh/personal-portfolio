import { beat, mix } from './cinematic';

export const scrollIdleMs = 160;
const controls = 'a, button, summary, label, input, select, textarea, [contenteditable], [role="button"], [role="link"], [data-role-preview]';

export function cameraPointer(stage: HTMLElement, signal: AbortSignal) {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let available = false;
  let inside = false;
  let overControl = false;
  let keyboard = false;
  let usedMouse = false;
  let hidden = false;
  let lastScroll = -Infinity;
  let lastX = NaN, lastY = NaN;
  let pointerX = 0, pointerY = 0;
  let currentX = 0, currentY = 0;

  function cursor() {
    if (available && hidden && fine.matches && inside && !overControl && !keyboard) stage.dataset.cameraCursor = 'hidden';
    else delete stage.dataset.cameraCursor;
  }
  function classify(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    const target = event.target instanceof Element ? event.target : null;
    inside = !!target && stage.contains(target);
    overControl = !!target?.closest(controls);
    cursor();
  }
  function move(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || (lastX === event.clientX && lastY === event.clientY)) return;
    lastX = event.clientX;
    lastY = event.clientY;
    usedMouse = true;
    keyboard = false;
    classify(event);
    const bounds = stage.getBoundingClientRect();
    pointerX = Math.max(-1, Math.min(1, 2 * (lastX - bounds.left) / Math.max(1, bounds.width) - 1));
    pointerY = Math.max(-1, Math.min(1, 1 - 2 * (lastY - bounds.top) / Math.max(1, bounds.height)));
    if (performance.now() - lastScroll >= scrollIdleMs) hidden = false;
    cursor();
  }
  function scroll() {
    if (!available || !fine.matches) return;
    lastScroll = performance.now();
    if (usedMouse && !keyboard) hidden = true;
    cursor();
  }
  function key(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    keyboard = true;
    hidden = false;
    cursor();
  }
  function leave() {
    inside = false;
    cursor();
  }
  window.addEventListener('pointermove', move, { passive: true, signal });
  window.addEventListener('pointerover', classify, { passive: true, signal });
  window.addEventListener('scroll', scroll, { passive: true, signal });
  window.addEventListener('keydown', key, { signal });
  stage.addEventListener('pointerleave', leave, { passive: true, signal });
  window.addEventListener('blur', leave, { signal });
  fine.addEventListener('change', cursor, { signal });
  signal.addEventListener('abort', () => { delete stage.dataset.cameraCursor; }, { once: true });
  return {
    enable() { available = true; },
    frame(progress: number, time: number, dt: number, interacting: boolean) {
      const scrolling = time - lastScroll < scrollIdleMs;
      const tracking = available && fine.matches && inside && usedMouse && !overControl && !keyboard && !interacting && !scrolling;
      const portrait = beat(progress, .48, .634);
      const sensitive = beat(progress, .675, .705) * (1 - beat(progress, .773, .825));
      const hub = beat(progress, .783, .842);
      const gain = 1 - .95 * sensitive;
      const horizontal = mix(mix(1.8, .63, portrait), 1.13, hub) * gain;
      const vertical = mix(mix(.90, .39, portrait), .61, hub) * gain;
      const ease = 1 - Math.exp(-dt * (scrolling ? 17 : 8));
      currentX = mix(currentX, tracking ? pointerX * horizontal : 0, ease);
      currentY = mix(currentY, tracking ? pointerY * vertical : 0, ease);
      if (Math.abs(currentX) < .0004) currentX = 0;
      if (Math.abs(currentY) < .0004) currentY = 0;
      return { yaw: currentX, pitch: currentY, scrolling, tracking };
    },
  };
}
