import * as THREE from 'three';
import { disposeScene } from '@/experience/scene-resources';

export type SceneModel = {
  scene: THREE.Scene;
  pose: (camera: THREE.PerspectiveCamera, entrance: number, turn: number) => void;
  targets?: readonly THREE.Object3D[];
  ball?: THREE.Object3D;
};

export function mountScene(host: HTMLDivElement, make: () => SceneModel, activate: (index: number) => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  let model: SceneModel;
  try {
    model = make();
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }
  const { scene, pose, targets = [], ball } = model;
  const camera = new THREE.PerspectiveCamera(39, 1, .08, 90);
  const canvas = renderer.domElement;
  const point = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  let angle = 0, requestedAngle = 0, entrance = 0, start: number | undefined;
  let frame = 0, visible = true, disposed = false;
  const figure = host.closest('figure');
  function paint(now: number) {
    if (disposed || !visible || document.hidden) return;
    start ??= now;
    entrance = Math.min(1, (now - start) / 680);
    angle = THREE.MathUtils.lerp(angle, requestedAngle, .24);
    if (Math.abs(angle - requestedAngle) < .002) angle = requestedAngle;
    pose(camera, 1 - (1 - entrance) ** 3, angle);
    renderer.render(scene, camera);
    host.dataset.day5Scene = 'ready';
    figure?.setAttribute('data-model-ready', '');
    if (entrance < 1 || angle !== requestedAngle) frame = requestAnimationFrame(paint);
  }
  function draw() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function resize() {
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    draw();
  }
  function selection(event: MouseEvent) {
    const bounds = canvas.getBoundingClientRect();
    point.set(2 * (event.clientX - bounds.x) / bounds.width - 1, 1 - 2 * (event.clientY - bounds.y) / bounds.height);
    ray.setFromCamera(point, camera);
    const selected = ray.intersectObjects(ball ? [...targets, ball] : [...targets], true)[0]?.object;
    for (let object: THREE.Object3D | null = selected ?? null; object; object = object.parent) {
      if (object === ball) return targets.length;
      const index = targets.indexOf(object);
      if (index !== -1) return index;
    }
    return -1;
  }
  function turn(delta: number) { requestedAngle += delta; draw(); }
  const move = (event: PointerEvent) => canvas.style.cursor = selection(event) >= 0 ? 'pointer' : '';
  const click = (event: MouseEvent) => {
    const index = selection(event);
    if (index === -1) return;
    if (ball && index === targets.length) turn(.55);
    else activate(index);
  };
  const lost = (event: Event) => { event.preventDefault(); dispose(); };
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; draw(); });
  const size = new ResizeObserver(resize);
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    size.disconnect();
    document.removeEventListener('visibilitychange', draw);
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('click', click);
    disposeScene(scene);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    host.dataset.day5Scene = 'fallback';
    figure?.removeAttribute('data-model-ready');
  }
  host.append(canvas);
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('click', click);
  document.addEventListener('visibilitychange', draw);
  observer.observe(host);
  size.observe(host);
  resize();
  return { turn, dispose };
}
