import * as THREE from 'three';
import { court } from '@/content/day5';
import type { SceneModel } from './scene-renderer';

function volleyballModel() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  const pixels = ctx.createImageData(canvas.width, canvas.height);
  const pigments = [[237,227,202],[24,46,78],[244,119,33]];
  // Six spherical sectors of three inset panels each, with actual surface seams.
  for (let y = 0; y < canvas.height; y++) {
    const polar = (y + .5) / canvas.height * Math.PI;
    for (let x = 0; x < canvas.width; x++) {
      const azimuth = (x + .5) / canvas.width * Math.PI * 2;
      const xyz = [Math.sin(polar)*Math.cos(azimuth), Math.cos(polar), Math.sin(polar)*Math.sin(azimuth)];
      const normal = xyz.map(Math.abs);
      const axis = normal.indexOf(Math.max(...normal));
      const u = xyz[(axis+1)%3]/normal[axis], v = xyz[(axis+2)%3]/normal[axis];
      const cut = u + .12 * Math.sin(v * Math.PI);
      const panel = cut < -.35 ? 0 : cut < .35 ? 1 : 2;
      const group = axis * 2 + Number(xyz[axis] < 0);
      const color = pigments[(panel + group) % 3];
      const seam = 1 - Math.max(Math.abs(u),Math.abs(v)) < .015 || Math.abs(Math.abs(cut)-.35) < .017;
      const grain = (((Math.imul(x + 31, y + 79) ^ Math.imul(y, 1559)) >>> 3) & 7) - 3.5;
      const i = (y * canvas.width + x) * 4;
      for (let channel = 0; channel < 3; channel++) pixels.data[i+channel] = color[channel] * (seam ? .57 : 1) + grain;
      pixels.data[i+3] = 255;
    }
  }
  ctx.putImageData(pixels,0,0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 5;
  return new THREE.Mesh(new THREE.SphereGeometry(court.ballRadius, 72, 48),
    new THREE.MeshPhysicalMaterial({ map, roughness: .58, clearcoat: .08, clearcoatRoughness: .8 }));
}

export function makeScene(): SceneModel {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#22304b');
  scene.fog = new THREE.Fog('#273654',26,67);
  const wood = new THREE.MeshStandardMaterial({ roughness: .7 });
  const navy = new THREE.MeshStandardMaterial({ color: '#233653', roughness: .76 });
  const steel = new THREE.MeshStandardMaterial({ color: '#536782', metalness: .45, roughness: .44 });
  const amber = new THREE.MeshStandardMaterial({ color: '#d76f2c', roughness: .72 });
  const chalk = new THREE.MeshStandardMaterial({ color: '#fff4df', roughness: .73 });
  const redBand = new THREE.MeshStandardMaterial({ color: '#b8362d', roughness: .7 });
  const dim = new THREE.MeshStandardMaterial({ color: '#334764', roughness: .87 });
  const form = new THREE.BoxGeometry(1,1,1);
  function box(size: [number,number,number], at: [number,number,number], material: THREE.Material) {
    const mesh = new THREE.Mesh(form,material);
    mesh.scale.set(...size);
    mesh.position.set(...at);
    scene.add(mesh);
    return mesh;
  }
  const width = court.width, length = court.length, line = court.line;

  box([22,.14,28],[0,-.083,0],navy);
  const planks = new THREE.InstancedMesh(form,wood,50*10);
  const block = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < 50*10; i++) {
    const row = Math.floor(i/10), col = i%10;
    block.position.set(-width/2 + (row + .5)*width/50, -.009, -length/2 + (col+.5)*length/10);
    block.scale.set(width/50-.001,.017,length/10-.003);
    block.updateMatrix();
    planks.setMatrixAt(i,block.matrix);
    tint.setHSL(.087 + .011*Math.sin(row*3.71), .52, .55 + .034*Math.cos(i*8.41), THREE.SRGBColorSpace);
    planks.setColorAt(i,tint);
  }
  scene.add(planks);
  for (const x of [-width/2 + line/2, width/2-line/2]) box([line,.006,length],[x,.003,0],chalk);
  for (const z of [-length/2+line/2,-court.attack+line/2,0,court.attack-line/2,length/2-line/2])
    box([width,.006,line],[0,.003,z],chalk);
  for (const x of [-width/2-court.postOffset,width/2+court.postOffset]) {
    box([.095,court.netHeight+.12,.095],[x,(court.netHeight+.12)/2,0],steel);
    box([.22,1.8,.22],[x,.9,0],amber);
  }
  box([court.netWidth,.07,.024],[0,court.netHeight-.035,0],chalk);
  box([court.netWidth,.05,.024],[0,court.netHeight-court.netDepth+.025,0],chalk);
  for (const y of [court.netHeight-.035,court.netHeight-court.netDepth+.025]) {
    box([width+2*court.postOffset,.012,.011],[0,y,0],chalk);
  }
  const wire: number[] = [];
  for (let i = 0; i <= 95; i++) {
    const x = -court.netWidth/2 + i*court.netWidth/95;
    wire.push(x,court.netHeight,0,x,court.netHeight-court.netDepth,0);
  }
  for (let i = 1; i < 10; i++) {
    const y = court.netHeight-i*court.netDepth/10;
    wire.push(-court.netWidth/2,y,0,court.netWidth/2,y,0);
  }
  const net = new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(wire,3));
  scene.add(new THREE.LineSegments(net,new THREE.LineBasicMaterial({ color: '#546184', transparent: true, opacity: .83 })));
  for (const x of [-width/2,width/2]) {
    box([.05,court.netDepth,.022],[x,court.netHeight-court.netDepth/2,0],chalk);
    box([.01,1.8,.011],[x,court.netHeight-.1,0],chalk);
    for(let i=0;i<4;i++) box([.012,.1,.012],[x,court.netHeight+.05+i*.20,0],redBand);
  }
  box([22,9,.4],[0,4.36,-14.45],navy);
  for (const side of [-1,1]) {
    box([.28,8.8,31],[side*10.86,4.4,0],navy);
    for(let i=0;i<4;i++) box([.69, .49 + i*.52,23],[side*(7.89 + .63*i),(.49 + i*.52)/2,-1],i%2 ? dim : steel);
    for(let i=0;i<7;i++) box([.28,8,.3],[side*10.45,3.9,-13 + i*4.2],steel);
  }
  const lightStrip = new THREE.MeshBasicMaterial({ color: '#f8e4c9' });
  for (let i=0;i<8;i++) {
    const z=-13+i*4;
    box([21,.155,.29],[0,8.0,z],steel);
    box([4,.039,.22],[-4.3,7.83,z],lightStrip);
    box([4,.039,.22],[4.3,7.83,z],lightStrip);
  }
  for(let i=0;i<8;i++) box([1.1,1.6,.04],[-6.9+i*1.97,4.83,-14.22],i%3===0 ? amber : steel);
  scene.add(new THREE.HemisphereLight('#fff7ed','#626c93',2.05));
  const key = new THREE.DirectionalLight('#fff2db',2.58);
  key.position.set(-3,10,5);
  const fill = new THREE.DirectionalLight('#aac4ff',.95);
  fill.position.set(7,6,-9);
  scene.add(key,fill);
  const ball = volleyballModel();
  scene.add(ball);
  const local = new THREE.Vector3();
  return {
    scene, ball,
    pose(view, entrance, turn) {
      view.position.set(6.15 + .55 * (1 - entrance), 6.65 + .47 * (1 - entrance), 17.6 - entrance * .9);
      view.lookAt(-.2, .15, -1.6);
      view.updateMatrixWorld();
      ball.position.copy(view.localToWorld(local.set(.31,.20,-1.24)));
      ball.rotation.set(.42,.82 + turn,-.24);
    },
  };
}
