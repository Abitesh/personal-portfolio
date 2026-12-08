'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {CSSProperties,PointerEvent} from 'react';
import type {MemoryPhoto} from '@/content/about';
import {Photo} from './about-art';
import {carouselOffset,carouselScale,wrap} from './about-motion';
import styles from './about.module.css';
export type ViewerRequest = {
  title: string;
  cover: MemoryPhoto;
  photos: MemoryPhoto[];
  origin: HTMLElement;
  theme: 'tree' | 'btech';
};
const position = ({x, y, width, height}: DOMRect) => ({
  left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px`,
});
const eases = 'cubic-bezier(.22,.8,.2,1)';
export function Viewer({request,onClose}:{request:ViewerRequest;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),panel=useRef<HTMLDivElement>(null),rail=useRef<HTMLDivElement>(null),close=useRef<HTMLButtonElement>(null);
 const flight=useRef<HTMLDivElement>(null),flightMotion=useRef<Animation[]>([]);
 const current=useRef(0),target=useRef(0),raf=useRef(0),last=useRef(0),closing=useRef(false),drag=useRef<{id:number;x:number;position:number;time:number;lastX:number;velocity:number;moved:boolean}|null>(null),skipClick=useRef(false);
 const [index,setIndex]=useState(0);const count=request.photos.length;
 function draw(){const el=rail.current;if(!el)return;const nearest=wrap(Math.round(current.current),count);setIndex(nearest);for(const child of Array.from(el.children)){const item=child as HTMLElement, i=Number(item.dataset.index);const offset=carouselOffset(i,current.current,count),scale=carouselScale(offset);item.style.transform=`translate3d(${offset*55}%,0,0) scale(${scale})`;item.style.opacity=Math.abs(offset)>1.7?'0':'1';item.style.zIndex=String(20-Math.round(Math.abs(offset)*5));item.style.visibility=Math.abs(offset)>1.7?'hidden':'visible';item.tabIndex=Math.abs(offset)<1.4?0:-1;item.inert=Math.abs(offset)>1.7;item.dataset.scale=scale.toFixed(3);item.setAttribute('aria-current',String(i===nearest));}}
 function tick(now:number){raf.current=0;const dt=last.current?Math.min(64,now-last.current):16;last.current=now;const difference=target.current-current.current;current.current=Math.abs(difference)<.001?target.current:current.current+difference*(1-Math.exp(-dt/95));draw();if(current.current!==target.current)raf.current=requestAnimationFrame(tick);}
 function go(n:number){if(count<2)return;target.current=count===2?wrap(Math.round(n),count):n;if(matchMedia('(prefers-reduced-motion: reduce)').matches){current.current=target.current;draw();return;}if(!raf.current){last.current=0;raf.current=requestAnimationFrame(tick);}}
 function choose(i:number){go(target.current+carouselOffset(i,target.current,count));}
 useLayoutEffect(() => {
   const el = dialog.current, box = panel.current, print = flight.current;
   if (!el || !box || !print) return;
   const source = request.origin.querySelector<HTMLElement>('[data-viewer-origin]') ?? request.origin;
   const before = source.getBoundingClientRect();
   el.showModal();
   const after = rail.current?.querySelector('[data-index="0"]')?.getBoundingClientRect();
   if (after?.width && before.width && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
     flightMotion.current = [
       box.animate([{opacity:0}, {opacity:0, offset:.40}, {opacity:1}], {duration:520, easing:eases}),
       print.animate([{...position(before), opacity:1}, {...position(after), opacity:1, offset:.76},
         {...position(after), opacity:0}], {duration:520, easing:eases}),
     ];
   }
   close.current?.focus({preventScroll:true});
   return () => {
     cancelAnimationFrame(raf.current);
     flightMotion.current.forEach(animation => animation.cancel());
     el.close();
     request.origin.focus({preventScroll:true});
   };
 }, [request]);
 useEffect(() => {
   const x = scrollX, y = scrollY, el = dialog.current;
   const hold = (event: Event) => event.preventDefault();
   const restore = () => {
     if (Math.abs(scrollY - y) > 1 || Math.abs(scrollX - x) > 1) {
       window.scrollTo({left:x, top:y, behavior:'instant'});
     }
   };
   window.addEventListener('scroll', restore, {passive:true});
   el?.addEventListener('wheel', hold, {passive:false});
   return () => {
     window.removeEventListener('scroll', restore);
     el?.removeEventListener('wheel', hold);
   };
 }, []);
 function finish() {
   if (closing.current) return;
   closing.current = true;
   const box = panel.current, print = flight.current, first = rail.current?.querySelector<HTMLElement>('[aria-current="true"]');
   if (!box || !print || !first || matchMedia('(prefers-reduced-motion: reduce)').matches) {
     onClose();
     return;
   }
   const source = request.origin.querySelector<HTMLElement>('[data-viewer-origin]') ?? request.origin;
   const from = position(first.getBoundingClientRect()), to = position(source.getBoundingClientRect());
   flightMotion.current.forEach(animation => animation.cancel());
   const settings = {duration:380, easing:'cubic-bezier(.46,0,.4,1)', fill:'forwards'} as const;
   const returning = print.animate([{...from, opacity:0}, {...from, opacity:1, offset:.15}, {...to, opacity:1}], settings);
   flightMotion.current = [returning, box.animate([{opacity:1},{opacity:0, offset:.76},{opacity:0}], settings)];
   void returning.finished.then(onClose, () => {});
 }
 function down(e:PointerEvent<HTMLDivElement>){if(count<2||e.button!==0)return;cancelAnimationFrame(raf.current);raf.current=0;target.current=current.current;drag.current={id:e.pointerId,x:e.clientX,position:current.current,time:e.timeStamp,lastX:e.clientX,velocity:0,moved:false};skipClick.current=false;}
 function move(e:PointerEvent<HTMLDivElement>){const d=drag.current;if(!d||d.id!==e.pointerId)return;const diff=e.clientX-d.x;if(!d.moved&&Math.abs(diff)>6){d.moved=true;e.currentTarget.setPointerCapture(e.pointerId);}if(!d.moved)return;const now=e.timeStamp;d.velocity=(e.clientX-d.lastX)/Math.max(1,now-d.time);d.time=now;d.lastX=e.clientX;const proposed=d.position-diff/Math.max(120,e.currentTarget.clientWidth*.4);current.current=count===2?Math.max(0,Math.min(1,proposed)):proposed;target.current=current.current;draw();}
 function up(e:PointerEvent<HTMLDivElement>){const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;if(d.moved){skipClick.current=true;go(Math.round(current.current-Math.max(-.5,Math.min(.5,d.velocity*.15))));}else go(Math.round(current.current));}
 const active=request.photos[index];
 return <dialog ref={dialog} className={styles.viewer} data-about-viewer data-theme={request.theme} aria-label={request.title+" photograph collection"} onCancel={e=>{e.preventDefault();finish();}} onKeyDown={e=>{if(count>1&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();go(Math.round(target.current)+(e.key==='ArrowRight'?1:-1));}}}><div ref={panel} className={styles.viewerPanel} style={{'--viewer-mood':active?.palette??'#d6c7ae'} as CSSProperties}><div className={styles.viewerAtmosphere} key={active?.id}>{active?.src&&<Photo photo={active}/>}</div><header><span>{request.title}</span><button ref={close} onClick={finish} aria-label="Close photograph viewer">×</button></header><div ref={rail} className={styles.viewerRail} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={e=>{if(e.target===e.currentTarget)up(e);}}>
 {request.photos.map((photo,i)=>{const offset=carouselOffset(i,0,count);return <button key={photo.id} data-index={i} data-scale={carouselScale(offset).toFixed(3)} aria-current={i===0} tabIndex={Math.abs(offset)<1.4?0:-1} className={styles.viewerPhoto} style={{transform:`translate3d(${offset*55}%,0,0) scale(${carouselScale(offset)})`,visibility:Math.abs(offset)>1.7?'hidden':'visible',zIndex:20-Math.round(Math.abs(offset)*5)}} onClick={()=>{if(skipClick.current){skipClick.current=false;return;}choose(i);}} aria-label={`Select photograph ${i+1}`}>{Math.abs(carouselOffset(i,index,count))<=2?<Photo photo={photo} eager={Math.abs(carouselOffset(i,index,count))<=1}/>:<span className={styles.photo} aria-hidden="true"/>}<span>{photo.caption??photo.alt}</span></button>})}</div>{count>1&&<div className={styles.viewerControls}><button aria-label="Previous photograph" onClick={()=>go(Math.round(target.current)-1)}>←</button><span aria-live="polite">{index+1} / {count}</span><button aria-label="Next photograph" onClick={()=>go(Math.round(target.current)+1)}>→</button></div>}</div><div ref={flight} className={styles.viewerFlight} aria-hidden="true"><Photo photo={request.cover} eager/></div></dialog>;
}
