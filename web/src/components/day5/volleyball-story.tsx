'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { archivePhotos, jerseyAssets, journeyContent, rally, type JourneyPhoto } from '@/content/volleyball-world';
import { clamp, damp, panelCover, jerseyEntrance, storyGeometry, storySample } from './volleyball-motion';
import { AthleteStandIn, CourtDrawing, SportsImage } from './volleyball-visuals';
import styles from './volleyball-experience.module.css';

function Photo({ photo }: { photo: JourneyPhoto }) {
  const kind = photo.id.split('-')[0];
  const pose = kind === 'serve' || kind === 'receive' || kind === 'set' || kind === 'block' || kind === 'dig' ? kind : photo.id.includes('detail') || photo.id === 'archive-03' ? 'standing' : 'spike';
  const style = { '--x': `${photo.x}%`, '--y': `${photo.y}%`, '--w': `${photo.w}%`, '--h': `${photo.h}%`, '--layer': photo.layer } as CSSProperties;
  return <figure className={styles.storyPhoto} style={style} data-story-photo={photo.id} data-speed={photo.speed} data-entry-x={photo.entryX} data-entry-y={photo.entryY} data-exit-x={photo.exitX} data-exit-y={photo.exitY} data-scale={photo.scale} data-start={photo.start ?? 0} data-end={photo.end ?? 1}>
    <div className={styles.photoImage}>{photo.image ? <SportsImage asset={{...photo.image, fit:photo.image.fit??'cover'}} /> : <><CourtDrawing perspective/><div className={styles.photoIllustration}><AthleteStandIn pose={pose}/></div><span className={styles.photoPending}>ORIGINAL STUDY / MEDIA PENDING</span></>}</div>
    <figcaption>{photo.label}</figcaption>
  </figure>;
}
function Finale() {
  const [inView,setInView] = useState(false);
  const [failed,setFailed] = useState(false);
  const [autoplay,setAutoplay] = useState(false);
  const node = useRef<HTMLElement>(null);
  const film = journeyContent.finalFilm;
  useEffect(() => {
    const element = node.current;
    if (!element || !film) return;
    const observer = new IntersectionObserver(entries => { setInView(entries.some(e => e.isIntersecting && e.intersectionRatio >= .5)); setAutoplay(!matchMedia('(prefers-reduced-motion: reduce)').matches); }, {threshold:.5});
    observer.observe(element); return () => observer.disconnect();
  }, [film]);
  return <article ref={node} className={styles.finale} data-story-finale data-nav-tone="light" aria-label="Final composition">
    <div className={styles.finalMedia}>{journeyContent.finalImage ? <SportsImage asset={{...journeyContent.finalImage, fit:journeyContent.finalImage.fit??'cover'}}/> : <><CourtDrawing perspective/><div className={styles.finalAthlete}><AthleteStandIn pose="spike"/></div></>}
      {film && inView && !failed && <video muted loop playsInline controls autoPlay={autoplay} onError={()=>setFailed(true)} style={{objectFit:film.fit??'cover'}} preload="metadata" poster={film.poster?.src} aria-label="Approved match highlights">{film.sources.map(source => <source key={source.src} {...source}/>)}{film.captions && <track kind="captions" src={film.captions.src} srcLang={film.captions.language} label={film.captions.label}/>}</video>}
    </div>
    <div className={styles.finalShade}/><div className={styles.finalCopy}><p className={styles.kicker}>MY JOURNEY / THE NEXT RALLY</p><h2>{journeyContent.finalHeading}</h2><p>{journeyContent.finalStatement}</p>{!journeyContent.finalImage && !film && <small>Full-bleed illustration · approved match footage pending</small>}{failed && <small role="status">Highlight video unavailable · still shown</small>}</div>
  </article>;
}

export function VolleyballStory() {
  const wrapper = useRef<HTMLDivElement>(null);
  const journey = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const rootNode = wrapper.current, regionNode = journey.current, frameNode = stage.current, railNode = track.current;
    if (!rootNode || !regionNode || !frameNode || !railNode) return;
    const root = rootNode, region = regionNode, frame = frameNode, rail = railNode;
    const media = matchMedia('(min-width: 900px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)');
    const cream = frame.querySelector<HTMLElement>('[data-story-technical]')!;
    const grid = frame.querySelector<HTMLElement>('[data-story-archive]')!;
    const finale = frame.querySelector<HTMLElement>('[data-story-finale]')!;
    const panels = Array.from(rail.querySelectorAll<HTMLElement>('[data-rally-panel]'));
    const pictures = Array.from(frame.querySelectorAll<HTMLElement>('[data-story-photo]'));
    const pictureData = pictures.map(el => ({el, panel:el.closest<HTMLElement>('[data-rally-panel]'), speed:Number(el.dataset.speed), inX:Number(el.dataset.entryX),inY:Number(el.dataset.entryY),outX:Number(el.dataset.exitX),outY:Number(el.dataset.exitY),scale:Number(el.dataset.scale),start:Number(el.dataset.start),end:Number(el.dataset.end)}));
    let raf = 0, last = 0, snap = true, covered = 0, distance = 0, pinned = false, historyPending = false;
    let geometry = storyGeometry(1,1,1), viewportWidth = 1, jerseyProgress=0;
    const revealed=new Set<HTMLElement>();
    const reveal=(panel:HTMLElement)=>{if(!panel.dataset.rallyId||revealed.has(panel))return;revealed.add(panel);panel.dataset.revealState='shown';};
    const vertical=new IntersectionObserver(entries=>{if(!pinned)for(const entry of entries)if(entry.isIntersecting)reveal(entry.target as HTMLElement);},{threshold:.2});
    for(const panel of panels)vertical.observe(panel);
    const panelGeometry = new Map<HTMLElement, { center: number; width: number }>();
    function measure() {
      pinned = media.matches;
      root.dataset.storyPinned = String(pinned); root.dataset.revealEnabled="true";
      if (!pinned) {
        root.style.removeProperty('--journey-height'); root.style.removeProperty('--jersey-travel');
        frame.style.removeProperty('transform'); frame.style.removeProperty('border-radius'); rail.style.removeProperty('transform'); rail.inert=false; const jersey=root.querySelector<HTMLElement>('#jersey'); if(jersey) jersey.inert=false;
        for (const item of [cream,grid,finale,...panels,...pictures]) { item.style.removeProperty('transform'); item.style.removeProperty('opacity'); item.style.removeProperty('visibility'); item.style.removeProperty('border-radius'); item.inert = false; }
        return;
      }
      viewportWidth = frame.clientWidth;
      geometry = storyGeometry(viewportWidth,frame.clientHeight,rail.scrollWidth);
      panelGeometry.clear();
      for (const panel of panels) panelGeometry.set(panel, { center:panel.offsetLeft+panel.offsetWidth/2, width:Math.max(1,panel.offsetWidth) });
      root.style.setProperty('--journey-height', `${geometry.h+geometry.total}px`);
      snap = true;
    }
    function schedule() { if (!raf) raf = requestAnimationFrame(paint); }
    function paint(now: number) {
      raf = 0; historyPending=false;
      const jersey=root.querySelector<HTMLElement>('#jersey')!;
      const targetJersey=jerseyEntrance(root.getBoundingClientRect().top,jersey.offsetHeight)*jersey.offsetHeight;
      const motionAllowed=!matchMedia('(prefers-reduced-motion: reduce)').matches;
      const jerseyDt=last?now-last:16;
      jerseyProgress=snap||!motionAllowed?targetJersey:damp(jerseyProgress,targetJersey,jerseyDt);
      root.style.setProperty('--jersey-arrival',String(clamp(jerseyProgress/Math.max(1,jersey.offsetHeight))));
      if(!pinned){last=now;snap=false;if(Math.abs(jerseyProgress-targetJersey)>.08)schedule();return;}
      const top = region.getBoundingClientRect().top;
      const targetCover = panelCover(top,geometry.h), targetDistance = Math.max(0,Math.min(geometry.total,-top));
      const dt = last ? now-last : 16; last = now;
      if (snap) { covered=targetCover*geometry.h; distance=targetDistance; snap=false; }
      else { covered=damp(covered,targetCover*geometry.h,dt); distance=damp(distance,targetDistance,dt); }
      const cover = clamp(covered/geometry.h), s = storySample(distance,geometry);
      // Native sticky geometry owns scroll. Damping changes visual transforms only.
      const offset = targetCover*geometry.h-covered;
      root.style.setProperty('--jersey-travel', String(cover));
      frame.style.transform = `translateY(${offset.toFixed(3)}px)`;
      frame.style.borderRadius = `50% 50% 0 0 / ${(1-cover)*Math.min(geometry.h*.085,70)}px`;
      frame.dataset.storyPhase=s.phase; frame.dataset.storyProgress=s.progress.toFixed(5); frame.dataset.coverProgress=cover.toFixed(5);
      rail.style.transform=`translate3d(${-s.x}px,0,0)`;
      rail.inert = s.creamIn >= .995;
      // Only the currently exposed slide participates in sequential focus.
      const center = s.x+viewportWidth/2;
      for (const panel of panels) {
        const measured = panelGeometry.get(panel)!;
        const local = (center-measured.center)/measured.width;
        panel.style.setProperty('--slide-shift', `${local*18}px`);
        panel.inert = rail.inert || Math.abs(local) > .72;
        if(!rail.inert&&Math.abs(local)<.62)reveal(panel);
      }
      cream.style.transform=`translate3d(0,${(1-s.creamIn-s.creamOut)*100}%,0)`;
      const curve = s.creamOut>0 ? Math.sin(Math.PI*s.creamOut) : 1-s.creamIn;
      cream.style.borderRadius=`50% 50% 50% 50% / ${curve*7}% ${curve*7}% ${curve*7}% ${curve*7}%`;
      cream.style.visibility = s.creamIn>0 && s.creamOut<1 ? 'visible':'hidden'; cream.inert = s.creamIn<.99 || s.creamOut>0;
      grid.style.visibility = s.creamIn>=.995 && s.finale<1 ? 'visible':'hidden'; grid.inert = s.creamOut<.99 || s.finale>.8;
      finale.style.transform=`translate3d(0,${(1-s.finale)*100}%,0)`;
      finale.style.borderRadius=`50% 50% 0 0 / ${(1-s.finale)*7}%`;
      finale.style.visibility=s.finale>0?'visible':'hidden'; finale.inert=s.finale<.99;
      for (const item of pictureData) {
        let x=0,y=0,alpha=1,scale=1;
        if (item.panel) {
          const measured = panelGeometry.get(item.panel)!;
          const local = (center-measured.center)/measured.width;
          const enter=clamp(-local),exit=clamp(local);
          x=item.inX*enter+item.outX*exit; y=item.inY*enter+item.outY*exit;
          scale=1-(1-item.scale)*Math.abs(clamp(Math.abs(local))); alpha=1-clamp((Math.abs(local)-.7)/.5);
        } else {
          const q=clamp((s.archive-item.start)/Math.max(.1,item.end-item.start));
          x=item.inX*(1-q)+item.outX*q*.5; y=item.inY*(1-q)+item.outY*q; scale=item.scale+.04*q;
          alpha=clamp(q*4)*clamp((1-q)*5+.3);
        }
        item.el.style.transform=`translate3d(${x*item.speed}%,${y*item.speed}%,0) scale(${scale})`;
        item.el.style.opacity=String(alpha);
      }
      jersey.inert = cover>=.995;
      if (Math.abs(covered-targetCover*geometry.h)>.08 || Math.abs(distance-targetDistance)>.08 || Math.abs(jerseyProgress-targetJersey)>.08) schedule();
    }
    const resize = new ResizeObserver(() => { measure(); schedule(); });
    const change = () => { measure(); const jersey=root.querySelector<HTMLElement>('#jersey'); if(!pinned && jersey) jersey.inert=false; schedule(); };
    function landAnchor(id: string) {
      if (id==='jersey'||id==='outside-hitter') root.scrollIntoView({block:'start',behavior:'instant'});
      else if (['volleyball-journey','my-journey','highlights'].includes(id)) region.scrollIntoView({block:'start',behavior:'instant'});
    }
    function landInitial() {
      const navigation=performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming|undefined;
      if(navigation?.type!=='reload' && navigation?.type!=='back_forward') landAnchor(location.hash.slice(1));
    }
    const chapter = (event: Event) => { const id=(event as CustomEvent<string>).detail; if(['jersey','volleyball-journey','outside-hitter','highlights','my-journey'].includes(id)) snap=true; schedule(); };
    const hash = (event: HashChangeEvent) => { if(event.isTrusted && !historyPending) landAnchor(location.hash.slice(1)); snap=true; schedule(); };
    const history = () => { historyPending=true; snap=true; schedule(); };
    measure(); landInitial(); schedule(); resize.observe(frame); resize.observe(rail);
    media.addEventListener('change',change); window.addEventListener('scroll',schedule,{passive:true}); window.addEventListener('resize',change); window.addEventListener('portfolio:chapter',chapter); window.addEventListener('hashchange',hash); window.addEventListener('popstate',history);
    return () => { cancelAnimationFrame(raf); resize.disconnect(); vertical.disconnect(); media.removeEventListener('change',change); window.removeEventListener('scroll',schedule); window.removeEventListener('resize',change); window.removeEventListener('portfolio:chapter',chapter); window.removeEventListener('hashchange',hash); window.removeEventListener('popstate',history); };
  }, []);
  return <div ref={wrapper} className={styles.story} data-volleyball-story>
    <span id="outside-hitter" className={styles.alias} aria-hidden="true"/>
    <section id="jersey" className={styles.jersey} data-nav-tone="dark" aria-labelledby="jersey-title">
      <div className={styles.jerseyBackground}>{jerseyAssets.background && <SportsImage asset={jerseyAssets.background}/>}</div>
      <div className={styles.jerseyLeft}>{jerseyAssets.left ? <SportsImage asset={jerseyAssets.left}/> : <AthleteStandIn pose="left"/>}{!jerseyAssets.left && <small>LEFT PORTRAIT / PENDING</small>}</div>
      <div className={styles.jerseyRight}>{jerseyAssets.right ? <SportsImage asset={jerseyAssets.right}/> : <AthleteStandIn pose="right"/>}{!jerseyAssets.right && <small>RIGHT PORTRAIT / PENDING</small>}</div>
      <div className={styles.jerseyTitle}><p className={styles.kicker}>03 / PERSONAL IDENTITY</p><h2 id="jersey-title">JERSEY</h2></div>
      <span className={styles.jerseyNumber} aria-label={`Jersey number ${jerseyAssets.number}`}>{jerseyAssets.number}</span>
      <div className={styles.jerseyTextLeft}>{jerseyAssets.leftText}<small>FORMER SETTER</small></div><div className={styles.jerseyTextRight}>{jerseyAssets.rightText}<small>OUTSIDE HITTER</small></div>
      <div className={styles.jerseySpike}>{jerseyAssets.spike ? <SportsImage asset={jerseyAssets.spike}/> : <AthleteStandIn pose="spike"/>}{!jerseyAssets.spike && <small>SPIKING CUTOUT / PENDING</small>}</div>
      <div className={styles.jerseyFoot}>NO. {jerseyAssets.number} / THE GAME IS NEVER STILL</div>
    </section>
    <section ref={journey} id="volleyball-journey" className={styles.journey} aria-label="My Journey">
      <span id="highlights" className={styles.alias} aria-hidden="true"/><span id="my-journey" className={styles.alias} aria-hidden="true"/>
      <div ref={stage} className={styles.storyStage} data-story-stage data-story-phase="rally" data-nav-tone="light">
        <div ref={track} className={styles.rallyTrack}>
          <article className={`${styles.rallyPanel} ${styles.rallyOpening}`} data-rally-panel><p className={styles.kicker}>04 / MY JOURNEY</p><h2>{journeyContent.title}</h2><p>From the first contact to the final point. An exhibition of the movement, decisions and details that make up a rally.</p><span className={styles.rallyIndex}>01 — 08 / SCROLL TO EXPLORE</span></article>
          {rally.map((item,i) => <article className={styles.rallyPanel} key={item.id} data-rally-panel data-rally-id={item.id} data-reveal-kind={item.reveal} data-reveal-state="waiting"><p className={styles.kicker}>RALLY / {String(i+1).padStart(2,'0')}</p>{item.photos.map(photo=><Photo key={photo.id} photo={photo}/>)}<div className={`${styles.rallyText} ${styles[item.id]}`}><h3 aria-label={item.title}><span className={styles.headingReveal} aria-hidden="true">{item.reveal==='character-rise'?Array.from(item.title).map((char,j)=><span key={j} className={styles.revealLetter} style={{'--letter-index':j} as CSSProperties}>{char}</span>):item.title}</span></h3><p className={styles.descriptionReveal}>{item.note}</p></div><span className={styles.rallyIndex}>ACTION STUDY / {String(i+1).padStart(2,'0')}</span></article>)}
          <article className={`${styles.rallyPanel} ${styles.point}`} data-rally-panel><p className={styles.kicker}>THE LAST CONTACT</p><h2>{journeyContent.point}</h2><p>Match scores and results awaiting verified footage.</p><span className={styles.rallyIndex}>END OF RALLY / THE DETAILS FOLLOW</span></article>
        </div>
        <article className={styles.technical} data-story-technical data-nav-tone="dark"><div><p className={styles.kicker}>THE DETAILS / TECHNIQUE</p><h2>FROM FLOOR<br/>TO FLIGHT.</h2><p>Approach, take-off and contact. Performance measurements will be added from approved training records.</p><dl>{journeyContent.metrics.map(metric=><div key={metric.label}><dt>{metric.label}</dt><dd>{metric.value??'—'}</dd></div>)}</dl></div><div className={styles.techDrawing}><svg viewBox="0 0 450 330" role="img" aria-label="Illustrative approach and jump diagram, no measured data"><path d="M20 280H430 M355 30V280 M350 85H425" stroke="currentColor" fill="none" strokeWidth="2"/><path d="M70 245Q180 50 315 90" stroke="currentColor" strokeDasharray="5 8" fill="none"/><g stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none"><circle cx="92" cy="195" r="12"/><path d="M92 208 112 237 86 260 55 278 M112 237 147 269 180 280 M97 214 58 231 M97 214 134 194"/><circle cx="270" cy="90" r="12"/><path d="M270 104 257 155 292 199 320 230 M257 155 219 201 193 219 M270 112 225 75 M270 112 321 55 342 20"/></g><circle cx="352" cy="16" r="10" fill="#db772f"/><path d="M30 295H425" stroke="currentColor" opacity=".35"/></svg><small>ILLUSTRATIVE MOVEMENT / NOT MEASURED DATA</small></div></article>
        <article className={styles.archive} data-story-archive data-nav-tone="light"><p className={styles.kicker}>THE ARCHIVE / BETWEEN RALLIES</p><h2>THE WORK<br/>BETWEEN.</h2>{archivePhotos.map(photo=><Photo key={photo.id} photo={photo}/>)}<p className={styles.archiveNote}>Training, team and match photography awaiting approval.</p></article>
        <Finale/>
      </div>
    </section>
  </div>;
}
