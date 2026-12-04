import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { disposeScene } from '@/experience/scene-resources';
import { createReviewRenderer } from '@/experience/review-webgl';

function screen(label: string, small = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 450;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = small ? '#dbeeff' : '#143268';
  ctx.fillRect(0, 0, 768, 450);
  ctx.fillStyle = small ? '#152848' : '#eaf4ff';
  ctx.font = 'bold 74px system-ui';
  ctx.fillText(label, 57, 168);
  ctx.font = '26px system-ui';
  ctx.fillText(small ? 'REDIRECTS  /  ANALYTICS' : 'CONTEXT  /  RETRIEVAL  /  RESPONSE', 60, 226);
  ctx.strokeStyle = small ? '#2459d3' : '#81baef';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(60, 268);
  ctx.lineTo(683, 268);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.strokeRect(60 + i * 212, 302, 192, 61);
    ctx.beginPath();
    ctx.moveTo(75 + i * 212, 332);
    ctx.lineTo(172 + i * 212, 332);
    ctx.stroke();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}

function equipment() {
  const stage = new THREE.Group();
  const porcelain = new THREE.MeshStandardMaterial({ color: '#f2f8ff', roughness: .39 });
  const metal = new THREE.MeshStandardMaterial({ color: '#7399c6', metalness: .48, roughness: .34 });
  const navy = new THREE.MeshStandardMaterial({ color: '#152848', roughness: .44 });
  const cobalt = new THREE.MeshStandardMaterial({ color: '#2459d3', roughness: .49 });
  const form = new RoundedBoxGeometry(1, 1, 1, 3, .065);
  function box(parent: THREE.Group, size: [number, number, number], at: [number, number, number], material: THREE.Material) {
    const mesh = new THREE.Mesh(form, material);
    mesh.scale.set(...size);
    mesh.position.set(...at);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function display(parent: THREE.Group, size: [number, number], at: [number, number, number], finish: THREE.Material) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), finish);
    mesh.position.set(...at);
    parent.add(mesh);
  }

  box(stage, [5.55, .23, 3.37], [0, -.12, 0], porcelain);
  box(stage, [5.43, .22, 3.25], [0, -.31, 0], cobalt);
  const monitor = new THREE.Group();
  monitor.position.set(-.77, 0, -.65);
  stage.add(monitor);
  box(monitor, [1.09, .075, .64], [0, .04, .11], metal);
  box(monitor, [.17, .84, .18], [0, .47, .08], metal);
  box(monitor, [2.92, 1.69, .18], [0, 1.32, .02], navy);
  display(monitor, [2.74, 1.51], [0, 1.34, .113], screen('SNEAK-PEEK'));

  const laptop = new THREE.Group();
  laptop.position.set(1.52, .04, .17);
  laptop.rotation.y = -.22;
  stage.add(laptop);
  box(laptop, [1.65, .09, 1.14], [0, 0, .08], metal);
  box(laptop, [1.33, .012, .48], [0, .051, -.12], navy);
  box(laptop, [.57, .015, .27], [0, .053, .37], porcelain);
  const lid = new THREE.Group();
  lid.position.set(0, .065, -.45);
  lid.rotation.x = -.29;
  laptop.add(lid);
  box(lid, [1.65, 1.04, .09], [0, .51, 0], navy);
  display(lid, [1.53, .89], [0, .52, .047], screen('LINKSHIP', true));

  box(stage, [1.86, .075, .65], [-.82, .065, .84], metal);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 13; col++) {
      box(stage, [.112, .018, .105], [-1.63 + col * .135, .112, .62 + row * .137], porcelain);
    }
  }
  box(stage, [.35, .12, .53], [.44, .075, 1.01], navy);
  box(stage, [.67, .045, .58], [-2.17, .05, .86], cobalt);
  box(stage, [.56, .035, .53], [-2.16, .09, .85], porcelain);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(.18, .15, .34, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: '#2459d3', roughness: .55, side: THREE.DoubleSide }));
  cup.position.set(2.13, .17, -1.17);
  cup.castShadow = true;
  stage.add(cup);
  return { stage, targets: [monitor, laptop] };
}

export function mountWorkbench(host: HTMLDivElement, select: (index: number) => void) {
  const candidate = createReviewRenderer(true);
  if (!candidate) { host.dataset.scene = 'fallback'; return () => {}; }
  const renderer: THREE.WebGLRenderer = candidate;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera();
  const { stage, targets } = equipment();
  scene.add(stage, new THREE.HemisphereLight('#ffffff', '#a1badc', 2.22));
  const sun = new THREE.DirectionalLight('#ffffff', 2.7);
  sun.position.set(-3.4, 7, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -4.3;
  sun.shadow.camera.right = sun.shadow.camera.top = 4.3;
  sun.shadow.normalBias = .022;
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(45, 45), new THREE.ShadowMaterial({ opacity: .20 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.47;
  ground.receiveShadow = true;
  scene.add(ground);
  const canvas = renderer.domElement;
  const pointer = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  let frame = 0;
  let released = false;
  let visible = true;
  let entered = false;
  let start: number | undefined;

  function paint(now: number) {
    if (released || !visible || document.hidden) return;
    start ??= now;
    const movement = Math.min((now - start) / 720, 1);
    const easing = 1 - (1 - movement) ** 3;
    camera.position.set(3.25 + .65 * (1 - easing), 3.95, 6.3);
    camera.lookAt(0, .59, 0);
    renderer.render(scene, camera);
    if (!entered) { entered = true; host.dataset.scene = 'ready'; }
    if (movement < 1) frame = requestAnimationFrame(paint);
  }

  function draw() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function resize() {
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight);
    const halfWidth = 3.36;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfWidth * height / width;
    camera.bottom = -camera.top;
    camera.near = .1;
    camera.far = 40;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.shadowMap.needsUpdate = true;
    draw();
  }

  function hit(event: PointerEvent | MouseEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
    ray.setFromCamera(pointer, camera);
    const selection = ray.intersectObjects(targets, true)[0]?.object;
    for (let object: THREE.Object3D | null = selection ?? null; object; object = object.parent) {
      const index = targets.indexOf(object as THREE.Group);
      if (index !== -1) return index;
    }
    return -1;
  }

  const move = (event: PointerEvent) => { canvas.style.cursor = hit(event) === -1 ? '' : 'pointer'; };
  const click = (event: MouseEvent) => { const index = hit(event); if (index !== -1) select(index); };
  const onLost = (event: Event) => {
    event.preventDefault();
    release();
  };
  const size = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; draw(); });
  function release() {
    if (released) return;
    released = true;
    cancelAnimationFrame(frame);
    size.disconnect();
    visibility.disconnect();
    document.removeEventListener('visibilitychange', draw);
    canvas.removeEventListener('webglcontextlost', onLost);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('click', click);
    disposeScene(scene);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    host.dataset.scene = 'fallback';
  }
  host.append(canvas);
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('click', click);
  document.addEventListener('visibilitychange', draw);
  size.observe(host);
  visibility.observe(host);
  resize();
  return release;
}
