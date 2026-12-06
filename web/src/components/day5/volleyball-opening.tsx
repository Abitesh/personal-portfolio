'use client';

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { courtAssets, openingCourtFilm } from '@/content/volleyball-world';
import { clamp, damp } from './volleyball-motion';
import { VolleyballFilm, focusCinematicControl } from './volleyball-film';
import { VolleyballPositions } from './volleyball-positions';
import styles from './volleyball-experience.module.css';

export function VolleyballOpening({children}:{children:ReactNode}) {
  const root=useRef<HTMLDivElement>(null);
  const [opening,setOpening]=useState<boolean|null>(null);
  const [revealing,setRevealing]=useState(false);
  const reveal=useCallback(()=>setRevealing(true),[]);
  const releaseFocus=useRef<()=>void>(()=>{});
  const pending=useRef(true);
  const finish=useCallback(()=>{
    if(!pending.current)return;pending.current=false;
    document.querySelector<HTMLVideoElement>('[data-volleyball-film="Opening court film"] video')?.pause();
    releaseFocus.current();setOpening(false);
  },[]);
  useLayoutEffect(()=>{
    const node=root.current;if(!node)return;
    const nav=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
    const sameDocument=nav?new URL(nav.name).pathname===location.pathname:true;
    const fresh=!location.hash&&(!sameDocument||(nav?.type!=='back_forward'&&nav?.type!=='reload'));
    const id=requestAnimationFrame(()=>{
      if(!pending.current)return;
      if(fresh&&!location.hash&&(scrollY<2||!sameDocument))setOpening(true);else finish();
    });return()=>cancelAnimationFrame(id);
  },[finish]);
  useLayoutEffect(()=>{
    const node=root.current;if(!node)return;
    const poster=node.querySelector<HTMLElement>('#volleyball-intro')!;
    const region=node.querySelector<HTMLElement>('#positions')!;
    const surface=region.querySelector<HTMLElement>('[data-positions-surface]')!;
    const media=matchMedia('(min-width: 900px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)');
    let raf=0,last=0,value=0,snap=true;
    const schedule=()=>{if(!raf)raf=requestAnimationFrame(paint);};
    function paint(now:number){
      raf=0;
      const enhanced=media.matches;node!.dataset.openingPinned=String(enhanced);
      if(!enhanced){node!.style.removeProperty('--poster-exit');node!.style.removeProperty('--positions-cover');surface.style.removeProperty('transform');surface.style.removeProperty('border-radius');surface.inert=false;poster.inert=false;return;}
      const h=poster.getBoundingClientRect().height,top=region.getBoundingClientRect().top;
      const target=clamp(1-top/Math.max(1,h))*h;
      value=snap?target:damp(value,target,last?now-last:16);snap=false;last=now;
      const p=clamp(value/Math.max(1,h));node!.dataset.positionsCover=p.toFixed(5);node!.style.setProperty('--poster-exit',String(p));node!.style.setProperty('--positions-cover',String(p));
      // Native layout still owns the anchor. Only the inner surface is moved.
      surface.style.transform=p>=.999&&top<=0?'none':`translate3d(${(1-p)*100}%,${-Math.max(0,top)}px,0)`;
      surface.style.borderRadius=`${(1-p)*18}% 0 0 ${(1-p)*18}% / 50% 0 0 50%`;
      surface.inert=p<.98;poster.inert=p>=.98;
      if(Math.abs(value-target)>.08)schedule();
    }
    const chapter=(event:Event)=>{finish();snap=true;const id=event.type==='portfolio:chapter'?(event as CustomEvent<string>).detail:location.hash.slice(1);if(event.type!=='popstate'&&id==='volleyball-intro')node!.scrollIntoView({block:'start',behavior:'instant'});schedule();};
    const scroll=()=>{if(scrollY>poster.offsetHeight*.25)finish();schedule();};
    const resize=()=>{snap=true;schedule();};
    const observer=new ResizeObserver(resize);observer.observe(region);observer.observe(poster);
    window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',resize);window.addEventListener('portfolio:chapter',chapter);window.addEventListener('hashchange',chapter);window.addEventListener('popstate',chapter);media.addEventListener('change',resize);
    if(location.hash==='#positions'&&performance.getEntriesByType('navigation').some(entry=>(entry as PerformanceNavigationTiming).type==='navigate'))region.scrollIntoView({block:'start',behavior:'instant'});
    paint(performance.now());
    return()=>{cancelAnimationFrame(raf);observer.disconnect();window.removeEventListener('scroll',scroll);window.removeEventListener('resize',resize);window.removeEventListener('portfolio:chapter',chapter);window.removeEventListener('hashchange',chapter);window.removeEventListener('popstate',chapter);media.removeEventListener('change',resize);poster.inert=false;surface.inert=false;};
  },[finish]);
  useLayoutEffect(()=>{
    if(!opening)return;
    const world=root.current?.closest<HTMLElement>('[data-volleyball-world]');if(!world)return;
    const before=world.inert;world.inert=true;let active=true;
    const release=()=>{if(active){active=false;world.inert=before;}};releaseFocus.current=release;
    focusCinematicControl(document.querySelector<HTMLElement>('[data-volleyball-film="Opening court film"] button'));
    return()=>{release();releaseFocus.current=()=>{};};
  },[opening]);
  return <><div ref={root} className={styles.openingTrack} data-opening-track data-poster-ready={String(opening===false||revealing)}>{children}<VolleyballPositions/></div>
    {opening&&createPortal(<VolleyballFilm film={openingCourtFilm} still={courtAssets.still} label="Opening court film" onBeginFinish={reveal} fadeOutMs={240} onFinish={finish}/>,document.body)}</>;
}
