import * as THREE from 'three';

type Parts = {
  room: THREE.Group;
  threshold: number;
  cedar: THREE.Texture;
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
};

/** Low-cost household props, with warmth baked into the visible faces. */
export function furnishGenkan({room,threshold,cedar,geometries,materials}: Parts) {
  function surface(color: string, wood = false) {
    const mat = new THREE.MeshBasicMaterial({color,map:wood ? cedar : null});
    materials.add(mat);
    return mat;
  }
  function prop(geometry: THREE.BufferGeometry, finish: THREE.Material | THREE.Material[], x: number, y: number, depth: number) {
    geometries.add(geometry);
    const mesh = new THREE.Mesh(geometry, finish);
    mesh.position.set(x, threshold + y, -depth);
    room.add(mesh);
    return mesh;
  }
  const walnut = surface('#775441', true);
  const rim = surface('#b28a63', true);
  const drawer = surface('#b28a66', true);
  const dark = surface('#3a2722');
  const cabinet = [walnut,walnut,rim,dark,drawer,walnut];
  const x = 1.22, depth = 5.31;
  prop(new THREE.BoxGeometry(.79,.62,.39), cabinet, x,.33,depth);
  prop(new THREE.BoxGeometry(.85,.045,.43), rim,x,.66,depth);
  for (const offset of [-.19,.19]) {
    prop(new THREE.BoxGeometry(.365,.5,.035),drawer,x+offset,.33,depth-.21);
    prop(new THREE.BoxGeometry(.023,.083,.018),dark,x+offset*.23,.34,depth-.236);
  }
  prop(new THREE.BoxGeometry(.78,.075,.38),dark,x,.036,depth);
  const pot = surface('#70654d'), soil = surface('#3d3022'), stem = surface('#624433');
  prop(new THREE.CylinderGeometry(.102,.074,.105,10),pot,x,.735,depth);
  prop(new THREE.CylinderGeometry(.095,.095,.012,10),soil,x,.787,depth);
  prop(new THREE.CylinderGeometry(.014,.023,.19,7),stem,x+.014,.871,depth).rotation.z = -.24;
  const leaves = ['#37452a','#4d5f3a','#63734a'].map(color => surface(color));
  [[-.10,.96,.014,.081],[.00,1.01,-.031,.082],[.092,.96,.006,.069],[.054,.993,-.025,.06],
    [-.131,.915,.061,.054],[-.025,.968,.05,.063]].forEach(([offset,y,d,r],i) => {
    const crown = prop(new THREE.IcosahedronGeometry(r,1),leaves[i%leaves.length],x+offset,y,depth+d);
    crown.scale.set(1.13,.61,.87);
  });

  const sole = surface('#37312b');
  const cloth = [surface('#8b6651'),surface('#657264')];
  for (let pair=0; pair<cloth.length; pair++) {
    for (const foot of [-1,1]) {
      const px = -.68 - pair * .28 + foot * .054;
      const rest = 5.07 + pair * .10;
      prop(new THREE.SphereGeometry(1,10,6),sole,px,.013,rest).scale.set(.049,.022,.125);
      const toe = prop(new THREE.SphereGeometry(1,10,6),cloth[pair],px,.035,rest+.047);
      toe.scale.set(.049,.038,.071);
    }
  }
}
