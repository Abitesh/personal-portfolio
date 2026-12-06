import * as THREE from 'three';
import { labelPlacement, visibilityStep, type Rect, type LabelSize } from './hub-label-layout';

// Eight corners per role, measured once in the role's posed local space.
// Occlusion is deliberately conservative: a small central brain sphere and
// the existing low-poly ribbon, rather than raycasting the detailed GLBs.
export function hubLabels(stage: HTMLElement, anchors: readonly THREE.Object3D[],
  envelopes: readonly THREE.Box3[], brain: THREE.Object3D, ribbon: THREE.Mesh) {
  const corners = envelopes.map(b => [b.min.x, b.max.x].flatMap(x =>
    [b.min.y, b.max.y].flatMap(y => [b.min.z, b.max.z].map(z => new THREE.Vector3(x, y, z)))));
  const point = new THREE.Vector3(), origin = new THREE.Vector3(), direction = new THREE.Vector3();
  const ray = new THREE.Raycaster(), sphere = new THREE.Sphere(), hit = new THREE.Vector3();
  const sizes = new WeakMap<HTMLAnchorElement, LabelSize>();
  const slots: (number | undefined)[] = [];
  const votes = anchors.map(() => 0), hidden = anchors.map(() => false);
  let obstacles: Rect[] = [], lastMeasure = -Infinity, lastOcclusion = -Infinity;
  let lastWidth = 0, lastHeight = 0, lastSelected = -2, previousLinks: (HTMLAnchorElement | null)[] = [];
  let preview: Element | null = null;
  function rectOf(el: Element, stageRect: DOMRect): Rect {
    const r = el.getBoundingClientRect();
    return { left: r.left - stageRect.left, top: r.top - stageRect.top,
      right: r.right - stageRect.left, bottom: r.bottom - stageRect.top };
  }
  function update(camera: THREE.Camera, links: (HTMLAnchorElement | null)[], width: number, height: number, selected: number, now: number) {
    const card = stage.querySelector('[data-role-preview]');
    const changed = card !== preview || width !== lastWidth || height !== lastHeight || selected !== lastSelected || links.some((link, i) => previousLinks[i] !== link);
    if (changed || now - lastMeasure >= 120) {
      preview = card;
      lastMeasure = now; lastWidth = width; lastHeight = height; lastSelected = selected; previousLinks = [...links];
      const base = stage.getBoundingClientRect();
      obstacles = [...stage.querySelectorAll('[data-hub-obstacle], [data-role-preview], details[data-hub-obstacle][open] > div'), ...document.querySelectorAll('.site-header')]
        .filter(el => el.getClientRects().length > 0).map(el => rectOf(el, base));
      for (const link of links) if (link) sizes.set(link, { width: link.offsetWidth, height: link.offsetHeight });
    }
    const projected: (Rect | undefined)[] = anchors.map((anchor, i) => {
      if (!anchor.visible) return undefined;
      const rect = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
      for (const corner of corners[i]) {
        point.copy(corner).applyMatrix4(anchor.matrixWorld).project(camera);
        if (point.z <= -1 || point.z >= 1 || !Number.isFinite(point.x + point.y)) return undefined;
        const x = (point.x * .5 + .5) * width, y = (.5 - point.y * .5) * height;
        rect.left = Math.min(rect.left, x); rect.right = Math.max(rect.right, x);
        rect.top = Math.min(rect.top, y); rect.bottom = Math.max(rect.bottom, y);
      }
      return rect.right > 0 && rect.left < width && rect.bottom > 0 && rect.top < height ? rect : undefined;
    });
    if (changed || now - lastOcclusion >= 150) {
      lastOcclusion = now;
      camera.getWorldPosition(origin);
      brain.getWorldPosition(sphere.center);
      sphere.radius = .067 * brain.scale.x;
      anchors.forEach((anchor, i) => {
        if (i === selected || !projected[i]) { votes[i] = 0; hidden[i] = false; return; }
        const b = envelopes[i];
        let blocked = 0;
        for (const [x, y] of [[.5,.72],[.2,.55],[.8,.55],[.5,.92],[.5,.38]]) {
          point.set(THREE.MathUtils.lerp(b.min.x,b.max.x,x), THREE.MathUtils.lerp(b.min.y,b.max.y,y), (b.min.z+b.max.z)/2).applyMatrix4(anchor.matrixWorld);
          direction.subVectors(point, origin);
          const distance = direction.length();
          ray.set(origin, direction.normalize());
          ray.far = Math.max(0, distance - .035);
          const brainHit = brain.visible && ray.ray.intersectSphere(sphere, hit) && origin.distanceTo(hit) < ray.far;
          if (brainHit || (ribbon.visible && ray.intersectObject(ribbon, false).length > 0)) blocked++;
        }
        votes[i] = visibilityStep(votes[i], blocked >= 4);
        if (votes[i] === 2) hidden[i] = true;
        if (votes[i] === -2) hidden[i] = false;
      });
    }
    const occupied = [...obstacles, ...projected.filter((rect): rect is Rect => !!rect)];
    // Selected role gets first choice; all other roles keep their stable side when safe.
    const order = anchors.map((_, i) => i).sort((a,b) => Number(b === selected) - Number(a === selected));
    for (const i of order) {
      const link = links[i], model = projected[i];
      if (!link) continue;
      const size = sizes.get(link);
      const placed = model && size && size.width && size.height && (i === selected || !hidden[i])
        ? labelPlacement(model, size, { width, height }, occupied, slots[i]) : undefined;
      if (placed) {
        slots[i] = placed.slot; occupied.push(placed.rect);
        const x = `${placed.rect.left.toFixed(1)}px`, y = `${placed.rect.top.toFixed(1)}px`;
        if (link.style.getPropertyValue('--x') !== x) link.style.setProperty('--x', x);
        if (link.style.getPropertyValue('--y') !== y) link.style.setProperty('--y', y);
      }
      const shown = String(!!placed);
      if (link.dataset.projected !== shown) link.dataset.projected = shown;
      const envelope = model && [model.left, model.top, model.right, model.bottom].map(n => n.toFixed(1)).join(',');
      if (envelope && link.dataset.hubEnvelope !== envelope) link.dataset.hubEnvelope = envelope;
      else if (!envelope && link.dataset.hubEnvelope) delete link.dataset.hubEnvelope;
      // A selected card remains available even when there is no collision-free
      // label slot; do not show a label on top of the model as a last resort.
    }
  }
  return { update };
}
