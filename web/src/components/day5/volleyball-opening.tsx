'use client';

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { courtAssets, openingCourtFilm } from '@/content/volleyball-world';
import { clamp, damp, positionsGeometry, positionsSample } from './volleyball-motion';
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
    const anchor=node.querySelector<HTMLElement>('#positions')!;
    const stage=node.querySelector<HTMLElement>('[data-opening-stage]')!;
    const region=node.querySelector<HTMLElement>('[data-positions-section]')!;
    const surface=region.querySelector<HTMLElement>('[data-positions-surface]')!;
    const media=matchMedia('(min-width: 900px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)');
    let raf=0,last=0,value=0,snap=true,pinned=false,historyPending=false;
    let geometry=positionsGeometry(1),lastDistance=0,measured=false;
    const schedule=()=>{if(!raf)raf=requestAnimationFrame(paint);};
    function measure(){
      const previous=geometry, wasPinned=pinned;
      const wasHolding=measured&&wasPinned&&lastDistance>=previous.entrance-1&&lastDistance<=previous.travel+1;
      // Measure a single sticky stage, not a moving/rounded transformed panel.
      pinned=media.matches;node!.dataset.openingPinned=String(pinned);
      geometry=positionsGeometry(pinned?stage.clientHeight:poster.offsetHeight);
      node!.style.setProperty('--positions-anchor-offset',`${pinned?geometry.entrance:poster.offsetHeight}px`);
      node!.style.setProperty('--positions-track-height',`${geometry.total}px`);
      node!.style.setProperty('--positions-hold-height',`${geometry.hold+geometry.h}px`);
      if(wasHolding&&(wasPinned!==pinned||previous.h!==geometry.h)){
        // One resize reconciliation preserves a visible court, without treating
        // resize as a user gesture or replaying the selected character.
        const fraction=clamp((lastDistance-previous.entrance)/previous.hold);
        const start=scrollY+node!.getBoundingClientRect().top;
        window.scrollTo({top:start+(pinned?geometry.entrance+fraction*geometry.hold:poster.offsetHeight),behavior:'instant'});
      }
      measured=true;snap=true;
    }
    function paint(now:number){
      raf=0;historyPending=false;
      if(!pinned){node!.style.removeProperty('--poster-exit');node!.style.removeProperty('--positions-cover');surface.style.removeProperty('transform');surface.style.removeProperty('border-radius');surface.inert=false;poster.inert=false;node!.dataset.positionsReady='true';node!.dataset.positionsCover='1.00000';delete node!.dataset.positionsNative;delete node!.dataset.positionsHold;return;}
      lastDistance=-node!.getBoundingClientRect().top;
      const sample=positionsSample(lastDistance,geometry),target=sample.cover*geometry.h;
      value=snap?target:damp(value,target,last?now-last:16);snap=false;last=now;
      const p=clamp(value/geometry.h),ready=p===1&&sample.cover===1;
      node!.dataset.positionsNative=sample.native.toFixed(5);node!.dataset.positionsHold=sample.hold.toFixed(5);
      node!.dataset.positionsCover=p.toFixed(5);node!.dataset.positionsReady=String(ready);
      node!.style.setProperty('--poster-exit',String(p));node!.style.setProperty('--positions-cover',String(p));
      // Both compositions share this stationary stage. There is no Y correction,
      // and the same bounded mapping is used for forward and reverse scrolling.
      surface.style.transform=p===1?'none':`translate3d(${(1-p)*100}%,0,0)`;
      surface.style.borderRadius=p===1?'0px':`${(1-p)*18}% 0 0 ${(1-p)*18}% / 50% 0 0 50%`;
      surface.inert=!ready;poster.inert=ready;
      if(value!==target)schedule();
    }
    const chapter=(event:Event)=>{
      finish();snap=true;
      const id=event.type==='portfolio:chapter'?(event as CustomEvent<string>).detail:location.hash.slice(1);
      if(event.type==='popstate')historyPending=true;
      else if(!historyPending&&id==='volleyball-intro')node!.scrollIntoView({block:'start',behavior:'instant'});
      schedule();
    };
    const scroll=()=>{if(scrollY>poster.offsetHeight*.25)finish();schedule();};
    const resize=()=>{measure();schedule();};
    const observer=new ResizeObserver(resize);observer.observe(stage);observer.observe(poster);
    window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',resize);window.addEventListener('portfolio:chapter',chapter);window.addEventListener('hashchange',chapter);window.addEventListener('popstate',chapter);media.addEventListener('change',resize);
    measure();
    if(location.hash==='#positions'&&performance.getEntriesByType('navigation').some(entry=>(entry as PerformanceNavigationTiming).type==='navigate'))anchor.scrollIntoView({block:'start',behavior:'instant'});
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
  return <><div ref={root} className={styles.openingTrack} data-opening-track data-poster-ready={String(opening===false||revealing)}>
    <div id="positions" className={styles.positionsAnchor} tabIndex={-1} aria-label="Positions chapter"/>
    <div data-opening-stage className={styles.openingStage}>{children}<VolleyballPositions/></div>
  </div>
    {opening&&createPortal(<VolleyballFilm film={openingCourtFilm} still={courtAssets.still} label="Opening court film" onBeginFinish={reveal} fadeOutMs={240} onFinish={finish}/>,document.body)}</>;
}
