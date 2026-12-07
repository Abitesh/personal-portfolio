export const assetIds=['gate-frame','gate-left','gate-right','garden','stones','lantern','maple-left','maple-right','grass','house','house-left','house-right','interior','garden-character','interior-character','asanoha','seigaiha','shippo','kikko','sayagata','kagome','ground','washi','cedar'] as const;
export type AssetId=typeof assetIds[number];
export type Rect=readonly [number,number,number,number];
export const roomAssets = ['interior', 'interior-character', 'cedar'] as const;
export type Assets={urls:Partial<Record<AssetId,string>>;images:Partial<Record<AssetId,HTMLImageElement>>;gate:Rect;house:Rect;loadRoom:()=>Promise<void>;release:()=>void};
const origin='http://127.0.0.1:3310/developer/';
function rect(value:unknown):value is Rect {return Array.isArray(value)&&value.length===4&&value.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1)&&value[2]>0&&value[3]>0&&value[0]+value[2]<=1.001&&value[1]+value[3]<=1.001;}
export async function loadDeveloperAssets(signal:AbortSignal):Promise<Assets>{
  const response=await fetch(origin+'index.json',{signal});if(!response.ok)throw Error('Asset service unavailable');
  const data=await response.json();
  if(data.version!==2||!rect(data.gate)||!rect(data.house))throw Error('Spatial environment pack unavailable');
  const urls: Assets['urls'] = {};
  const images: Assets['images'] = {};
  const later = new Set<AssetId>(roomAssets);
  for(const id of assetIds)if(!data.assets?.includes(id))throw Error('Missing '+id);
  // The private server intentionally uses no-store. Fetch once, retain local
  // object URLs, and decode before publishing the scene; no repeated HTTP loads.
  let released=false;
  let room: Promise<void> | undefined;
  const release=()=>{if(released)return;released=true;Object.values(urls).forEach(url=>URL.revokeObjectURL(url));};
  async function receive(id: AssetId) {
    const res=await fetch(origin+id+'.webp',{signal});if(!res.ok)throw Error('Missing '+id);
    const blob=await res.blob();if(signal.aborted||released)throw new DOMException('Aborted','AbortError');
    urls[id]=URL.createObjectURL(blob);const img=new Image();img.src=urls[id];await img.decode();images[id]=img;
  }
  function loadRoom() {
    return room ??= Promise.all(roomAssets.map(receive)).then(() => {});
  }
  try {
    await Promise.all(assetIds.filter(id=>!later.has(id)).map(receive));
    if(signal.aborted)throw new DOMException('Aborted','AbortError');
    return {urls,images,gate:data.gate,house:data.house,loadRoom,release};
  }catch(error){release();throw error;}
}
