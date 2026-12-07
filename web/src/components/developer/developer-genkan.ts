import * as THREE from 'three';
import type {AssetId} from './developer-assets';

type Cutout = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

type Props = {
  room: THREE.Group;
  threshold: number;
  aspect: (id: AssetId) => number;
  art: (parent: THREE.Object3D, id: AssetId, width: number, height: number, x: number, y: number, z: number) => Cutout;
  shadow: (x: number, z: number, width: number, length: number) => void;
  suspend: (x: number, z: number, y: number) => void;
};

export function furnishGenkan({room, threshold, aspect, art, shadow, suspend}: Props) {
  const cabinet = {x:1.43, z:5.75, width:.92};
  const height = cabinet.width / aspect('getabako');
  art(room, 'getabako', cabinet.width, height, cabinet.x, threshold + height / 2, cabinet.z).rotation.y = -.10;
  shadow(cabinet.x, cabinet.z + .08, 1.16, .57);
  const potHeight = .38;
  art(room,'bonsai',potHeight * aspect('bonsai'),potHeight,cabinet.x+.026,
    threshold + height * .92 + potHeight / 2,cabinet.z+.055);

  const lamp = {x:1.56, z:5.94, top:2.91, height:.57};
  art(room,'paper-lantern',lamp.height * aspect('paper-lantern'),lamp.height,lamp.x,
    lamp.top - lamp.height / 2,lamp.z);
  suspend(lamp.x,lamp.z,lamp.top - .012);

  const pairs = [
    {id:'slippers-sage', x:-.98, z:5.59},
    {id:'slippers-ash', x:-.72, z:5.57},
    {id:'slippers-clay', x:-.46, z:5.55},
  ] as const;
  for(const {id,x,z} of pairs) {
    const width = .238, span = width / aspect(id);
    const mat = art(room,id,width,span,x,threshold + .041 + span * .17,z);
    // The artwork already includes foreshortening. Lean the shallow cutout
    // over its footprint to retain the painted toe volume at eye level.
    mat.rotation.x = -.81;
    shadow(x,z+.015,.29,.24);
  }
}
