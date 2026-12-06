'use client';

import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { approvedCamera, beat, between, cityTime, hubOrbitStart, hubStart, mindFrame, mindTiming, mix, portrait, spiral, spiralPoint } from './cinematic';
import { loadDetailedEnvironment } from './detailed-environment';
import { createCityActors } from './review-actors';
import type { loadReviewNpcs } from './review-npcs';
import { makeInnerWorld } from './inner-world';
import { loadLivingAssets } from './living-assets';
import { loadMiniatureAssets, miniatureIds, miniatureRoles } from './miniature-assets';
import { hubLabels } from './hub-labels';
import { livingBrain } from './living-performer';
import { buildLivingScenery } from './living-scenery';
import { cameraPointer } from './camera-pointer';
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
    renderer.toneMappingExposure = .94;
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
    let clock = 0, last = 0, frames = 0, frameTotal = 0;
    const targetRatio = renderer.getPixelRatio();
    const query = new URLSearchParams(location.search);
    const diagnostics = query.has('day3debug');
    const pointer = cameraPointer(element.parentElement!, signal);
    let elapsed = 0;
    const reviewNpcs = query.get('day3npc') !== 'off';
    let draw: (() => void) | undefined;
    const animated = (now: number) => {
      elapsed = last ? Math.min(.05, (now - last) / 1000) : 0;
      if (last) {
        const delta = now - last;
        clock += elapsed;
        frameTotal += delta;
        frames++;
        if (frames === 100) {
          const ratio = renderer.getPixelRatio();
          const planned = frameTotal / frames > 24 ? Math.max(.75, ratio - .15)
            : frameTotal / frames < 18 ? Math.min(targetRatio, ratio + .08) : ratio;
          if (Math.abs(planned - ratio) > .035) renderer.setPixelRatio(planned);
          frames = frameTotal = 0;
        }
      }
      last = now;
      draw?.();
    };
    function runWhenVisible() {
      const shouldRun = started && visible && !document.hidden && !signal.aborted;
      if (shouldRun === running) return;
      running = shouldRun;
      last = frames = frameTotal = 0;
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
      const livingJob = query.get('living') === 'off' ? Promise.resolve(undefined) : loadLivingAssets(signal).catch(error => {
        if (!signal.aborted) console.warn('Living city preview could not load.', error);
        return undefined;
      });
      // Prepare all seven private assets before the first cinematic frame, including direct hub entry.
      // A missing or invalid optional pack must never take the city down with it.
      const miniatureJob = query.get('miniatures') === 'off' ? Promise.resolve(undefined) : loadMiniatureAssets(signal).catch(error => {
        if (!signal.aborted) console.warn('Private miniature preview could not load; using the original hub figures.', error);
        return undefined;
      });
      const city = await loadDetailedEnvironment(renderer, compact ? 'compact' : 'full', signal, livingJob).catch(async error => {
        const [unused, miniatures] = await Promise.all([livingJob, miniatureJob]);
        if (unused) for (const asset of unused.values()) disposeScene(asset.scene);
        if (miniatures) for (const asset of miniatures.values()) disposeScene(asset.scene);
        throw error;
      });
      const [living, miniatureAssets] = await Promise.all([livingJob, miniatureJob]);
      if (signal.aborted) {
        city.dispose();
        if (living) for (const asset of living.values()) disposeScene(asset.scene);
        if (miniatureAssets) for (const asset of miniatureAssets.values()) disposeScene(asset.scene);
        return;
      }
      if (living) pointer.enable();
      scene.add(city.root, ...city.lights);
      const fog = new THREE.FogExp2(city.daytime, .00108);
      scene.fog = fog;
      scene.environment = city.environment;
      scene.environmentIntensity = 1;
      const sky = skyDome(city.hdr);
      scene.add(sky.mesh);
      const actors = createCityActors(city.data, { personal: living?.get('personal'), pikachu: living?.get('pikachu') });
      // Include the source graph in the shared resource scope, even for meshes stripped from fitted instances.
      const prototypes = new THREE.Group();
      prototypes.visible = false;
      scene.add(prototypes);
      // Own all decoded assets immediately; attaching them to the hub reparents these same nodes.
      if (miniatureAssets) for (const asset of miniatureAssets.values()) prototypes.add(asset.scene);
      const stagedNpcIds = new Set(['haruka', 'chainsaw', 'conan', 'yugi', 'ichigo', 'eva']);
      if (living) for (const [id, asset] of living) {
        if (!stagedNpcIds.has(id)) prototypes.add(asset.scene);
      }
      scene.add(actors.root);
      let npcs: Awaited<ReturnType<typeof loadReviewNpcs>>;
      let npcRequested = false;
      async function loadNpcs() {
        try {
          const { loadReviewNpcs: load } = await import('./review-npcs');
          if (signal.aborted) return;
          npcs = await load(city.data, signal, compact, living, city.traffic.lapSeconds);
          if (signal.aborted) { npcs?.dispose(); return; }
          if (npcs) {
            actors.hideBackground();
            scene.add(npcs.root);
          }
        } catch (error) {
          if (!signal.aborted) console.warn('Private NPC review assets are unavailable.', error);
        }
      }

      const build = { value: 0 }, dissolve = { value: 0 };
      const materials = new Set<THREE.Material>();
      city.root.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (materials.has(material) || material instanceof THREE.ShaderMaterial) continue;
          materials.add(material);
          dissolveMaterial(material, { build, dissolve, range: .55, city: true });
        }
      });
      const cloud = cityParticles([
        ...sampleTriangles(city.data.vertices, compact ? 4800 : 11500),
        ...sampleTriangles(city.data.roadTriangles, compact ? 2600 : 6200),
        ...city.districts.points,
      ], compact, renderer.getPixelRatio());
      scene.add(cloud);
      const footprints = new THREE.BufferGeometry().setAttribute('position',
        new THREE.Float32BufferAttribute(city.data.vertices, 3));
      const geometry = new THREE.EdgesGeometry(footprints, 22);
      const edges = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([
        ...geometry.attributes.position.array, ...city.districts.lines,
      ], 3));
      geometry.dispose();
      const structure = new THREE.LineSegments(edges,
        new THREE.LineBasicMaterial({ color: '#b6d9da', transparent: true, depthWrite: false }));
      footprints.dispose();
      structure.material.opacity = 0;
      const edgeBuild = { value: 0 };
      dissolveMaterial(structure.material, { build: edgeBuild, dissolve, range: .55, city: true });
      scene.add(structure);

      const end = city.data.keys[city.data.keys.length - 1];
      const origin = new THREE.Vector3(...city.data.walk[1]);
      origin.y = end.target[1];
      const brain = living?.get('brain');
      const originalBrainMaterials = new Set<THREE.Material>();
      brain?.scene.traverse(node => {
        if (node instanceof THREE.Mesh) {
          for (const material of Array.isArray(node.material) ? node.material : [node.material]) originalBrainMaterials.add(material);
        }
      });
      const mind = makeInnerWorld(origin, actors.yaw, {
        brain: brain ? livingBrain(brain) : undefined,
        roles: miniatureRoles(miniatureAssets),
      });
      const scenery = living && buildLivingScenery(city.data, living, compact, build, dissolve);
      if (scenery) scene.add(scenery.root);
      for (const material of originalBrainMaterials) material.dispose();
      scene.add(mind.world);
      mind.world.updateMatrixWorld(true);
      const labels = hubLabels(element.parentElement!, mind.anchors, mind.envelopes, mind.brain, mind.ribbon);
      const projected = new THREE.Vector3(), position = new THREE.Vector3(), aim = new THREE.Vector3();
      const basePosition = new THREE.Vector3(...end.position);
      const paper = new THREE.Color('#faf9f6');
      const toWorld = (x: number, y: number, z: number) =>
        new THREE.Vector3(x, y, z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, actors.yaw).add(origin);
      const rightAngle = -Math.PI / 2;
      const closeDistance = compact ? mindTiming.compactBrainDistance : mindTiming.brainDistance;
      const hubRadius = compact ? 7.7 : 6.55;
      const brainAim = toWorld(0, .003, 0);
      let lastFov = 60;
      const eyeOffset = new THREE.Vector3();

      release = () => {
        npcs?.dispose();
        scenery?.dispose();
        if (living) for (const asset of living.values()) prototypes.add(asset.scene);
        actors.dispose();
        city.root.removeFromParent();
        city.dispose();
        disposeScene(scene);
      };

      function setCamera(p: number, cityFrame: ReturnType<typeof approvedCamera>, reveal: number,
        parallax: ReturnType<ReturnType<typeof cameraPointer>['frame']>) {
        let fov = cityFrame.fov;
        // Tighten the depth range high above the city. A 5 cm near plane
        // cannot distinguish centimetre-separated surfaces at aerial distances.
        let near = .05 + beat(cityFrame.position[1], 6, 200) * 21;
        if (p <= portrait) {
          position.set(...cityFrame.position);
          aim.set(...cityFrame.target);
          if (living) {
            const crosswalk = beat(p, .456, .474) * (1 - beat(p, .484, .509));
            aim.y += .46 * crosswalk;
            fov += 5.5 * crosswalk;
          }
        } else if (p < mindTiming.approachStart) {
          const t = beat(p, mindTiming.profileStart, mindTiming.approachStart);
          const theta = rightAngle * t;
          const radius = basePosition.distanceTo(origin);
          position.copy(toWorld(Math.sin(theta) * radius, .028 * t, Math.cos(theta) * radius));
          if (t === 0) position.copy(basePosition);
          aim.copy(origin).lerp(brainAim, t);
        } else {
          const approach = beat(p, mindTiming.approachStart, mindTiming.approachEnd);
          const loop = mix(spiral.roles[0], spiral.roles[3], between(p, hubOrbitStart, 1));
          const angle = spiral.startAngle + loop * spiral.turns * Math.PI * 2;
          const theta = mix(rightAngle, angle + .17, reveal);
          const radius = mix(mix(basePosition.distanceTo(origin), closeDistance, approach), hubRadius, reveal);
          const height = mix(.028, .044, approach);
          position.copy(toWorld(Math.sin(theta) * radius,
            mix(height, spiralPoint(loop)[1] + .61, reveal), Math.cos(theta) * radius));
          const target = toWorld(Math.sin(angle) * .72, spiralPoint(loop)[1] * (compact ? .52 : .69) + .12,
            Math.cos(angle) * .72);
          aim.copy(brainAim).lerp(target, reveal);
          near = mix(mix(.05, .016, approach), .05, reveal);
          fov = mix(mix(fov, compact ? 52 : 48, approach), compact ? 54 : 44, reveal);
        }
        camera.position.copy(position);
        camera.lookAt(aim);
        if (parallax.yaw || parallax.pitch) {
          const radians = Math.PI / 180;
          const metres = p < .35 ? .115 : p < .62 ? .026 : .018 + .037 * reveal;
          eyeOffset.set(parallax.yaw * metres, parallax.pitch * metres, 0).applyQuaternion(camera.quaternion);
          camera.position.add(eyeOffset);
          camera.rotateY(-parallax.yaw * radians);
          camera.rotateX(parallax.pitch * radians);
        }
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
        labels.update(camera, links.current, width, height, selected.current, performance.now());
      }

      draw = () => {
        const p = progress.current;
        const time = cityTime(p);
        const frame = approvedCamera(city.data.keys, time);
        const transition = mindFrame(p, brain ? mindTiming.anatomicalBrainScale : 1);
        const parallax = pointer.frame(p, performance.now(), elapsed, selected.current >= 0);
        setCamera(p, frame, transition.reveal, parallax);
        const target = [aim.x, aim.y, aim.z] as Vec3;
        build.value = beat(p, .005, .11);
        dissolve.value = transition.exterior;
        cloud.visible = p < .109 || (transition.exterior > 0 && transition.exterior < 1);
        cloud.material.uniforms.build.value = build.value;
        cloud.material.uniforms.scale.value = (compact ? 26 : 38) * renderer.getPixelRatio();
        cloud.material.uniforms.leave.value = dissolve.value;
        edgeBuild.value = Math.min(1, build.value + .17);
        structure.visible = p > .008 && p < .117;
        structure.material.opacity = .42 * beat(p, .01, .051) * (1 - beat(p, .07, .111));
        city.root.visible = transition.exterior < 1;
        city.update(camera, target, p, time, clock);
        if (scenery) {
          scenery.root.visible = city.root.visible;
          if (scenery.root.visible) scenery.update(p, clock);
        }
        actors.update(time, p, transition, clock);
        if (reviewNpcs && !npcRequested && p >= .27 && p < .78) {
          npcRequested = true;
          void loadNpcs();
        }
        npcs?.update(camera, p, transition.exterior, clock);
        mind.update(p, transition, clock, selected.current);
        sky.mesh.position.copy(camera.position);
        sky.blend.value = transition.sky;
        fog.color.copy(city.daytime).lerp(paper, sky.blend.value);
        scene.environmentIntensity = mix(1, .48, sky.blend.value);
        labelPositions(p);
        renderer.render(scene, camera);
        if (diagnostics) {
          projected.copy(origin).project(camera);
          const brainInView = projected.z > -1 && projected.z < 1 &&
            Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1;
          Object.assign(window, { __day3Stats: { progress: p, calls: renderer.info.render.calls,
            triangles: renderer.info.render.triangles, npcs: npcs?.diagnostics(camera), buildings: city.districts.buildings,
            mind: transition, neurons: mind.neurons, performer: actors.performer,
             miniatures: miniatureAssets ? [...miniatureIds] : [],
            avatarRendered: actors.avatarRendered(),
            pikachu: actors.companion?.getWorldPosition(new THREE.Vector3()).project(camera).toArray(),
            scenery: scenery?.diagnostics(camera), clock, origin: origin.toArray(),
            camera: camera.position.toArray(), parallax, memory: { ...renderer.info.memory },
            mindCenter: projected.toArray(), brainVisible: mind.brain.visible && brainInView,
            cameraDistance: camera.position.distanceTo(origin), movingVehicles: city.traffic.count, traffic: city.traffic.positions?.(), dpr: renderer.getPixelRatio() } });
        }
      };
      if (living && reviewNpcs) {
        npcRequested = true;
        await loadNpcs();
        if (signal.aborted) return;
      }
      draw();
      onReady();
      started = true;
      runWhenVisible();
    }

    const start = requestAnimationFrame(() => void load().catch(error => {
      if (!signal.aborted) {
        console.error('Cinematic preview:', error);
        onFailure('The local city assets could not be loaded. Run python3 tools/city/launch_day3.py, then retry.');
      }
    }));
    return () => {
      cancelAnimationFrame(start);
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
