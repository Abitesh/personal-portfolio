'use client';
import {useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react';
import type {CSSProperties,PointerEvent} from 'react';
import Link from 'next/link';
import {profile,worlds} from '@/content/portfolio';
import {aboutCopy,btech,environment,identityPosters,intermediate,schoolPortraits,secondary,treeCollections,type MemoryPhoto} from '@/content/about';
import { branchStem, mobileStem, desktopEnds, mobileEnds, depthStep } from './about-motion';
import { useAboutCinematic, anchors, timeline as g } from './about-cinematic';
import {Artwork,Landscape,Mascot,MemoryTreeArt,Photo} from './about-art';
import {Book} from './about-book';
import {useSource} from './about-media';
import {AboutAudio} from './about-audio';
import {Viewer,type ViewerRequest} from './about-viewer';
import styles from './about.module.css';
import { BrandMark } from '@/components/branding/brand';
const media='(min-height: 461px) and (prefers-reduced-motion: no-preference)';
function subscribe(callback:()=>void){const m=matchMedia(media);m.addEventListener('change',callback);return()=>m.removeEventListener('change',callback);}
const snap=()=>matchMedia(media).matches;
function SceneTitle({number,title,children}:{number:string;title:string;children?:React.ReactNode}){return <div className={styles.sceneTitle}><p className={styles.kicker}>{number} / {children}</p><h2>{title}</h2></div>}
function tilt(e:PointerEvent<HTMLElement>){if(e.pointerType!=='mouse')return;const el=e.currentTarget,r=el.getBoundingClientRect();el.style.setProperty('--tilt-x',`${(e.clientY-r.top-r.height/2)/Math.max(1,r.height)*-8}deg`);el.style.setProperty('--tilt-y',`${(e.clientX-r.left-r.width/2)/Math.max(1,r.width)*8}deg`);}
function untilt(e:PointerEvent<HTMLElement>){e.currentTarget.style.setProperty('--tilt-x','0deg');e.currentTarget.style.setProperty('--tilt-y','0deg');}
export function AboutExperience(){
 const paper=useSource(environment.paper);const enhanced=useSyncExternalStore(subscribe,snap,()=>false);const root=useRef<HTMLDivElement>(null),stage=useRef<HTMLDivElement>(null),frozen=useRef(false),requestJump=useRef<(n:number, animated?: boolean)=>void>(()=>{});
 const advanceBook=useRef<(direction:-1|1)=>void>(()=>{});
 const state = useAboutCinematic(enhanced, root, stage, frozen, advanceBook, requestJump);
 const [viewer,setViewer]=useState<ViewerRequest|null>(null);
 function open(entry:{title:string;cover:MemoryPhoto;photos:MemoryPhoto[]}, origin:HTMLElement, theme:ViewerRequest['theme']){
   if(!entry.photos.length)return;
   frozen.current=true;
   setViewer({title:entry.title,photos:entry.photos,cover:entry.cover,origin,theme});
 }
 function resumeCinematic(){stage.current?.dispatchEvent(new Event('about:resume'));}
 function close(){frozen.current=false;setViewer(null);resumeCinematic();}
 const anchor=(id:string)=>enhanced?undefined:id;
 return <div ref={root} className={styles.about} data-about-world data-about-enhanced={String(enhanced)} data-collection-open={viewer ? true : undefined} style={{'--about-travel':g.end+1,...(paper?{'--paper-art':`url("${paper}")`}:{})} as CSSProperties}>
  {enhanced&&anchors.map(ch=><div key={ch.id} id={ch.id} className={styles.anchor} style={{top:`calc(var(--about-height, 100svh) * ${ch.at})`}} aria-label={ch.label} tabIndex={-1}/>)}
  <div ref={stage} className={styles.stage} data-about-stage data-nav-tone="dark">
   <section className={styles.landScene} data-about-scene="landscape" aria-label="Countryside and early memories"><Landscape/><div className={styles.landDim} aria-hidden="true"/><div className={styles.landIntro} data-land-intro><p className={styles.kicker}><span lang="ja">{aboutCopy.japanese}</span> / MY STORY</p><h1>{aboutCopy.title}</h1><p>{aboutCopy.subtitle}</p><small>ABITESH PABBULATE · SCROLL TO EXPLORE<BrandMark mark="signature" variant="black" placement="about" /></small></div><div className={styles.landGuide} data-land-guide><span className={styles.roadShadow} aria-hidden="true"/><Mascot chapter="opening"/></div>
     {aboutCopy.floating.map((text,i)=><p key={text} className={styles.floatingPhrase} data-floating-phrase={i}>{text}</p>)}
     <div id={anchor('childhood')} className={styles.childhood}><h2 className={styles.staticHeading}>Childhood</h2><Book open={state.bookOpen} busy={state.bookBusy} spread={state.spread} turningFrom={state.turningFrom} enhanced={enhanced} advance={direction=>advanceBook.current(direction)}/></div>
     <div id={anchor('school')} className={styles.treeScene} data-memory-tree><SceneTitle number="02" title="The Memory Tree">CLASSES 1–3</SceneTitle><div className={styles.treeComposition}><MemoryTreeArt/>{treeCollections.map((entry,i)=><button key={entry.id} className={styles.hangingPhoto}
       style={{'--tree-x':[23,53,78][i]+'%','--tree-y':[40,29,43][i]+'%','--cord':[29,44,38][i]+'%','--photo-angle':[-9,5,-4][i]+'deg'} as CSSProperties}
       onPointerMove={tilt} onPointerLeave={untilt} onClick={e=>open(entry,e.currentTarget,'tree')}
       aria-label={`Open ${entry.title} collection`}><span className={styles.suspendedPrint} data-viewer-origin><Photo photo={entry.cover}/><span>{entry.title}</span></span></button>)}</div><Mascot chapter="tree"/></div>
   </section>
   <section id={anchor('classes-04-07')} className={styles.schoolScene} data-about-scene="school"><SceneTitle number="03" title="Growing years.">CLASSES 4–7</SceneTitle><div className={styles.portraitFrame}>{schoolPortraits.map((item,i)=><div key={item.photo.id} data-portrait-photo={i}><Photo photo={item.photo}/></div>)}</div><div className={styles.passages}>{schoolPortraits.map((item,i)=><article key={item.photo.id} data-portrait-text={i} data-side={i%2?'left':'right'}><small>0{i+1} / MEMORY</small><h3>{item.title}</h3><p>{item.text}</p><div className={styles.staticPortrait}><Photo photo={item.photo}/></div></article>)}</div><Mascot chapter="school"/></section>
   <section id={anchor('classes-08-10')} className={styles.secondaryScene} data-about-scene="secondary" aria-label="Classes 8–10"><div className={styles.secondaryTrack}>{secondary.map((item,i)=><article className={styles.secondaryPanel} data-secondary-panel={i} key={item.title}><SceneTitle number="04" title={item.title}>CLASSES 8–10</SceneTitle>{item.photos.map((photo,j)=><figure key={photo.id} data-secondary-photo={j}><Photo photo={photo}/></figure>)}<p>{item.text}</p></article>)}<article className={styles.archivePanel} data-secondary-panel={3}><SceneTitle number="04 / ARCHIVE" title="The years between.">CLASSES 8–10</SceneTitle>{secondary.map((item,i)=><figure key={item.title} data-archive-photo={i}><Photo photo={item.photos[0]}/></figure>)}</article></div><Mascot chapter="secondary"/></section>
   <section id={anchor('intermediate')} className={styles.interScene} data-about-scene="intermediate" aria-label="Classes 11–12"><div data-inter-content className={styles.interContent}><p className={styles.kicker}>05 / INTERMEDIATE · CLASSES 11–12</p><div className={styles.interPhotos}>{intermediate.map((photo,i)=><figure key={photo.id} data-inter-photo={i} style={{'--inter-left':[6,73,18,80,2,70,12,76,4,69][i]+'%','--inter-width':[23,19,25,16,21,25,16,18,25,21][i]+'%'} as CSSProperties}><Photo photo={photo}/></figure>)}</div></div><div className={styles.interType}>{aboutCopy.intermediate.map((text,i)=><h2 data-inter-tag={i} key={text} aria-label={text}>{i===1&&enhanced?<Lettered text={text}/>:text}</h2>)}</div><Mascot chapter="intermediate"/></section>
   <section id={anchor('btech')} className={styles.depthScene} data-about-scene="btech"
     aria-label="BTech memories" tabIndex={enhanced ? 0 : undefined} onKeyDown={event => {
       if (!enhanced || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
       event.preventDefault();
       const next = Math.max(0, Math.min(btech.length - 1, state.depth + (event.key === 'ArrowRight' ? 1 : -1)));
       requestJump.current(g.first + next * depthStep, true);
     }}>
     <div className={styles.depthMoods} aria-hidden="true">{btech.map((entry, i) =>
       <div key={entry.id} data-depth-mood={i} style={{'--mood':entry.cover.palette??'#d8d4ba'} as CSSProperties}>
         {Math.abs(i-state.depth)<=1 && <Artwork source={entry.cover.atmosphere} fit="cover" eager/>}
       </div>)}</div>
     <div className={styles.depthHeader} data-depth-header><p className={styles.kicker}>06 / BTECH · A CHRONOLOGY</p><span>{state.depth+1} / {btech.length}</span></div>
     {enhanced ? <>
       <div className={styles.depthCanvas} data-depth-canvas aria-hidden="true"/><div className={styles.depthSpace}>{btech.map((entry,i) => {
         const nearby = Math.abs(i - state.depth) <= 2 && ['intermediate','btech','finale'].includes(state.phase);
         const image = <span className={styles.depthInner} data-viewer-origin><Photo photo={nearby ? entry.cover : {...entry.cover, src:undefined}} eager={nearby}/></span>;
         return entry.photos.length > 0
           ? <button key={entry.id} data-depth-plane={i} className={styles.depthPlane}
               onClick={event=>open(entry,event.currentTarget,'btech')}
               aria-label={`Open ${entry.title} collection`}>{image}<span className={styles.depthOpen}>OPEN COLLECTION ↗</span></button>
           : <div key={entry.id} data-depth-plane={i} className={styles.depthPlane}>{image}</div>;
       })}</div>
       {btech.map((entry,i)=><div key={entry.id} className={styles.depthLabels} data-depth-label={i}>
         <div><small>{entry.year}</small><h2>{entry.title}</h2></div><p>{entry.description}</p>
       </div>)}
     </> : <div className={styles.staticDepth}>{btech.map(entry=><article key={entry.id}>
       <h3>{entry.title}</h3><p>{entry.description}</p>
       {entry.photos.length ? <button onClick={event=>open(entry,event.currentTarget,'btech')}>
         <Photo photo={entry.cover}/>Open collection
       </button> : <Photo photo={entry.cover}/>}
     </article>)}</div>}
     <Mascot chapter="btech"/>
   </section>
   <section id={anchor('four-worlds')} className={styles.finaleScene} data-about-scene="finale">
     <Mascot chapter="finale"/>
     <div data-finale-title><BrandMark mark="clover" variant="primary" placement="finale" /><SceneTitle number="07" title="One Mind. Four Worlds.">THE STORY CONTINUES</SceneTitle></div>
     <div className={styles.branching}>
       <Branching mobile={false}/><Branching mobile/>
       <div className={styles.posters}>{worlds.map((world,i)=><div key={world.slug} className={styles.posterSlot} data-poster-slot={i}>
         <Link href={`/${world.slug}`} prefetch={false} data-identity-poster={i} className={`${styles.identityPoster} theme-${world.slug}`}
         onPointerMove={tilt} onPointerLeave={untilt} aria-label={`Explore the ${world.name} world`}>
         <Photo photo={identityPosters[world.slug]}/><strong>{world.name}</strong><small>ENTER WORLD ↗</small>
       </Link></div>)}</div>
     </div>
     <p className={styles.finaleFooter} data-finale-footer>{profile.name} · {profile.education}</p>
   </section>
  </div>
  <AboutAudio track={state.track}/>{viewer&&<Viewer request={viewer} onClose={close}/>}
  <div className={styles.readingFooter}><Link href="/resume">Recruiter mode ↗</Link><Link href="/contact">Get in touch ↗</Link><a href="#top">Back to top ↑</a></div>
 </div>;
}

function Lettered({text}: {text: string}) {
  let index = 0;
  return <span aria-hidden="true">{text.split(' ').map((word, at) => <span className={styles.exitWord} key={at}>
    {Array.from(word, (letter, i) => <span key={i} data-inter-exit-letter={index++}>{letter}</span>)}
    {'\u00a0'}
  </span>)}</span>;
}

function Branching({mobile}: {mobile: boolean}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const junction = mobile ? 112 : 126;
  const ends = mobile ? mobileEnds : desktopEnds;
  useLayoutEffect(() => {
    const svg = svgRef.current;
    const frame = svg?.parentElement;
    if (!svg || !frame) return;
    const slots = Array.from(frame.querySelectorAll<HTMLElement>('[data-poster-slot]'));
    const paths = Array.from(svg.querySelectorAll<SVGPathElement>('path'));
    function align() {
      const matrix = svg!.getScreenCTM();
      if (!matrix || !svg!.clientWidth) return;
      const view = matrix.inverse();
      // The untransformed slot stays registered to the top centre while the
      // poster itself tilts and grows around that same anchor.
      slots.forEach((slot, index) => {
        const bounds = slot.getBoundingClientRect();
        const end = new DOMPoint(bounds.left + bounds.width / 2, bounds.top).matrixTransform(view);
        const lower = mobile && index > 1;
        const side = Math.sign(end.x - 500);
        const path = paths[index + 1];
        path.setAttribute('d', lower
          ? `M500 ${junction} C490 ${junction+22} ${500+side*25} ${junction+42} ${500+side*25} ${junction+103}
             C${500+side*25} ${end.y-114} ${500+side*25} ${end.y-75} ${500+side*25} ${end.y-59}
             C${500+side*25} ${end.y-37} ${end.x} ${end.y-34} ${end.x} ${end.y}`
          : `M500 ${junction} C${500+side*49} ${junction+49} ${end.x} ${end.y-69} ${end.x} ${end.y}`);
      });
      paths.forEach(path => { path.dataset.curveLength = String(path.getTotalLength()); });
    }
    const observer = new ResizeObserver(align);
    observer.observe(frame);
    slots.forEach(slot => observer.observe(slot));
    align();
    return () => observer.disconnect();
  }, [junction, mobile]);
  return <svg ref={svgRef} className={mobile ? styles.mobileBranches : styles.desktopBranches}
    data-branch-mobile={mobile || undefined} data-branch-desktop={!mobile || undefined}
    viewBox={mobile ? '0 0 1000 700' : '0 0 1000 500'} preserveAspectRatio="none" aria-hidden="true">
    <circle cx="500" cy="24" r={mobile ? 5 : 3.5} data-finale-dot/>
    <path data-branch-line="stem" d={mobile ? mobileStem : branchStem}/>
    {ends.map(([x, y], i) => <path data-branch-line={i} key={i} className={`theme-${worlds[i].slug}`}
      d={`M500 ${junction} C488 ${junction+22} ${x} ${y-44} ${x} ${y}`}/>)}
  </svg>;
}
