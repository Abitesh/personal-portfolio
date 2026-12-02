import * as THREE from 'three';

export function disposeScene(root: THREE.Object3D, exclude = new Set<THREE.Texture>()) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const bitmaps = new Set<ImageBitmap>();

  root.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (Array.isArray(mesh.material)) mesh.material.forEach(material => materials.add(material));
    else if (mesh.material) materials.add(mesh.material);
    if (object instanceof THREE.InstancedMesh) object.dispose();
    if (object instanceof THREE.Light && 'shadow' in object) {
      (object.shadow as THREE.LightShadow | undefined)?.dispose();
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture && !exclude.has(value)) textures.add(value);
    }
    material.dispose();
  }
  for (const texture of textures) {
    const image = texture.source?.data;
    if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap) bitmaps.add(image);
    if (texture.mipmaps) {
      for (const mip of texture.mipmaps) if (typeof ImageBitmap !== 'undefined' && mip instanceof ImageBitmap) bitmaps.add(mip);
    }
    texture.dispose();
  }
  for (const bitmap of bitmaps) bitmap.close();
  root.clear();
}
