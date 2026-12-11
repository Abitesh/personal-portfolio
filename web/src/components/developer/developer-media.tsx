'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import styles from './developer.module.css';
export type DeveloperMediaAsset = {src:string; width:number; height:number};
export type DeveloperMedia = Partial<Record<string,DeveloperMediaAsset>>;
const Media = createContext<DeveloperMedia>({});
export function DeveloperMediaProvider({media,children}:{media:DeveloperMedia;children:ReactNode}) {
  return <Media.Provider value={media}>{children}</Media.Provider>;
}
export const useDeveloperMedia = () => useContext(Media);

function Artwork({asset,alt,enlarge,fallback}:{asset:DeveloperMediaAsset;alt:string;enlarge:boolean;fallback:ReactNode}) {
  const [failed,setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  // The exact same-origin asset is used for the preview and native full-size
  // inspection. No public optimizer or third-party image service receives it.
  // eslint-disable-next-line @next/next/no-img-element
  const image = <img src={asset.src} width={asset.width} height={asset.height} alt={alt} className={enlarge ? styles.architectureImage : styles.interestArtwork} loading={enlarge ? 'eager' : 'lazy'} decoding="async" onError={()=>setFailed(true)}/>;
  return enlarge ? <a className={styles.diagramLink} href={asset.src} target="_blank" rel="noopener noreferrer" aria-label={`Enlarge ${alt} (opens new tab)`}>{image}<span>Inspect full diagram ↗</span></a> : image;
}
export function DeveloperArtwork({asset,alt,enlarge=false,fallback}:{asset?:DeveloperMediaAsset;alt:string;enlarge?:boolean;fallback:ReactNode}) {
  return asset ? <Artwork key={asset.src} asset={asset} alt={alt} enlarge={enlarge} fallback={fallback}/> : <>{fallback}</>;
}
