import Image from 'next/image';
import {useState} from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {useSource} from './about-media';
import { environment, mascots, type MemoryPhoto } from '@/content/about';
import styles from './about.module.css';

export function Photo({photo, eager=false}: {photo:MemoryPhoto;eager?:boolean}) {
  const src=useSource(photo.src);const [failed,setFailed]=useState<string>();
  return <span className={styles.photo} style={{'--photo-tone':photo.palette??'#c5c1ab',aspectRatio:photo.width&&photo.height?`${photo.width}/${photo.height}`:undefined} as CSSProperties}>
    {src&&src!==failed?<Image src={src} onError={()=>setFailed(src)} crossOrigin={src.startsWith('http')?'anonymous':undefined} alt={photo.alt} fill unoptimized sizes="(max-width: 600px) 90vw, 45vw" loading={eager?'eager':'lazy'} style={{objectFit:'contain',objectPosition:photo.focal??'center'}}/>:<span className={styles.photoPlaceholder} role="img" aria-label={photo.alt}><svg viewBox="0 0 100 64" aria-hidden="true"><rect x="1" y="1" width="98" height="62" rx="2" fill="none" stroke="currentColor" strokeOpacity=".35"/><circle cx="72" cy="17" r="7" fill="currentColor" opacity=".25"/><path d="M4 58 35 25 58 49 72 34 96 58Z" fill="currentColor" opacity=".24"/></svg><small>PHOTO SLOT</small><strong>{photo.alt.split(' — ')[0]}</strong><small>Awaiting personal artwork</small></span>}
  </span>;
}
export function Artwork({source,alt='',children,fit='contain',eager=false}:{source?:string;alt?:string;children?:ReactNode;fit?:'contain'|'cover';eager?:boolean}){const src=useSource(source);const [failed,setFailed]=useState<string>();return src&&src!==failed?<Image src={src} alt={alt} fill unoptimized sizes="100vw" loading={eager?'eager':'lazy'} crossOrigin={src.startsWith('http')?'anonymous':undefined} onError={()=>setFailed(src)} style={{objectFit:fit}}/>:<>{children}</>;}
export function Mascot({chapter}: {chapter:string}) {
  const src=mascots[chapter];
  const alt = chapter === 'opening' ? 'White Chibi-Totoro' : 'Chapter Totoro';
  return <span data-about-mascot className={styles.mascot} aria-label={src ? alt : 'Mascot artwork pending'}><Artwork source={src} alt={alt}><><svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 67Q10 52 20 29Q30 9 55 13Q64 29 57 44Q52 58 40 67Z" fill="#a5b778" stroke="#456645" strokeWidth="2"/><path d="M40 67 48 25M45 45 28 35M44 49 60 37" stroke="#456645" strokeWidth="2" fill="none"/></svg><small>MASCOT SLOT</small></></Artwork></span>;
}
const bands = [
  ['sky', .035, 0, 0, 0],
  ['clouds', .08, 100, 24, -24],
  ['mountains', .16, 220, 0, -32],
  ['hills', .30, 395, 0, 28],
  ['forest', .45, 490, 12, 14],
  ['ground', .72, 610, 0, 42],
  ['path', 1, 720, 0, 0],
] as const;

const groves = [
  ['oak', -.36, 72, 33], ['cedar', .57, 67, 24], ['oak', 1.41, 74, 28],
  ['cedar', 2.62, 67, 25], ['oak', 3.25, 74, 33],
] as const;
const roadside = [
  ['shrub', -.42, 77, 11], ['rocks', -.16, 78, 5], ['shrub', .62, 75, 9],
  ['shrub', 1.34, 75, 10], ['rocks', 1.7, 80, 5], ['shrub', 2.53, 75, 12],
  ['flowers', 2.85, 80, 8], ['rocks', 3.1, 75, 7],
] as const;

export function Landscape() {
  return <div className={styles.landscape} aria-hidden="true">
    {bands.map(([name, depth, delay, x, y]) =>
      <div className={styles.band} data-land-depth={depth} data-band={name} key={name}>
        <div className={styles.bandReveal} style={{'--delay': `${delay}ms`, '--reveal-x': `${x}px`, '--reveal-y': `${y}px`} as CSSProperties}>
          {Array.from({length: name === 'sky' || name === 'clouds' ? 1 : 3}, (_, i) =>
            <span className={styles.bandTile} key={i}><Artwork source={environment[name]} eager fit={name === 'clouds' ? 'contain' : 'cover'}/></span>)}
        </div>
      </div>)}
    {[{name:'groves', depth:.66, plants:groves}, {name:'roadside', depth:1, plants:roadside}].map(({name, depth, plants}) =>
      <div className={styles.scenery} key={name} data-land-depth={depth} data-props={name}>
        {plants.map(([asset, x, ground, size]) =>
          <div className={styles.plant} key={x} style={{'--place':x, '--ground':`${ground}%`, '--plant-size':`${size}svh`} as CSSProperties}>
            <Artwork source={environment[asset]} eager/>
          </div>)}
      </div>)}
    <div className={styles.birds} data-land-depth=".23"><span><Artwork source={environment.birds} eager/></span></div>
    <div className={styles.nearFoliage} data-land-depth="1.48"><span><Artwork source={environment['wildflower-border']} eager fit="cover"/></span><span><Artwork source={environment['wildflower-border']} eager fit="cover"/></span><span><Artwork source={environment['wildflower-border']} eager fit="cover"/></span></div>
    <div className={styles.canopy} data-land-depth="1.35"><span><Artwork source={environment.canopy} eager fit="cover"/></span><span><Artwork source={environment.canopy} eager fit="cover"/></span><span><Artwork source={environment.canopy} eager fit="cover"/></span></div>
  </div>;
}
export function MemoryTreeArt(){return <Artwork source={environment['memory-tree']} eager alt="Memory tree"><svg viewBox="0 0 700 700" className={styles.treeArt} aria-hidden="true"><path d="M293 650Q340 520 308 382L260 246 303 234 357 350 424 224 454 251 377 404Q364 520 426 650Z" fill="#6d5942"/><path d="M320 405 152 250M367 361 555 230M333 330 325 100" fill="none" stroke="#6d5942" strokeWidth="26" strokeLinecap="round"/><g fill="#729457"><ellipse cx="180" cy="190" rx="147" ry="115"/><ellipse cx="340" cy="125" rx="166" ry="118"/><ellipse cx="519" cy="178" rx="150" ry="111"/><ellipse cx="355" cy="243" rx="200" ry="110"/></g><g fill="#a1b878" opacity=".9"><ellipse cx="122" cy="144" rx="76" ry="50"/><ellipse cx="320" cy="88" rx="102" ry="56"/><ellipse cx="501" cy="119" rx="85" ry="54"/></g></svg></Artwork>}
