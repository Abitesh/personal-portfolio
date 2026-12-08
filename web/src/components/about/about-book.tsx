'use client';
import {useLayoutEffect,useRef} from 'react';
import {environment,pages} from '@/content/about';
import {Artwork,Photo,Mascot} from './about-art';
import styles from './about.module.css';
function Page({index}: {index:number}){const page=pages[index];return <div className={styles.albumPage}><small>CHILDHOOD / {page.title}</small><div className={styles.pagePhotos}>{page.photos.map(photo=><Photo key={photo.id} photo={photo}/>)}</div><p>{page.caption}</p></div>}
export function Book({open,spread,previousSpread,enhanced,jump}:{open:boolean;spread:number;previousSpread:number;enhanced:boolean;jump:(n:number)=>void}){
 const leaf=useRef<HTMLDivElement>(null),previous=useRef(spread);
 useLayoutEffect(()=>{const before=previous.current;previous.current=spread;const node=leaf.current;if(!open||before===spread||!node||!enhanced)return;const direction=spread>before?1:-1;const animation=node.animate([{visibility:'visible',transform:`rotateY(${direction===1?0:-180}deg)`},{visibility:'visible',transform:`rotateY(${direction===1?-180:0}deg)`}],{duration:680,easing:'cubic-bezier(.4,.1,.2,1)'});return()=>animation.cancel();},[spread,open,enhanced]);
 if(!enhanced)return <div className={styles.staticAlbum}>{[0,1,2].map(i=><div className={styles.spread} key={i}><Page index={i*2}/><Page index={i*2+1}/></div>)}</div>;
 return <div className={styles.bookScene} data-book-open={open} data-spread={spread+1}>
   <button type="button" className={styles.bookCover} onClick={()=>jump(2.5)} aria-label="Open childhood memory book" tabIndex={open?-1:0} inert={open}><Artwork source={environment.book} alt="Childhood memory album"><span>私の物語</span><strong>Childhood</strong><small>THE MEMORY ALBUM</small><span>01 — 06</span></Artwork></button>
   <div className={styles.album} inert={!open} aria-label="Childhood album" onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(2.5+Math.max(0,Math.min(2,spread+(e.key==='ArrowRight'?1:-1)))*1.2);}}}>
     <div key={`${open}-${spread}`} className={styles.spread} data-book-spread={spread+1}><Page index={spread*2}/><Page index={spread*2+1}/></div>
     <div ref={leaf} className={styles.turnLeaf} aria-hidden="true" inert><div><Page index={(spread>=previousSpread?previousSpread:spread)*2+1}/></div><div><Page index={(spread>=previousSpread?spread:previousSpread)*2}/></div></div><div className={styles.binding}/>
     <div className={styles.bookControls}><button disabled={!spread} onClick={()=>jump(2.5+(spread-1)*1.2)}>← Previous</button><span aria-live="polite">{spread+1} / 3</span><button onClick={()=>jump(spread===2?6.15:2.5+(spread+1)*1.2)}>{spread===2?'Close book':'Next →'}</button></div>
   </div><Mascot chapter="childhood"/>
 </div>;
}
