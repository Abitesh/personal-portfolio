'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CourtFilm, VisualAsset } from '@/content/volleyball-world';
import { CourtDrawing, SportsImage } from './volleyball-visuals';
import styles from './volleyball-experience.module.css';

// Cinematics must not steal focus from the independently usable hamburger.
// A portal may mount or advance while a visitor is already choosing a chapter.
export function focusCinematicControl(control: HTMLElement | null | undefined) {
  const navigation=document.querySelector('nav[aria-label="Main navigation"]');
  if (!control || navigation?.contains(document.activeElement) || navigation?.querySelector('[aria-expanded="true"]')) return;
  control.focus({preventScroll:true});
}

// The active film owns exactly one video. A bounded readiness deadline and
// skip/error paths keep missing sources and refused autoplay recoverable.
export function VolleyballFilm({ film, still, label, onFinish, onBeginFinish, fadeOutMs=0, fallbackMs=700 }: {
  film?: CourtFilm; still?: VisualAsset; label:string; onFinish:()=>void; onBeginFinish?:()=>void; fadeOutMs?:number; fallbackMs?:number;
}) {
  const video=useRef<HTMLVideoElement>(null);
  const finished=useRef(false);
  const finishTimer=useRef<number|undefined>(undefined);
  const [ending,setEnding]=useState(false);
  const [status,setStatus]=useState<'loading'|'playing'|'paused'>('loading');
  const [muted,setMuted]=useState(true);
  const finish=useCallback(()=>{
    if(finished.current)return;finished.current=true;video.current?.pause();onBeginFinish?.();
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:fadeOutMs;
    if(duration){setEnding(true);finishTimer.current=window.setTimeout(onFinish,duration);}else onFinish();
  },[onFinish,onBeginFinish,fadeOutMs]);
  useEffect(()=>()=>{if(finishTimer.current!==undefined)clearTimeout(finishTimer.current);},[]);
  useEffect(()=>{
    const node=video.current;
    if (!film?.sources.length) { const timer=window.setTimeout(finish,matchMedia('(prefers-reduced-motion: reduce)').matches?0:fallbackMs);return ()=>clearTimeout(timer); }
    if(!node)return;
    node.volume=Math.max(0,Math.min(1,film.volume??.55));
    const ready=()=>{ if(!document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) void node.play().catch(()=>setStatus('paused')); else setStatus('paused'); };
    const visibility=()=>{if(document.hidden)node.pause();};
    node.addEventListener('canplay',ready,{once:true});document.addEventListener('visibilitychange',visibility);
    if(node.readyState>=HTMLMediaElement.HAVE_FUTURE_DATA)ready();
    return()=>{node.removeEventListener('canplay',ready);document.removeEventListener('visibilitychange',visibility);node.pause();};
  },[film,finish,fallbackMs]);
  useEffect(()=>{if(status!=='loading'||!film?.sources.length)return;const timer=window.setTimeout(finish,8000);return()=>clearTimeout(timer);},[status,film,finish]);
  useEffect(()=>{const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();finish();}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[finish]);
  const play=()=>{const node=video.current;if(!node)return;if(node.paused)void node.play().catch(()=>setStatus('paused'));else node.pause();};
  const sound=()=>{const node=video.current;if(!node)return;node.muted=!node.muted;setMuted(node.muted);};
  const image=film?.poster??still;
  return <div className={styles.filmFrame} data-volleyball-film={label} data-film-ending={String(ending)} data-film-status={film?.sources.length?status:'fallback'} data-nav-tone="light" role="group" aria-label={label}>
    <div className={styles.filmImage}>{image?<SportsImage asset={{...image,fit:'cover'}}/>:<CourtDrawing perspective/>}</div>
    {film?.sources.length ? <video ref={video} playsInline muted={muted} preload="auto" poster={image?.src} style={{objectFit:film.fit??'contain'}} aria-label={film.label??label} onPlay={()=>setStatus('playing')} onPause={()=>{if(!finished.current)setStatus('paused');}} onWaiting={()=>setStatus('loading')} onEnded={finish} onError={finish}>
      {film.sources.map(source=><source key={source.src} {...source} onError={()=>{if(source===film.sources.at(-1))finish();}}/>)}
      {film.captions&&<track kind="captions" src={film.captions.src} srcLang={film.captions.language} label={film.captions.label}/>}
    </video>:<div className={styles.filmNotice}><p>{label}</p><small>Film pending · configured still / original illustration</small></div>}
    <div className={styles.filmControls}>{film?.sources.length? <><button type="button" onClick={play}>{status==='playing'?'Pause film':'Play film'}</button><button type="button" aria-pressed={!muted} onClick={sound}>{muted?'Enable sound':'Mute sound'}</button>{status==='loading'&&<span role="status">Preparing film…</span>}</>:null}<button type="button" onClick={finish}>Skip film</button></div>
  </div>;
}
