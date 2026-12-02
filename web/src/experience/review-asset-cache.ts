import { assetsOrigin } from './cinematic';

// Keep validated source bytes in this tab across App Router navigation.
// Each renderer still owns and disposes its decoded textures and GPU objects.
const assets = new Map<string, Promise<Blob>>();
export function reviewAsset(path: string) {
  let resource = assets.get(path);
  if (!resource) {
    resource = fetch(assetsOrigin + path, { signal: AbortSignal.timeout(30000) }).then(response => {
      if (!response.ok) throw new Error('The validated preview asset is unavailable: ' + path);
      return response.blob();
    }).catch(error => {
      assets.delete(path);
      throw error;
    });
    assets.set(path, resource);
  }
  return resource;
}

export async function withReviewObjectURL<T>(path: string, load: (url: string) => Promise<T>) {
  const url = URL.createObjectURL(await reviewAsset(path));
  try {
    return await load(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}
