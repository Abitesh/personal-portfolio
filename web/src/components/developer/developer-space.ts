import * as THREE from 'three';
import { roomAssets, type AssetId, type Assets, type Rect } from './developer-assets';
import { furnishGenkan } from './developer-genkan';
import { ease, hachimanPosition, houseZ, lanternPositions, mix, oikawaPosition, type gardenSample, type sceneSample } from './developer-motion';

const GATE_Z = 0;
const HOUSE_Z = houseZ;
const HOUSE_BASE = -.25;
const HOUSE_SCALE = .00965;
const HOUSE_THRESHOLD = HOUSE_BASE + (887 - 775) * HOUSE_SCALE;

export function buildDeveloperSpace(canvas: HTMLCanvasElement, assets: Assets) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'high-performance'});
  renderer.localClippingEnabled = true;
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
  const lanterns = lanternPositions.map(({x,z}) => art(scene,'lantern',.68,1.02,x,.51,z));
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
  const lanternShadows = lanternPositions.map(({x,z}) => shadow(x,.014,z-.05,1.3,.82));
  const stoneShadows = stones.map(stone => shadow(stone.position.x + .035, .008, -stone.position.z,
    stone.geometry.parameters.width * 1.18, stone.geometry.parameters.height * 1.22));
  const greeneryShadows = bushes.map(bush => shadow(bush.position.x, .007, -bush.position.z,
    bush.geometry.parameters.width * 1.17, bush.geometry.parameters.width * .53));
  const foundationShadow = shadow(0, .008, 21.9, 18.6, 2.75);

  // Opaque side and roof surfaces keep the room behind the actual facade aperture.
  const room = new THREE.Group();
  // Attach the room and exterior wings to the same lifting facade and pivots.
  // Once built, their depth and the camera frustum own visibility in either direction.
  house.group.add(room);
  const floorTexture = texture('cedar').clone();
  floorTexture.wrapS = floorTexture.wrapT = THREE.MirroredRepeatWrapping;
  floorTexture.repeat.set(2, 4);
  const wood = material({map: floorTexture, color: '#826f5c'});
  // Register the painting to real planes using the neutral room camera.
  // Sharing a single projection gives the step, floor, ceiling and wall returns
  // matching texels at their joins, even while the live camera moves.
  const projector = new THREE.PerspectiveCamera(49, 1672/941, .045, 40);
  projector.position.set(0,2.29,-2.92);
  projector.lookAt(0,.85,-9.92);
  projector.updateMatrixWorld();
  const projection = new THREE.Matrix4().multiplyMatrices(projector.projectionMatrix,projector.matrixWorldInverse);
  const paint = texture('genkan-plate');
  const floorY = HOUSE_THRESHOLD - .012;
  const stairRay = new THREE.Raycaster();
  stairRay.setFromCamera(new THREE.Vector2(0,1-2*.772),projector);
  const stairFoot = stairRay.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-floorY),new THREE.Vector3())!;
  const stepZ = -stairFoot.z;
  stairRay.setFromCamera(new THREE.Vector2(0,1-2*.697),projector);
  const stairHead = stairRay.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),stepZ),new THREE.Vector3())!;
  const stepRise = stairHead.y - floorY;
  const litInterior = {value:1};
  const entryRegistration = {value:1};
  const stairRegistration = {value:0};
  const roomEye = new THREE.Vector3();
  const roomRay = new THREE.Vector3();
  function interiorFinish(color:string, stone = false) {
    const surface = material({map:floorTexture,color,side:THREE.DoubleSide});
    surface.onBeforeCompile = shader => {
      shader.uniforms.genkanPaint = {value:paint};
      shader.uniforms.genkanProjection = {value:projection};
      shader.uniforms.genkanExposure = litInterior;
      shader.uniforms.genkanStone = {value:Number(stone)};
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGenkanRoom;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 projectedWorld = modelMatrix * vec4(transformed, 1.);
          vGenkanRoom = projectedWorld.xyz + vec3(0.,0.,${HOUSE_Z.toFixed(2)});`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D genkanPaint;
          uniform mat4 genkanProjection;
          uniform float genkanExposure;
          uniform float genkanStone;
          uniform float genkanRegistration;
          uniform float stairRegistration;
          varying vec3 vGenkanRoom;`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec3 eye = cameraPosition + vec3(0.,0.,${HOUSE_Z.toFixed(2)});
          vec3 ray = vGenkanRoom - eye;
          // The near scroll approach is much wider than the painted lens.
          // Apply one correction for the entire painting so the recessed
          // view stays square and the sill still meets the physical riser.
          vec3 recess = eye + ray * max(0.,(-6.8-eye.z)/min(-.001,ray.z));
          vec4 projected = genkanProjection * vec4(mix(vGenkanRoom,recess,genkanRegistration),1.);
          vec2 projectionUV = (projected.xy / max(.001, projected.w)) * .5 + .5;
          projectionUV.y += stairRegistration;
          vec2 edge = smoothstep(vec2(-.048),vec2(.016),min(projectionUV,1.-projectionUV));
          float coverage = edge.x * edge.y * step(.08,projected.w);
          vec3 interiorColor = texture2D(genkanPaint,clamp(projectionUV,0.,1.)).rgb;
          vec2 tile = vGenkanRoom.xz / vec2(.73,.64);
          vec2 joints = min(fract(tile),1.-fract(tile));
          vec2 sampleStone = vec2(.70,.041)+fract(tile)*vec2(.095,.086);
          float grout = smoothstep(.004,.024,min(joints.x,joints.y));
          float variation = .88 + .19 * fract(sin(dot(floor(tile),vec2(21.3,73.4))) * 723.2);
          vec3 stone = texture2D(genkanPaint,sampleStone).rgb * variation * mix(.58,1.,grout);
          vec3 backing = mix(diffuseColor.rgb,stone,genkanStone);
          diffuseColor.rgb = mix(backing, interiorColor, coverage) * genkanExposure;`);
      shader.uniforms.genkanRegistration = entryRegistration;
      shader.uniforms.stairRegistration = stairRegistration;
    };
    return surface;
  }
  const paintedWood = interiorFinish('#ac7d56');
  const paintedStone = interiorFinish('#8b7764',true);
  function roomFloor(start:number, end:number, y:number, surface:THREE.MeshBasicMaterial) {
    plane(room,12.48,end-start,surface,0,y,(start+end)/2).rotation.x = -Math.PI/2;
  }
  roomFloor(-.04,stepZ,floorY,paintedStone);
  roomFloor(stepZ,12.85,floorY+stepRise,paintedWood);
  plane(room,12.48,stepRise,paintedWood,0,floorY+stepRise/2,stepZ);
  plane(room,12.48,6.1,paintedWood,0,floorY+3.05,12.82);

  // The original spatial enclosure still owns the view from the garden and
  // from either direction at the door. The projected finish is on its inside.
  const enclosure = new THREE.Group();
  room.add(enclosure);
  for (const side of [-1,1]) {
    const panel = plane(enclosure,11.35,4.81,paintedWood,side*2.65,
      HOUSE_THRESHOLD+2.36,7.12);
    panel.rotation.y = -side * Math.PI / 2;
  }
  const warmPlaster = material({color:'#bd976a'});
  const foundation = material({color:'#8c7663'});
  const eaves = material({color:'#554c45'});
  const frontTrim = material({color:'#9c795d',map:floorTexture});
  const openingEdge = assets.house[2] * assets.images.house!.naturalWidth * HOUSE_SCALE / 2;
  for (const side of [-1,1]) {
    // Outer wings cover the shallow edge-on view and close the wall to the foundation.
    box(enclosure,.18,3.6,12.75,warmPlaster,side*6.35,2.67,6.39);
    box(enclosure,.34,.75,12.8,foundation,side*6.35,.41,6.39);
    box(enclosure,.42,.27,12.8,eaves,side*6.57,4.52,6.39);
    box(enclosure,4.72,3.15,.14,warmPlaster,side*(openingEdge+2.35),HOUSE_THRESHOLD+1.575,.19);
    // The doorway is a short plaster-and-timber throat, not a gap into the garden.
    box(enclosure,.115,3.22,1.57,frontTrim,side*(openingEdge+.066),HOUSE_THRESHOLD+1.59,.75);
    box(enclosure,.14,3.17,.18,wood,side*(openingEdge+.093),HOUSE_THRESHOLD+1.58,1.51);
    box(enclosure,.14,3.45,.19,frontTrim,side*2.57,HOUSE_THRESHOLD+1.72,4.02);
    const roofRise = 1.15, roofRun = 6.36;
    const roof = plane(enclosure,Math.hypot(roofRise,roofRun),12.85,paintedWood,
      side*roofRun/2,HOUSE_THRESHOLD+4.5+roofRise/2,6.42);
    roof.rotation.set(Math.PI/2,0,-side*Math.atan2(roofRise,roofRun),'ZYX');
  }
  const gable = new THREE.Shape();
  gable.moveTo(-6.36,HOUSE_THRESHOLD+3.23);
  gable.lineTo(6.36,HOUSE_THRESHOLD+3.23);
  gable.lineTo(6.36,HOUSE_THRESHOLD+4.53);
  gable.lineTo(0,HOUSE_THRESHOLD+5.65);
  gable.lineTo(-6.36,HOUSE_THRESHOLD+4.53);
  gable.closePath();
  const gableMesh = new THREE.ShapeGeometry(gable);
  geometries.add(gableMesh);
  const gableFinish = material({map:floorTexture,color:'#775943',side:THREE.DoubleSide});
  for(const depth of [.24,12.83]) {
    const timber = new THREE.Mesh(gableMesh,gableFinish);
    timber.position.z = -depth;
    enclosure.add(timber);
  }
  box(enclosure,12.52,.43,.23,wood,0,HOUSE_THRESHOLD+3.35,.07);
  box(enclosure,3.29,.15,1.54,frontTrim,0,HOUSE_THRESHOLD+3.14,.76);
  box(enclosure,5.29,.19,.21,frontTrim,0,HOUSE_THRESHOLD+3.40,4.02);
  box(enclosure,12.6,4.55,.16,warmPlaster,0,HOUSE_THRESHOLD+2.25,12.93);
  const stairMap = texture('house').clone();
  stairMap.repeat.set(.09, .026);
  stairMap.offset.set(.455, .051);
  stairMap.needsUpdate = true;
  const stair = material({map:stairMap, color:'#c8b59d'});
  const stairEdge = material({map:stairMap, color:'#9f8f7b'});
  const propShadows: ReturnType<typeof shadow>[] = [];
  furnishGenkan({
    room, threshold: HOUSE_THRESHOLD, art,
    aspect(id) {
      const image = assets.images[id]!;
      return image.naturalWidth / image.naturalHeight;
    },
    shadow(x,z,width,length) {
      propShadows.push(shadow(x,HOUSE_THRESHOLD+.005,HOUSE_Z+z,width,length));
    },
    suspend(x,z,y) {
      const top = HOUSE_THRESHOLD + 5.65 - x * 1.15 / 6.36;
      box(room,.014,top-y,.014,material({color:'#452819'}),x,(top+y)/2,z);
      const spill = plane(room,.91,.93,material({map:shadeTexture,color:'#fbc47b',
        transparent:true,depthWrite:false,opacity:.07,blending:THREE.AdditiveBlending}),
        x,y-.31,z+.09);
      spill.renderOrder = -1;
    },
  });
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
  const headPoint = new THREE.Vector3();
  const footPoint = new THREE.Vector3();

  return {
    prepareRoom() {
      // Upload the shared room sources on entry to the scene, then prime the
      // floor and room variants while the visitor is still at the outer gate.
      [...roomAssets.map(texture),floorTexture].forEach(map => renderer.initTexture(map));
      renderer.compile(scene,camera);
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
      const eyeY = mix(1.94, 1.76, pass) + .16 * approach + .15 * door + .22 * threshold;
      const pointerGain = 1 - .68 * Math.max(ease(1 - Math.abs(z) / 2), ease(1 - Math.abs(z - HOUSE_Z) / 2));
      const eyeZ = z - (mobile ? .35 * (1 - pass) : 0);
      camera.position.set(x + px * .21 * pointerGain, eyeY + py * .13 * pointerGain, -eyeZ);
      camera.lookAt(x * .35 + px * .085, eyeY + mix(.55, -.19, pass) - .18 * approach + .18 * threshold
        - 1.01 * inside - .24 * push + py * .075, -eyeZ - 7);
      gate.group.visible = z < 1.88;
      gate.turn(pose.gate);
      house.turn(door);
      // Keep the matching garden backing visible between the swinging leaves.
      backdrop.material.opacity = mix(.67, 1, ease(cue.background));
      house.group.visible = cue.house > .001;
      house.group.position.y = -.5 * (1 - ease(cue.house));
      reveal(house.frame, ease(cue.house));
      room.visible = cue.house >= .996;
      propShadows.forEach(shade => {shade.visible = room.visible;});
      const outdoor = z < HOUSE_Z + .2;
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
      lanterns.forEach(lantern => reveal(lantern,ease(cue.bushes)));
      for (const lampShadow of lanternShadows) {
        lampShadow.visible = outdoor && cue.bushes > 0;
        lampShadow.material.opacity = ease(cue.bushes) * .61;
      }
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
      litInterior.value = mix(.82, 1, inside);
      entryRegistration.value = 1 - push;
      roomEye.copy(camera.position);
      roomEye.z += HOUSE_Z;
      roomRay.copy(stairFoot).sub(roomEye);
      const recess = Math.max(0,(-6.8-roomEye.z)/Math.min(-.001,roomRay.z));
      roomRay.multiplyScalar(mix(1,recess,entryRegistration.value)).add(roomEye).applyMatrix4(projection);
      stairRegistration.value = .228 - (.5 + .5 * roomRay.y);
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
      const foot = footPoint.set(hachimanPosition.x,HOUSE_THRESHOLD,-hachimanPosition.z).project(camera).y;
      const head = headPoint.set(hachimanPosition.x,HOUSE_THRESHOLD+hachimanPosition.height,-hachimanPosition.z).project(camera).y;
      return {calls:renderer.info.render.calls, facade:house.group.visible, room:room.visible,
        lanterns:lanterns.filter(item => item.visible).length,
        hachimanHeight:hachiman.visible ? (head-foot)/2 : 0,
        hachimanFoot:hachiman.visible ? (1-foot)/2 : 0};
    },
    dispose() {
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(surface => surface.dispose());
      textures.forEach(map => map.dispose());
      shadeTexture.dispose();
      floorTexture.dispose();
      stairMap.dispose();
      renderer.dispose();
    },
  };
}
