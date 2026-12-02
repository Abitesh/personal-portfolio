import * as THREE from 'three';
import { perchHeight } from './npc-placement';

export function reviewApple() {
  const fruit = new THREE.Group();
  const outline = [[0,-.053],[.025,-.059],[.043,-.043],[.055,-.014],[.062,.014],[.057,.037],[.037,.057],[.017,.054],[0,.042]]
    .map(point => new THREE.Vector2(...point));
  const skin = new THREE.MeshStandardMaterial({ color: 0xfa5b46, roughness: .34, vertexColors: true });
  const form = new THREE.LatheGeometry(outline, 20);
  const p = form.attributes.position;
  const color = new THREE.Color();
  const colors: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const angle = Math.atan2(p.getX(i), p.getZ(i));
    color.setHSL(.023 + Math.cos(angle * 3) * .014, .74, .42 + p.getY(i) * 1.4 + Math.sin(angle * 5) * .042);
    colors.push(color.r, color.g, color.b);
  }
  form.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  fruit.add(new THREE.Mesh(form, skin));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.004, .005, .029, 6),
    new THREE.MeshStandardMaterial({ color: 0x4f3622 }));
  stem.position.set(.004, .057, 0);
  stem.rotation.z = -.25;
  fruit.add(stem);
  return fruit;
}

export function benchSidePerch() {
  const root = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: 0x34413b, roughness: .67, metalness: .44 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x77705c, roughness: .48, metalness: .58 });
  function column(a: number, b: number, h: number, y: number, mat = iron) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 12), mat);
    mesh.position.y = y;
    mesh.receiveShadow = mesh.castShadow = true;
    root.add(mesh);
  }
  column(.28, .32, .09, .045);
  column(.09, .124, perchHeight - .21, (perchHeight - .21) / 2 + .08);
  column(.145, .10, .13, perchHeight - .10, bronze);
  // A two-sided maintenance crown supports the crouch, beside the existing bench.
  const platform = new THREE.Mesh(new THREE.BoxGeometry(.71, .076, .51), iron);
  platform.position.y = perchHeight - .038;
  platform.castShadow = platform.receiveShadow = true;
  root.add(platform);
  for (const x of [-.23, .23]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(.027, .027, .3, 8), bronze);
    strut.position.set(x * .62, perchHeight - .18, 0);
    strut.rotation.z = -Math.sign(x) * .71;
    root.add(strut);
  }
  return root;
}
