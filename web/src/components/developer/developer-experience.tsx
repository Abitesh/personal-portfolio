'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { WorldReturn } from '@/components/world-return';
import { exhibitions, interests } from './developer-content';
import { loadDeveloperAssets, type Assets } from './developer-assets';
import { DeveloperScene } from './developer-scene';
import { InterestGallery } from './interest-gallery';
import { ProjectDetail, ProjectText } from './project-detail';
import { timeline } from './developer-motion';
import styles from './developer.module.css';

function Fallback({notice,staticGallery}:{notice:string;staticGallery:boolean}){
  return <div className={styles.fallback} data-developer-fallback data-nav-tone="dark"><section id="projects" className={styles.fallbackSection}>
    <span id="workbench"/><WorldReturn world="developer"/><p className={styles.eyebrow}>開発 / PROJECTS</p><h1 tabIndex={-1}>The Builder’s Lab</h1><p>{notice}</p><p>Explore the documented projects and reserved exhibition positions.</p>
    {exhibitions.map((item,i)=><details key={item.id} id={item.id} open={i===0||undefined}><summary>{item.name}</summary><ProjectText index={i}/></details>)}
  </section><section id="technical-interests" className={styles.fallbackSection}>{staticGallery
    ? <InterestGallery staticMode/>
    : <><h2>Technical Interests</h2><dl>{interests.map(i=><div key={i.title}><dt>{i.title}</dt><dd>{i.description} · {i.tools}</dd></div>)}</dl><a href="https://github.com/Abitesh">GitHub profile ↗</a></>}
  </section></div>;
}
export function DeveloperExperience(){
  const root=useRef<HTMLDivElement>(null),selection=useRef<number|null>(null),trigger=useRef<HTMLButtonElement|null>(null),release=useRef<(restore?:boolean)=>void>(()=>{}),timer=useRef<number|undefined>(undefined);
  const bypass=useRef(false);
  // Server-render the complete project index. The private loader can replace
  // it after hydration, including on direct links, but never claims the no-JS page.
  const [loading,setLoading]=useState(false);
  const [staticGallery,setStaticGallery]=useState(false);
  const [assets,setAssets]=useState<Assets|null>(null),[notice,setNotice]=useState('The illustrated cinematic is available in the private review. Project content remains accessible here.'),[active,setActive]=useState<number|null>(null),[closing,setClosing]=useState(false);
  const rejectScene=useCallback(()=>{
    bypass.current=true;setAssets(null);
    setNotice('3D rendering is unavailable. Projects and technical interests remain accessible.');
  },[]);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    let controller:AbortController|undefined, owned:Assets|undefined;
    function configure(){
      controller?.abort();owned?.release();owned=undefined;setAssets(null);
      setStaticGallery(media.matches);
      if(media.matches){setLoading(false);setNotice('Reduced motion · direct project and technical-interest access.');return;}
      if(process.env.NEXT_PUBLIC_DAY3_REVIEW!=='1'||location.hostname!=='127.0.0.1'||bypass.current){setLoading(false);return;}
      controller=new AbortController();const signal=controller.signal;setLoading(true);
      loadDeveloperAssets(signal).then(pack=>{
        if(signal.aborted||bypass.current){pack.release();return;}
        owned=pack;setAssets(pack);setLoading(false);
      },()=>{if(!signal.aborted){setLoading(false);setNotice('Private environment unavailable. Projects and technical interests remain accessible.');}});
    }
    configure();media.addEventListener('change',configure);
    return()=>{controller?.abort();owned?.release();media.removeEventListener('change',configure);};
  },[]);
  const finish=useCallback((restore=true)=>{window.clearTimeout(timer.current);selection.current=null;release.current(restore);release.current=()=>{};setActive(null);setClosing(false);root.current?.dispatchEvent(new Event('developer:selection'));if(restore)requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));},[]);
  const close=useCallback(()=>{if(selection.current===null)return;setClosing(true);window.clearTimeout(timer.current);timer.current=window.setTimeout(()=>finish(),320);},[finish]);
  const choose=useCallback((index:number,button:HTMLButtonElement)=>{
    if(selection.current!==null)return;
    const html=document.documentElement;
    const before=[html.style.overflow,html.style.overscrollBehavior];
    const x=scrollX,y=scrollY;
    // Body overflow would become the sticky stage's scroll container and pull
    // the visible garden out of the viewport as soon as the dialog opens.
    html.style.overflow='hidden';
    html.style.overscrollBehavior='none';
    release.current=(restore=true)=>{
      [html.style.overflow,html.style.overscrollBehavior]=before;
      if(restore)window.scrollTo({left:x,top:y,behavior:'instant'});
    };
    trigger.current=button;selection.current=index;setActive(index);setClosing(false);
    root.current?.dispatchEvent(new Event('developer:selection'));
  },[]);
  useEffect(()=>{const cancel=()=>{if(selection.current!==null)finish(false);};window.addEventListener('portfolio:chapter',cancel);window.addEventListener('hashchange',cancel);window.addEventListener('popstate',cancel);return()=>{window.clearTimeout(timer.current);release.current(false);window.removeEventListener('portfolio:chapter',cancel);window.removeEventListener('hashchange',cancel);window.removeEventListener('popstate',cancel);};},[finish]);
  useLayoutEffect(()=>{if(!assets&&selection.current!==null)finish(false);},[assets,finish]);
  useEffect(()=>{if(assets||loading)return;const land=()=>{const id=location.hash.slice(1);const el=id&&document.getElementById(id);if(el instanceof HTMLDetailsElement)el.open=true;};land();if(bypass.current&&location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();window.addEventListener('hashchange',land);return()=>window.removeEventListener('hashchange',land);},[assets,loading]);
  if(!assets&&loading)return <div className={styles.loadingScene} data-nav-tone="light"><p role="status">Preparing the private illustrated environment…</p><button onClick={()=>{bypass.current=true;setLoading(false);}}>View accessible project index</button></div>;
  if(!assets)return <Fallback notice={notice} staticGallery={staticGallery}/>;
  return <div ref={root} className={styles.track} style={{height:`${timeline.end+100}svh`}} data-developer-world data-project-open={String(active!==null)} data-project-closing={String(closing)}>
    <div id="projects" className={styles.anchor} style={{top:0}}/><div id="workbench" className={styles.anchor} style={{top:0}}/>
    {exhibitions.map(item=><div key={item.id} id={item.id} className={styles.anchor} style={{top:`${timeline.projects+25}svh`}}/>)}
    <div id="technical-interests" className={styles.anchor} style={{top:`${timeline.galleryReady}svh`}}/>
    <DeveloperScene assets={assets} selected={selection} choose={choose} reject={rejectScene} technical={<InterestGallery/>}/>
    {active!==null&&<ProjectDetail index={active} paper={assets.urls.washi} close={close} closing={closing}/>}
  </div>;
}
