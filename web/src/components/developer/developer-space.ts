import * as THREE from 'three';
import { roomAssets, type AssetId, type Assets, type Rect } from './developer-assets';
import { ease, hachimanPosition, mix, oikawaPosition, type gardenSample, type sceneSample } from './developer-motion';

const GATE_Z = 0;
const HOUSE_Z = 22;
const HOUSE_BASE = -.25;
const HOUSE_SCALE = .00965;
const HOUSE_THRESHOLD = HOUSE_BASE + (887 - 775) * HOUSE_SCALE;

export function buildDeveloperSpace(canvas: HTMLCanvasElement, assets: Assets) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'high-performance'});
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b5c6a2');
  const camera = new THREE.PerspectiveCamera(46, 1, .045, 150);
  const textures = new Map<AssetId, THREE.Texture>();
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();

  function texture(id: AssetId) {
    const cached = textures.get(id);
    if (cached) return cached;
    const map = new THREE.Texture(assets.images[id]);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (assets.images[id]) map.needsUpdate = true;
    textures.set(id, map);
    return map;
  }

  function material(params: THREE.MeshBasicMaterialParameters) {
    const result = new THREE.MeshBasicMaterial(params);
    materials.add(result);
    return result;
  }

  function plane(parent: THREE.Object3D, w: number, h: number, surface: THREE.MeshBasicMaterial, x: number, y: number, z: number) {
    const geometry = new THREE.PlaneGeometry(w, h);
    geometries.add(geometry);
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.set(x, y, -z);
    parent.add(mesh);
    return mesh;
  }

  function art(parent: THREE.Object3D, id: AssetId, width: number, height: number, x: number, y: number, z: number) {
    // Alpha-tested artwork occludes objects behind it, including at side angles.
    return plane(parent, width, height, material({map: texture(id), alphaTest: .43, side: THREE.DoubleSide}), x, y, z);
  }

  function reveal(mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>, opacity: number) {
    mesh.visible = opacity > .001;
    const blending = opacity < .999;
    mesh.material.transparent = blending;
    mesh.material.alphaTest = blending ? .018 : .43;
    mesh.material.depthWrite = !blending;
    mesh.material.opacity = opacity;
  }

  function box(parent: THREE.Object3D, w: number, h: number, depth: number, surface: THREE.Material, x: number, y: number, z: number) {
    const geometry = new THREE.BoxGeometry(w, h, depth);
    geometries.add(geometry);
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.set(x, y, -z);
    parent.add(mesh);
  }

  function doorway(kind: 'gate' | 'house', frameId: AssetId, rect: Rect, scale: number, base: number, distance: number) {
    const group = new THREE.Group();
    group.position.z = -distance;
    scene.add(group);
    const image = assets.images[frameId]!;
    const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
    const frame = art(group, frameId, w, h, 0, base + h / 2, 0);
    const [left, top, width, height] = rect;
    const bottom = base + (1 - top - height) * h;
    const openingWidth = width * w, openingHeight = height * h;
    const minX = (left - .5) * w;
    const trim = material({color: kind === 'gate' ? '#694022' : '#563621'});
    const edge = material({color: kind === 'gate' ? '#91613b' : '#78533a'});
    box(group, .08, openingHeight, .20, trim, minX - .04, bottom + openingHeight / 2, .12);
    box(group, .08, openingHeight, .20, trim, minX + openingWidth + .04, bottom + openingHeight / 2, .12);
    box(group, openingWidth, .055, .26, trim, 0, bottom - .025, .11);
    const hinges = (['left','right'] as const).map((side, i) => {
      const pivot = new THREE.Group();
      const sign = i === 0 ? 1 : -1;
      pivot.position.set(minX + i * openingWidth, bottom, -.067);
      group.add(pivot);
      const panelWidth = openingWidth / 2 + .004;
      box(pivot, panelWidth, openingHeight, .074, edge, sign * panelWidth / 2, openingHeight / 2, 0);
      const panel = art(pivot, `${kind}-${side}`, panelWidth, openingHeight, sign * panelWidth / 2, openingHeight / 2, -.038);
      panel.material.side = THREE.FrontSide;
      const back = art(pivot, `${kind}-${side}`, panelWidth, openingHeight, sign * panelWidth / 2, openingHeight / 2, .038);
      back.rotateY(Math.PI);
      back.material.color.set('#c9b5a3');
      return pivot;
    });
    return {
      group, frame,
      turn(progress: number) {
        hinges[0].rotation.y = progress * 1.58;
        hinges[1].rotation.y = -progress * 1.58;
      },
    };
  }

  const gate = doorway('gate', 'gate-frame', assets.gate, .0056, 0, GATE_Z);
  const house = doorway('house', 'house', assets.house, HOUSE_SCALE, HOUSE_BASE, HOUSE_Z);
  const backdrop = art(scene, 'garden', 127.8, 72, 0, 5.04, 48);
  backdrop.material.transparent = true;
  backdrop.material.depthWrite = false;
  const groundMap = texture('ground');
  groundMap.wrapS = groundMap.wrapT = THREE.MirroredRepeatWrapping;
  groundMap.repeat.set(10, 13);
  const lawnMaterial = material({map: groundMap, color: '#c4b59b'});
  lawnMaterial.onBeforeCompile = shader => {
    shader.uniforms.gardenPhoto = {value:texture('garden')};
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      '#include <common>\nuniform sampler2D gardenPhoto;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float luma = dot(diffuseColor.rgb, vec3(.21, .72, .07));
      float lawnVariation = .5 + .27 * sin(vMapUv.x * 2.3 + vMapUv.y * .74) + .2 * cos(vMapUv.y * 3.1 - vMapUv.x * 1.2);
      diffuseColor.rgb = mix(diffuseColor.rgb, luma * vec3(1.36, 1.13, .55), .66);
      diffuseColor.rgb *= .87 + lawnVariation * .36;
      float gardenDepth = 82.0 * vMapUv.y / 13.0 - 15.0;
      float gardenX = 90.0 * vMapUv.x / 10.0 - 45.0;
      vec2 lawnUV = vec2(.5 + gardenX / 127.8, .43 - max(0.0,48.0-gardenDepth) * .0044);
      vec3 gardenColor = texture2D(gardenPhoto, clamp(lawnUV,0.0,1.0)).rgb;
      diffuseColor.rgb = mix(diffuseColor.rgb, gardenColor, smoothstep(7.0,46.0,gardenDepth));
    `);
  };
  const lawn = plane(scene, 90, 82, lawnMaterial, 0, -.03, 26);
  lawn.rotation.x = -Math.PI / 2;

  // The tall rear view remains facing into the garden. Camera travels to its left.
  const oikawa = art(scene, 'garden-character', .852 / 1.846 * oikawaPosition.height, oikawaPosition.height,
    oikawaPosition.x, oikawaPosition.height / 2 + .012, oikawaPosition.z);
  const left = art(scene, 'maple-left', 6.89, 3.87, -3.85, 2.78, 8.6);
  const right = art(scene, 'maple-right', 7.1, 4, 4.45, 2.9, 9.4);
  const bushes = [[-3.3, 7.4, 1.75], [4.3, 11.4, 2.5], [-5.4, 16.4, 2.3], [5.8, 19.7, 2.7]].map(([x,z,w]) =>
    art(scene, 'grass', w, w * .56, x, w * .28 - .015, z));
  const lantern = art(scene, 'lantern', .68, 1.02, -2.15, .51, 8.7);
  const stones = Array.from({length: 15}, (_, i) => {
    const z = 1 + i * 1.42;
    const x = Math.sin(i * 2.8) * .26;
    const width = [1.37, 1.05, 1.22][i % 3];
    const stone = art(scene, 'stones', width, .76 + .1 * (i % 3), x, .011 + i * .0001, z);
    stone.rotation.set(-Math.PI / 2, 0, i % 2 ? .29 : -.17);
    return stone;
  });

  const shadeTexture = new THREE.DataTexture(new Uint8Array(Array.from({length: 32 * 32 * 4}, (_, i) => {
    if (i % 4 !== 3) return 255;
    const p = Math.floor(i / 4);
    return Math.round(255 * Math.max(0, 1 - Math.hypot(p % 32 - 15.5, Math.floor(p / 32) - 15.5) / 15.5) ** 1.5);
  })), 32, 32);
  shadeTexture.needsUpdate = true;
  const shadow = (x: number, y: number, z: number, width: number, length: number) => {
    const mesh = plane(scene, width, length, material({map: shadeTexture, color: '#241e16', transparent: true, depthWrite: false, opacity: .6}), x, y, z);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };
  const humanShadow = shadow(oikawaPosition.x, .019, oikawaPosition.z - .1, 1.05, .66);
  const lanternShadow = shadow(-2.15, .014, 8.65, 1.3, .82);
  const stoneShadows = stones.map(stone => shadow(stone.position.x + .035, .008, -stone.position.z,
    stone.geometry.parameters.width * 1.18, stone.geometry.parameters.height * 1.22));
  const greeneryShadows = bushes.map(bush => shadow(bush.position.x, .007, -bush.position.z,
    bush.geometry.parameters.width * 1.17, bush.geometry.parameters.width * .53));
  const foundationShadow = shadow(0, .008, 21.9, 18.6, 2.75);

  // Opaque side and roof surfaces keep the room behind the actual facade aperture.
  const room = new THREE.Group();
  room.position.z = -HOUSE_Z;
  scene.add(room);
  const floorTexture = texture('cedar').clone();
  floorTexture.wrapS = floorTexture.wrapT = THREE.MirroredRepeatWrapping;
  floorTexture.repeat.set(2, 4);
  const wood = material({map: floorTexture, color: '#826f5c'});
  const floorSurface = material({map: floorTexture, color: '#b59b7f'});
  // Project the bottom of the supplied interior onto the geometric floor.
  // At the rear plane this samples the same texels, continuing its light pools.
  floorSurface.onBeforeCompile = shader => {
    shader.uniforms.interiorPhoto = {value:texture('interior')};
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
      '#include <common>\nuniform sampler2D interiorPhoto;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float distanceToRear = 12.8 * vMapUv.y / 4.0 - 3.2;
      vec2 photoUV = vec2(.5 + (14.0 * vMapUv.x / 2.0 - 7.0) * 9.6 / (12.5 * max(distanceToRear,.01)),
        (-1.8 * 9.6 / max(distanceToRear,.01) + 1.845) / 7.035);
      float diffuseWindow = 1.0 + .2 * smoothstep(.3,.88,1.0-vMapUv.x / 2.0);
      diffuseColor.rgb *= diffuseWindow;
      float edge = smoothstep(-.055,.005,photoUV.y) * smoothstep(.0,.055,photoUV.x) * (1.0 - smoothstep(.945,1.0,photoUV.x));
      diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(interiorPhoto, clamp(photoUV,0.0,1.0)).rgb, edge);
    `);
  };
  const floor = plane(room, 14, 12.8, floorSurface, 0, HOUSE_THRESHOLD - .012, 6.4);
  floor.rotation.x = -Math.PI / 2;
  const interior = art(room, 'interior', 12.5, 7.035, 0, HOUSE_THRESHOLD + 3.45, 12.8);
  // Exterior wings mask the side of the room without showing a large box in the garden.
  const enclosure = new THREE.Group();
  room.add(enclosure);
  const wallMaps = [-1, 1].map(side => {
    const map = texture('interior').clone();
    map.repeat.set(.16, 1);
    map.offset.x = side === -1 ? 0 : .84;
    const panel = plane(enclosure, 12.8, 7.035, material({map, color:'#b69a7e'}), side * 6.23,
      HOUSE_THRESHOLD + 3.45, 6.4);
    panel.rotation.y = -side * Math.PI / 2;
    return map;
  });
  const ceilingMap = texture('interior').clone();
  ceilingMap.repeat.set(.68, .18);
  ceilingMap.offset.set(.16,.82);
  const ceiling = plane(enclosure, 12.5, 12.8, material({map:ceilingMap,color:'#9f886d'}), 0, HOUSE_THRESHOLD + 6.95, 6.4);
  ceiling.rotation.x = Math.PI / 2;
  for (const x of [-4.2, 4.2]) {
    box(room, .24, 4.1, .28, wood, x, HOUSE_THRESHOLD + 2.05, 5.5);
  }
  box(room, 12, .21, .3, wood, 0, HOUSE_THRESHOLD + 4.11, 5.5);
  const stairMap = texture('house').clone();
  stairMap.repeat.set(.09, .026);
  stairMap.offset.set(.455, .051);
  stairMap.needsUpdate = true;
  const stair = material({map:stairMap, color:'#c8b59d'});
  const stairEdge = material({map:stairMap, color:'#9f8f7b'});
  for (const step of [0, 1, 2, 3]) {
    const w = 3.14 + (3 - step) * .16;
    const h = HOUSE_THRESHOLD * (step + 1) / 4;
    const z = -1.37 + step * .43;
    box(house.group, w, h, .49, stairEdge, 0, h / 2, z);
    box(house.group, w + .04, .047, .50, stair, 0, h - .017, z);
  }
  const hachiman = art(room, 'interior-character', .852 / 1.846 * hachimanPosition.height,
    hachimanPosition.height, hachimanPosition.x, HOUSE_THRESHOLD + hachimanPosition.height / 2, hachimanPosition.z - HOUSE_Z);
  const interiorShadow = shadow(hachimanPosition.x, HOUSE_THRESHOLD + .012, hachimanPosition.z - .12, 1.1, .68);
  const dustPositions = new Float32Array(16 * 3);
  const dustGeometry = new THREE.BufferGeometry();
  const dustAttribute = new THREE.BufferAttribute(dustPositions, 3);
  dustAttribute.setUsage(THREE.DynamicDrawUsage);
  dustGeometry.setAttribute('position', dustAttribute);
  dustGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(-2, 2.65, -7), 5);
  geometries.add(dustGeometry);
  const dustMaterial = new THREE.PointsMaterial({
    map:shadeTexture, color:'#f5c387', size:.022, opacity:.18, transparent:true,
    depthWrite:false, blending:THREE.AdditiveBlending,
  });
  materials.add(dustMaterial);
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  room.add(dust);
  let roomReady = false;

  return {
    loadRoomTextures() {
      for (const id of roomAssets) {
        const map = texture(id);
        map.image = assets.images[id];
        map.needsUpdate = true;
      }
      floorTexture.image = assets.images.cedar;
      floorTexture.needsUpdate = true;
      wallMaps.forEach(map => {map.image = assets.images.interior; map.needsUpdate = true;});
      ceilingMap.image = assets.images.interior;
      ceilingMap.needsUpdate = true;
      roomReady = true;
    },
    resize(width: number, height: number) {
      camera.aspect = width / height;
      camera.fov = camera.aspect < .9 ? 65 : 49;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio, camera.aspect < .9 ? 1.65 : 2));
      renderer.setSize(width, height, false);
    },
    draw(pose: ReturnType<typeof sceneSample>, cue: ReturnType<typeof gardenSample>, px: number, py: number, ambience: number) {
      const {x, z, pass, approach, door, threshold, inside, push} = pose;
      const mobile = camera.aspect < .9;
      const fov = mobile ? mix(65, 51, pass) : 49;
      if (camera.fov !== fov) {camera.fov = fov; camera.updateProjectionMatrix();}
      const eyeY = mix(1.94, 1.76, pass) + .16 * approach + .15 * door + .38 * threshold;
      const pointerGain = 1 - .68 * Math.max(ease(1 - Math.abs(z) / 2), ease(1 - Math.abs(z - HOUSE_Z) / 2));
      const eyeZ = z - (mobile ? .35 * (1 - pass) : 0);
      camera.position.set(x + px * .21 * pointerGain, eyeY + py * .13 * pointerGain, -eyeZ);
      camera.lookAt(x * .35 + px * .085, eyeY + mix(.55, -.19, pass) - .18 * approach + .18 * threshold - .16 * push + py * .075, -eyeZ - 7);
      gate.group.visible = z < 1.88;
      gate.turn(pose.gate);
      house.turn(door);
      // Keep the matching garden backing visible between the swinging leaves.
      backdrop.material.opacity = mix(.67, 1, ease(cue.background));
      house.group.visible = cue.house > .001 && z < HOUSE_Z + .1;
      house.group.position.y = -.5 * (1 - ease(cue.house));
      reveal(house.frame, ease(cue.house));
      room.visible = cue.house >= .996;
      enclosure.visible = z > HOUSE_Z - .05;
      interior.visible = z > HOUSE_Z - 3.3;
      backdrop.visible = z < HOUSE_Z + 1;
      const outdoor = z < HOUSE_Z + .2;
      lawn.visible = outdoor;
      left.position.x = -3.85 - 1.1 * (1 - ease(cue.left));
      right.position.x = 4.45 + 1.1 * (1 - ease(cue.right));
      left.rotation.z = .008 * Math.sin(ambience * .74);
      right.rotation.z = .007 * Math.sin(ambience * .91 + 2.2);
      reveal(left, ease(cue.left));
      reveal(right, ease(cue.right));
      bushes.forEach((mesh, i) => {
        mesh.position.y = mesh.geometry.parameters.height / 2 - .015 - .24 * (1 - ease(cue.bushes));
        mesh.rotation.z = .004 * Math.sin(ambience * (.65 + i * .18) + i * 2);
        reveal(mesh, ease(cue.bushes));
      });
      reveal(lantern, ease(cue.bushes));
      lanternShadow.visible = outdoor && cue.bushes > 0;
      lanternShadow.material.opacity = ease(cue.bushes) * .61;
      stones.forEach(mesh => reveal(mesh, ease(cue.stones)));
      for (const mesh of stoneShadows) {
        mesh.visible = outdoor && cue.stones > .001;
        mesh.material.opacity = ease(cue.stones) * .53;
      }
      for (const mesh of greeneryShadows) {
        mesh.visible = outdoor && cue.bushes > .001;
        mesh.material.opacity = ease(cue.bushes) * .55;
      }
      foundationShadow.visible = outdoor && cue.house > .001;
      foundationShadow.material.opacity = ease(cue.house) * .83;
      reveal(oikawa, ease(cue.oikawa));
      humanShadow.visible = outdoor && cue.oikawa > 0;
      humanShadow.material.opacity = ease(cue.oikawa) * .72;
      // A softly lit backing is visible through the house door before the room
      // settles. The same plane completes its reveal after the camera enters.
      interior.material.color.setScalar(roomReady ? mix(.62, 1, inside) : .2);
      hachiman.position.y = HOUSE_THRESHOLD + hachimanPosition.height / 2 - .065 * (1 - pose.hachiman);
      reveal(hachiman, pose.hachiman);
      interiorShadow.visible = pose.hachiman > 0;
      interiorShadow.material.opacity = pose.hachiman * .74;
      // A sparse, shallow group in the window light. Nothing is attached to
      // the screen, and the dust stays put when the scroll is reversed.
      dust.visible = inside > .1 && pose.technical < .998;
      dustMaterial.opacity = inside * .18;
      if (dust.visible) {
        for (let i = 0; i < dustAttribute.count; i++) {
          const seed = i * 2.39996;
          const t = ambience * (.12 + i % 3 * .028);
          dustAttribute.setXYZ(i, -2.8 + (i % 5) * .5 + .17 * Math.sin(t + seed),
            HOUSE_THRESHOLD + .77 + (i % 7) * .33 + .12 * Math.sin(t * .83 + seed),
            -5.4 - (i % 6) * .69 + .19 * Math.cos(t + seed));
        }
        dustAttribute.needsUpdate = true;
      }
      renderer.render(scene, camera);
      return renderer.info.render.calls;
    },
    dispose() {
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(surface => surface.dispose());
      textures.forEach(map => map.dispose());
      shadeTexture.dispose();
      floorTexture.dispose();
      stairMap.dispose();
      wallMaps.forEach(map => map.dispose());
      ceilingMap.dispose();
      renderer.dispose();
    },
  };
}
