import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { SceneModel } from './scene-renderer';

function screen(kind: 'reel' | 'timeline') {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 480;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#141022';
  context.fillRect(0, 0, 960, 480);
  if (kind === 'reel') {
    const gradient = context.createLinearGradient(75, 445, 840, 20);
    gradient.addColorStop(0, '#241b36');
    gradient.addColorStop(.52, '#7154a9');
    gradient.addColorStop(1, '#b8a1ff');
    context.fillStyle = gradient;
    context.fillRect(42, 30, 876, 416);
    context.fillStyle = '#f0ebff';
    context.font = '700 76px sans-serif';
    context.fillText('THE MOTION', 100, 236);
    context.fillText('STUDIO', 100, 322);
    context.fillStyle = '#cdbdff';
    context.font = '27px sans-serif';
    context.fillText('SHOWREEL', 105, 380);
    context.strokeStyle = '#f0ebff70';
    context.strokeRect(69, 56, 822, 365);
  } else {
    context.fillStyle = '#e1d2ff';
    context.font = '700 52px sans-serif';
    context.fillText('THE CUT', 55, 89);
    for (let track = 0; track < 4; track++) {
      context.fillStyle = '#312842';
      context.fillRect(49, 126 + track * 75, 867, 61);
      for (let i = 0; i < 3; i++) {
        const x = 72 + (i * 245) + ((track + i) % 3) * 40;
        context.fillStyle = ['#9b78d9','#6553a6','#ab82bb','#655f89'][track];
        context.fillRect(x, 138 + track * 75, 145 + ((track + i) % 3) * 21, 37);
      }
    }
    context.fillStyle = '#faf1de';
    context.fillRect(505, 118, 3, 317);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}

export function makeScene(): SceneModel {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1b1429');
  const finish = (color: string, metalness = .07, roughness = .64) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const char = finish('#20192a', .48, .35), matte = finish('#392e4b'), key = finish('#b8afc8'), desk = finish('#4b3c55');
  const form = new RoundedBoxGeometry(1, 1, 1, 3, .055);
  const stage = new THREE.Group();
  scene.add(stage);
  function box(parent: THREE.Object3D, size: [number, number, number], at: [number, number, number], material: THREE.Material) {
    const part = new THREE.Mesh(form, material);
    part.scale.set(...size);
    part.position.set(...at);
    parent.add(part);
    return part;
  }
  box(stage, [16, 8, .25], [0, 3.2, -2.13], finish('#272037'));
  for (let i = 0; i < 27; i++) box(stage, [.065, 6, .13], [-6.4 + i * .49, 2.65, -1.98], matte);
  box(stage, [9.6, .2, 3.05], [0, -.12, -.04], desk);
  box(stage, [9.56, .07, .05], [0, -.144, 1.487], finish('#775a85'));
  for (const x of [-4.45, 4.45]) box(stage, [.28, 2.7, 1.48], [x, -1.5, -.48], char);
  box(stage, [20, .15, 12], [0, -2.63, 2], finish('#272030'));
  function monitor(x: number, dimensions: [number, number], type: 'reel' | 'timeline', yaw = 0) {
    const body = new THREE.Group();
    body.position.set(x, 0, -.83);
    body.rotation.y = yaw;
    stage.add(body);
    box(body, [1.10, .06, .66], [0, .03, .12], char);
    box(body, [.15, .72, .15], [0, .35, 0], matte);
    const [w, h] = dimensions;
    box(body, [w + .15, h + .145, .12], [0, .72 + h / 2, 0], char);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screen(type));
    panel.position.set(0, .72 + h / 2, .063);
    body.add(panel);
    return body;
  }
  const main = monitor(-1.37, [4.03, 2.10], 'reel');
  const side = monitor(2.21, [2.35, 1.42], 'timeline', -.2);
  const keyboard = new THREE.Group();
  keyboard.position.set(-.9, .057, .73);
  stage.add(keyboard);
  box(keyboard,[2.14,.1,.65],[0,0,0],char);
  const switches = new THREE.InstancedMesh(form,key,56);
  const keyTransform = new THREE.Object3D();
  for (let i = 0; i < 56; i++) {
    keyTransform.position.set(-.96 + (i % 14) * .147, .063, -.245 + Math.floor(i / 14) * .158);
    keyTransform.scale.set(.121, .037, .113);
    keyTransform.updateMatrix();
    switches.setMatrixAt(i,keyTransform.matrix);
  }
  keyboard.add(switches);
  box(stage,[.43,.15,.62],[.52,.081,.88],matte);
  const cameraProp = new THREE.Group();
  cameraProp.position.set(3.79,.03,.3);
  cameraProp.rotation.y = -.2;
  stage.add(cameraProp);
  box(cameraProp,[.76,.52,.49],[0,.26,0],char);
  box(cameraProp,[.39,.15,.29],[0,.58,-.02],matte);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(.229,.241,.34,32),char);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0,.29,.39);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(.193,32),finish('#5d537d',.58,.16));
  glass.position.set(0,.29,.563);
  cameraProp.add(lens,glass);
  const phones = new THREE.Group();
  phones.position.set(-4.01,.09,.27);
  stage.add(phones);
  box(phones,[.61,.065,.41],[0,-.03,0],char);
  box(phones,[.09,.73,.095],[0,.34,0],matte);
  const band = new THREE.Mesh(new THREE.TorusGeometry(.34,.036,9,32,Math.PI),key);
  band.position.y = .55;
  phones.add(band);
  for (const x of [-.32,.32]) box(phones,[.15,.26,.25],[x,.46,0],char);

  scene.add(new THREE.HemisphereLight('#f5e9ff','#433657',1.48));
  const lamp = new THREE.DirectionalLight('#fff0e6',2.55);
  lamp.position.set(-3,6,4);
  const violet = new THREE.PointLight('#8768cb',14,12,2);
  violet.position.set(4,3,-1.4);
  scene.add(lamp,violet);
  return {
    scene, targets: [main, side, cameraProp],
    pose(view, entrance) {
      view.position.set(.65 + (1 - entrance) * .8,2.35,10.3 - entrance * .42);
      view.lookAt(0,1.07,-.35);
    },
  };
}
