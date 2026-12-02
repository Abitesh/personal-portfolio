'use client';

import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { approvedCamera, beat, between, cityTime, hubOrbitStart, hubStart, mix, portrait, spiral, spiralPoint } from './cinematic';
import { loadDetailedEnvironment } from './detailed-environment';
import { createCityActors } from './review-actors';
import { makeInnerWorld } from './inner-world';
import { cityParticles, dissolveMaterial, sampleTriangles } from './scene-particles';
import { disposeScene } from './scene-resources';
import type { Vec3 } from './timeline';
import styles from './opening.module.css';

type Props = {
  progress: RefObject<number>;
  selected: RefObject<number>;
  links: RefObject<(HTMLAnchorElement | null)[]>;
  onReady: () => void;
  onFailure: (message: string) => void;
};

function skyDome(hdr: THREE.Texture) {
  const blend = { value: 0 };
  const shader = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { hdr: { value: hdr }, blend, paper: { value: new THREE.Color('#faf9f6') } },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D hdr;
      uniform float blend;
      uniform vec3 paper;
      varying vec3 direction;
      #include <common>
      void main() {
        vec3 view = normalize(direction);
        vec3 daylight = texture2D(hdr, equirectUv(view)).rgb * .8;
        gl_FragColor = vec4(daylight, 1.);
        #include <tonemapping_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, paper, blend);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), shader);
  mesh.renderOrder = -1000;
  mesh.frustumCulled = false;
  return { mesh, blend };
}

export default function CinematicCanvas({ progress, selected, links, onReady, onFailure }: Props) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current!;
    const controller = new AbortController();
    const { signal } = controller;
    const compact = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches ||
      (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !compact, powerPreference: 'high-performance' });
    } catch {
      onFailure('WebGL is unavailable on this device.');
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, compact ? 1.2 : 1.6));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = compact ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    element.appendChild(renderer.domElement);
    const contextLost = (event: Event) => {
      event.preventDefault();
      renderer.setAnimationLoop(null);
      onFailure('The 3D renderer lost its WebGL context.');
    };
    renderer.domElement.addEventListener('webglcontextlost', contextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, .05, 1600);
    let width = 0, height = 0, visible = true, running = false, started = false;
    let release: (() => void) | undefined;
    let clock = 0, last = 0;
    let draw: (() => void) | undefined;
    const animated = (now: number) => {
      if (last) clock += Math.min(.05, (now - last) / 1000);
      last = now;
      draw?.();
    };
    function runWhenVisible() {
      const shouldRun = started && visible && !document.hidden && !signal.aborted;
      if (shouldRun === running) return;
      running = shouldRun;
      last = 0;
      renderer.setAnimationLoop(shouldRun ? animated : null);
    }
    function resize() {
      width = Math.max(1, element.clientWidth);
      height = Math.max(1, element.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(element);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      runWhenVisible();
    });
    watcher.observe(element);
    document.addEventListener('visibilitychange', runWhenVisible);
    resize();

    async function load() {
      const city = await loadDetailedEnvironment(renderer, compact ? 'compact' : 'full', signal);
      if (signal.aborted) { city.dispose(); return; }
      scene.add(city.root, ...city.lights);
      const fog = new THREE.FogExp2(city.daytime, .0009);
      scene.fog = fog;
      scene.environment = city.environment;
      scene.environmentIntensity = 1;
      const sky = skyDome(city.hdr);
      scene.add(sky.mesh);
      const actors = createCityActors(city.data);
      scene.add(actors.root);

      const build = { value: 0 }, dissolve = { value: 0 };
      const materials = new Set<THREE.Material>();
      city.root.traverse(object => {
        if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh && object.geometry.type === 'CircleGeometry') return;
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (materials.has(material) || material instanceof THREE.ShaderMaterial) continue;
          materials.add(material);
          dissolveMaterial(material, { build, dissolve, range: .55, city: true });
        }
      });
      const cloud = cityParticles([
        ...sampleTriangles(city.data.vertices, compact ? 4400 : 9800),
        ...sampleTriangles(city.data.roadTriangles, compact ? 900 : 2400),
      ], compact, renderer.getPixelRatio());
      scene.add(cloud);
      const footprints = new THREE.BufferGeometry().setAttribute('position',
        new THREE.Float32BufferAttribute(city.data.vertices, 3));
      const structure = new THREE.LineSegments(new THREE.EdgesGeometry(footprints, 25),
        new THREE.LineBasicMaterial({ color: '#a9d2ef', transparent: true, depthWrite: false }));
      footprints.dispose();
      structure.material.opacity = 0;
      const edgeBuild = { value: 0 };
      dissolveMaterial(structure.material, { build: edgeBuild, dissolve, range: .55, city: true });
      scene.add(structure);

      const end = city.data.keys[city.data.keys.length - 1];
      const origin = new THREE.Vector3(...city.data.walk[1]);
      origin.y = end.target[1];
      const mind = makeInnerWorld(origin, actors.yaw);
      scene.add(mind.world);
      mind.world.updateMatrixWorld(true);
      const projected = new THREE.Vector3(), position = new THREE.Vector3(), aim = new THREE.Vector3();
      const basePosition = new THREE.Vector3(...end.position);
      const paper = new THREE.Color('#faf9f6');
      const toWorld = (x: number, y: number, z: number) =>
        new THREE.Vector3(x, y, z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, actors.yaw).add(origin);
      const profile = toWorld(-1.02, .045, .09);
      const inside = toWorld(-.092, .006, .028);
      const reveal = toWorld(-.225, .075, .26);
      const focusedBrain = toWorld(.005, 0, -.006);
      const overview = toWorld(3.9, 2.75, 6.7);
      const hallAim = toWorld(0, .2, 0);
      const roleProgress = (i: number) => spiral.roles[i];
      let lastFov = 60;

      release = () => {
        actors.dispose();
        city.root.removeFromParent();
        city.dispose();
        disposeScene(scene);
      };

      function setCamera(p: number, cityFrame: ReturnType<typeof approvedCamera>) {
        let fov = cityFrame.fov;
        let near = .05;
        if (p <= portrait) {
          position.set(...cityFrame.position);
          aim.set(...cityFrame.target);
        } else if (p < .716) {
          // Arc around the anatomical right, retaining the approved frontal endpoint.
          const t = beat(p, .657, .716);
          const theta = -Math.PI / 2 * t;
          const radius = mix(basePosition.distanceTo(origin), 1.02, t);
          position.copy(toWorld(Math.sin(theta) * radius, mix(0, .045, t), Math.cos(theta) * radius + t * .09));
          if (t === 0) position.copy(basePosition);
          aim.copy(origin);
        } else if (p < .752) {
          const t = beat(p, .716, .75);
          position.copy(profile).lerp(inside, t);
          aim.copy(origin).lerp(focusedBrain, t);
          near = mix(.05, .009, t);
          fov = mix(fov, 57, t);
        } else if (p < .795) {
          position.copy(inside).lerp(reveal, beat(p, .758, .795));
          aim.copy(focusedBrain);
          near = .009;
          fov = mix(57, 49, beat(p, .775, .795));
        } else {
          const t = between(p, hubOrbitStart, 1);
          const loop = mix(roleProgress(0), roleProgress(3), t);
          const angle = spiral.startAngle + loop * spiral.turns * Math.PI * 2;
          const radius = compact ? 6.9 : 6.15;
          const hubCamera = toWorld(Math.sin(angle + .17) * radius, spiralPoint(loop)[1] + .74,
            Math.cos(angle + .17) * radius);
          const target = toWorld(Math.sin(angle) * 1.03, spiralPoint(loop)[1] + .16, Math.cos(angle) * 1.03);
          const outward = beat(p, .795, .833);
          const orbit = beat(p, .815, .867);
          position.copy(reveal).lerp(overview, outward).lerp(hubCamera, orbit);
          aim.copy(focusedBrain).lerp(hallAim, outward).lerp(target, orbit);
          near = mix(.009, .05, outward);
          fov = mix(49, compact ? 50 : 43, outward);
        }
        camera.position.copy(position);
        camera.lookAt(aim);
        if (lastFov !== fov || camera.near !== near) {
          camera.fov = fov;
          camera.near = near;
          camera.updateProjectionMatrix();
          lastFov = fov;
        }
        camera.updateMatrixWorld();
      }

      function labelPositions(p: number) {
        if (p < hubStart) return;
        for (const [i, anchor] of mind.anchors.entries()) {
          const link = links.current[i];
          if (!link) continue;
          anchor.getWorldPosition(projected);
          projected.y += .38;
          projected.project(camera);
          // Ignoring out-of-view figures keeps floating targets off the stage edges.
          const shown = anchor.visible && projected.z > -1 && projected.z < 1 &&
            Math.abs(projected.x) < .84 && Math.abs(projected.y) < .79;
          link.dataset.projected = String(shown);
          if (shown) {
            link.style.setProperty('--x', `${(projected.x * .5 + .5) * width}px`);
            link.style.setProperty('--y', `${(.5 - projected.y * .5) * height}px`);
          }
        }
      }

      draw = () => {
        const p = progress.current;
        const time = cityTime(p);
        const frame = approvedCamera(city.data.keys, time);
        setCamera(p, frame);
        const target = [aim.x, aim.y, aim.z] as Vec3;
        build.value = beat(p, 0, .108);
        dissolve.value = beat(p, .746, .809);
        cloud.visible = p < .109 || (p > .744 && p < .81);
        cloud.material.uniforms.build.value = build.value;
        cloud.material.uniforms.leave.value = dissolve.value;
        edgeBuild.value = Math.min(1, build.value + .17);
        structure.visible = p > .008 && p < .117;
        structure.material.opacity = .54 * beat(p, .008, .045) * (1 - beat(p, .079, .117));
        city.root.visible = p < .81;
        city.update(camera, target, p, time, clock);
        actors.update(time, p, clock);
        mind.update(p, clock, selected.current);
        sky.mesh.position.copy(camera.position);
        sky.blend.value = beat(p, .742, .826);
        fog.color.copy(city.daytime).lerp(paper, sky.blend.value);
        scene.environmentIntensity = mix(1, .48, sky.blend.value);
        labelPositions(p);
        renderer.render(scene, camera);
      };
      draw();
      onReady();
      started = true;
      runWhenVisible();
    }

    load().catch(error => {
      if (!signal.aborted) {
        console.error('Cinematic preview:', error);
        onFailure('The local city assets could not be loaded.');
      }
    });
    return () => {
      controller.abort();
      renderer.setAnimationLoop(null);
      renderer.domElement.removeEventListener('webglcontextlost', contextLost);
      resizeObserver.disconnect();
      watcher.disconnect();
      document.removeEventListener('visibilitychange', runWhenVisible);
      if (release) release();
      else disposeScene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [progress, selected, links, onReady, onFailure]);
  return <div ref={host} className={styles.canvas} aria-hidden="true" />;
}
