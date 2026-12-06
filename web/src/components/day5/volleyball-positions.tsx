'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ballAssets, courtAssets, players, type Player, type PlayerId, type Team } from '@/content/volleyball-world';
import { browsePlayer, circleRadius, courtPosition, nextPlayer, positionsCourtDistance, positionsGeometry } from './volleyball-motion';
import { AthleteStandIn, CourtDrawing, SportsImage } from './volleyball-visuals';
import { VolleyballFilm, focusCinematicControl } from './volleyball-film';
import { createPortal } from 'react-dom';
import styles from './volleyball-experience.module.css';

const playerById = (id: PlayerId) => players.find(player => player.id === id)!;
const label = (player: Player) => player.name ?? `Team ${player.team} / ${String(player.zone).padStart(2, '0')}`;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function Ball({ team }: { team: Team }) {
  const ball = ballAssets[team];
  return <span className={styles.ball} data-ball-team={team} title={ball.image ? ball.label : `${ball.label} image pending`} aria-hidden="true">
    {ball.image ? <SportsImage asset={ball.image} /> : <svg viewBox="0 0 60 60" aria-hidden="true">
      <circle cx="30" cy="30" r="28" fill={team === 'A' ? '#e6bb56' : '#ece4d4'} stroke="#17283e" strokeWidth="2"/>
      <path d="M30 2C14 12 14 23 30 30S51 48 30 58 M4 20C18 23 28 21 30 30S16 47 11 50 M56 20C44 23 32 22 30 30S43 48 49 50" fill="none" stroke={team === 'A' ? '#254772' : '#a74839'} strokeWidth="8"/>
      <circle cx="30" cy="30" r="27" fill="none" stroke="#fff" strokeOpacity=".45"/>
    </svg>}
  </span>;
}

function Stats({ player }: { player: Player }) {
  const data = player.stats;
  const valid = Boolean(data && data.axes.length >= 3 && Number.isFinite(data.max) && data.max > 0 && data.axes.every(axis => Number.isFinite(axis.value) && axis.value >= 0 && axis.value <= data.max));
  const axes = valid && data ? data.axes : [];
  const point = (index: number, scale = 1, radius = 39) => {
    const angle = index * 2 * Math.PI / axes.length - Math.PI / 2;
    return [60 + Math.cos(angle) * radius * scale, 60 + Math.sin(angle) * radius * scale];
  };
  return <div className={styles.stats} data-stats-for={player.id}>
    <svg viewBox="0 0 120 120" role="img" aria-label={valid ? `Character attributes for ${label(player)}` : 'Provisional chart without statistics'}>
      {[13,26,39].map(r => <circle key={r} cx="60" cy="60" r={r} stroke="currentColor" opacity=".35" fill="none" strokeWidth=".6"/>)}
      {valid && data ? <>
        {axes.map((axis,i) => { const [x,y] = point(i); return <line key={axis.label} x1="60" y1="60" x2={x} y2={y} stroke="currentColor" opacity=".4" strokeWidth=".6"/>; })}
        <polygon points={axes.map((axis,i) => point(i,axis.value/data.max).join(',')).join(' ')} fill="currentColor" fillOpacity=".3" stroke="currentColor" strokeWidth="1.5"/>
        {axes.map((axis,i) => {const [x,y] = point(i,1,49); return <text key={axis.label} x={x} y={y} fill="currentColor" fontSize="8" dominantBaseline="middle" textAnchor="middle">{i+1}</text>;})}
      </> : <text x="60" y="62" textAnchor="middle" fill="currentColor" fontSize="9">PENDING</text>}
    </svg>
    {valid && data ? <ol>{axes.map(axis => <li key={axis.label}>{axis.label}: {axis.value}/{data.max}</li>)}</ol> : <small>Official stat reference pending</small>}
  </div>;
}

export function VolleyballPositions() {
  const [phase, setPhase] = useState<'instructions' | 'circle' | 'film' | 'court'>('instructions');
  const [selected, setSelected] = useState<PlayerId>('A1');
  const [shown, setShown] = useState<PlayerId>('A1');
  const [confirmed, setConfirmed] = useState<PlayerId>('A1');
  const [visible, setVisible] = useState(false);
  const section = useRef<HTMLElement>(null);
  const profile = useRef<HTMLDivElement>(null);
  const animation = useRef<Animation | null>(null);
  const latest = useRef<PlayerId>('A1');
  const visiblePlayer = useRef<PlayerId>('A1');
  const exiting = useRef(false);
  const phaseRef = useRef(phase);
  const confirmedRef = useRef<PlayerId>('A1');
  const releaseLock = useRef<(restore?:boolean)=>void>(()=>{});
  const releaseFocus = useRef<()=>void>(()=>{});
  const cinematic=useRef<HTMLDivElement>(null);
  const focusCourt=useRef(false);
  const cinematicActive=phase==='circle'||phase==='film';
  const player = playerById(shown), active = playerById(selected), chosen=playerById(confirmed);
  const still = courtAssets.still;
  useEffect(() => {
    const node = section.current;
    if (!node) return;
    const observer = new IntersectionObserver(entries => setVisible(entries.some(e => e.isIntersecting)), { threshold: 0 });
    observer.observe(node); return () => observer.disconnect();
  }, []);
  const enterCourt=useCallback(()=>{
    cinematic.current?.querySelector<HTMLVideoElement>('video')?.pause();
    releaseLock.current();releaseFocus.current();
    if(phaseRef.current==='court')return;
    animation.current?.cancel(); animation.current=null; exiting.current=false;
    const id=confirmedRef.current; latest.current=id;visiblePlayer.current=id;
    // Normal confirmation/skip should leave a useful viewing interval. Chapter
    // cancellation explicitly clears focusCourt and leaves navigation in charge.
    if(focusCourt.current){
      const track=section.current?.closest<HTMLElement>('[data-opening-track]');
      const stage=track?.querySelector<HTMLElement>('[data-opening-stage]');
      if(track?.dataset.openingPinned==='true'&&stage){
        const geometry=positionsGeometry(stage.clientHeight),distance=-track.getBoundingClientRect().top;
        const landing=positionsCourtDistance(distance,geometry);
        if(Math.abs(landing-distance)>1)window.scrollTo({top:scrollY+landing-distance,behavior:'instant'});
      }
    }
    phaseRef.current='court';setSelected(id);setShown(id);setPhase('court');
  },[]);
  const confirm=()=>{
    if(phaseRef.current!=='instructions')return;
    const id=latest.current;confirmedRef.current=id;setConfirmed(id);
    animation.current?.cancel();animation.current=null;exiting.current=false;
    focusCourt.current=true;phaseRef.current='circle';setPhase('circle');
  };
  useEffect(()=>{
    if(phase!=='circle')return;
    const next=()=>{if(phaseRef.current!=='circle')return;phaseRef.current='film';setPhase('film');};
    const timer=window.setTimeout(next,reduced()?0:1000);
    return()=>clearTimeout(timer);
  },[phase]);
  useLayoutEffect(()=>{
    if(!cinematicActive)return;
    const overlay=cinematic.current,world=section.current?.closest<HTMLElement>('[data-volleyball-world]');
    if(!overlay||!world)return;
    const wasInert=world.inert;world.inert=true;let active=true;
    const release=()=>{if(active){active=false;world.inert=wasInert;}};releaseFocus.current=release;
    const size=()=>overlay.style.setProperty('--circle-radius',`${circleRadius(innerWidth,innerHeight)}px`);
    size();window.addEventListener('resize',size);
    focusCinematicControl(overlay.querySelector<HTMLElement>('button'));
    return()=>{release();releaseFocus.current=()=>{};window.removeEventListener('resize',size);};
  },[cinematicActive]);
  useLayoutEffect(()=>{
    if(phase==='film')focusCinematicControl(cinematic.current?.querySelector<HTMLElement>('button'));
    if(phase==='court'&&focusCourt.current){focusCourt.current=false;focusCinematicControl(section.current?.querySelector<HTMLElement>('[aria-pressed=true]'));}
  },[phase]);
  useLayoutEffect(()=>{
    if(phase!=='film'||!chosen.introduction?.sources.length)return;
    const html=document.documentElement,body=document.body;
    const before=[html.style.overflow,body.style.overflow,html.style.overscrollBehavior,body.style.overscrollBehavior];
    const y=scrollY,x=scrollX;
    html.style.overflow='hidden';body.style.overflow='hidden';html.style.overscrollBehavior='none';body.style.overscrollBehavior='none';
    let locked=true;
    const release=(restore=true)=>{if(!locked)return;locked=false;[html.style.overflow,body.style.overflow,html.style.overscrollBehavior,body.style.overscrollBehavior]=before;if(restore)window.scrollTo({top:y,left:x,behavior:'instant'});};
    releaseLock.current=release;
    return()=>{release(false);releaseLock.current=()=>{};};
  },[phase,chosen.introduction]);
  useEffect(()=>{
    // The shared navigation event fires before the destination scroll. Restore
    // the previous overflow synchronously, then let navigation own the landing.
    const cancel=()=>{if(phaseRef.current==='circle'||phaseRef.current==='film'){focusCourt.current=false;releaseLock.current(false);enterCourt();}};
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape'&&(phaseRef.current==='circle'||phaseRef.current==='film'))enterCourt();};
    window.addEventListener('portfolio:chapter',cancel);window.addEventListener('hashchange',cancel);window.addEventListener('popstate',cancel);window.addEventListener('keydown',key);
    return()=>{window.removeEventListener('portfolio:chapter',cancel);window.removeEventListener('hashchange',cancel);window.removeEventListener('popstate',cancel);window.removeEventListener('keydown',key);};
  },[enterCourt]);
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => {
      if (!preference.matches) return;
      animation.current?.cancel(); animation.current = null; exiting.current = false;
      visiblePlayer.current = latest.current; setShown(latest.current);
      if (profile.current) profile.current.dataset.playerPhase = 'rest';
    };
    preference.addEventListener('change', change);
    return () => preference.removeEventListener('change', change);
  }, []);

  const enter = useCallback((node: HTMLDivElement, from?: Keyframe) => {
    animation.current?.cancel();
    node.dataset.playerPhase = 'enter';
    const a = node.animate([from ?? { transform: 'translateX(25%)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 540, easing: 'cubic-bezier(.19,1,.22,1)', fill: 'both' });
    animation.current = a;
    void a.finished.then(() => { if (animation.current === a) node.dataset.playerPhase = 'rest'; }).catch(() => {});
  }, []);
  useLayoutEffect(() => {
    const node = profile.current;
    if ((phase !== 'court' && phase !== 'instructions') || !node) return;
    visiblePlayer.current = shown; exiting.current = false;
    if (reduced()) { node.dataset.playerPhase = 'rest'; return; }
    enter(node);
    return () => { animation.current?.cancel(); animation.current = null; };
  }, [shown, phase, enter]);
  function select(id: PlayerId) {
    if (!nextPlayer(latest.current, id)) return;
    latest.current = id; setSelected(id);
    const node = profile.current;
    if (!node || reduced()) { animation.current?.cancel(); exiting.current = false; visiblePlayer.current = id; setShown(id); return; }
    const from = { transform: getComputedStyle(node).transform, opacity: getComputedStyle(node).opacity };
    // A renewed request changes only the destination of an ongoing exit. A
    // reversal to the visible player cancels that exit without a queued replay.
    if (id === visiblePlayer.current) { exiting.current = false; enter(node, from); return; }
    if (exiting.current) return;
    exiting.current = true; animation.current?.cancel(); node.dataset.playerPhase = 'exit';
    const a = node.animate([from, { transform: 'translateX(25%)', opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.55,.05,.68,.53)', fill: 'both' });
    animation.current = a;
    void a.finished.then(() => {
      if (animation.current !== a) return;
      exiting.current = false; visiblePlayer.current = latest.current; setShown(latest.current);
    }).catch(() => {});
  }
  const courtFrame = courtAssets.overhead ? courtAssets.courtFrame : undefined;
  const ratio = courtFrame?.ratio ?? .5;
  const palette = { '--court-ratio': ratio, '--court-ink': player.palette.courtInk, '--court-color': player.palette.court, '--profile-color': player.palette.profile, '--player-ink': player.palette.ink, '--player-accent': player.palette.accent, '--marker': active.palette.marker, '--marker-ink': active.palette.markerInk } as CSSProperties;
  const browsing=phase==='instructions';
  const browse=(direction:-1|1)=>select(browsePlayer(players,players.findIndex(item=>item.id===latest.current),direction).id);
  return <section data-positions-section ref={section} className={styles.positions} style={palette} data-nav-tone={player.palette.ink!=='#ffffff'?'dark':'light'} data-positions-phase={phase} data-positions-visible={String(visible)} aria-label="Positions">
    <div data-positions-surface className={styles.positionsSurface}>
    {phase !== 'court' ? <div className={styles.courtIntro} data-nav-tone="light" data-browsed-player={selected}>
      <div className={styles.introMedia}>{still ? <SportsImage asset={still} /> : <CourtDrawing perspective />}</div><div className={styles.courtShade}/>
      <div className={styles.introCopy}><p className={styles.kicker}>02 / POSITIONS</p><h2>CHOOSE<br/>YOUR PLAYER.</h2><p>Twelve positions. Two sides. One court.</p><p>Browse a character, then explore the court.</p>
        <button type="button" disabled={!browsing} onClick={confirm}>Explore the court</button>
        <button type="button" className={styles.skipCourt} disabled={!browsing} onClick={()=>{confirmedRef.current='A1';focusCourt.current=true;enterCourt();}}>Skip to court</button>
      </div>
      <div className={styles.browseArea} role="group" aria-label="Browse twelve characters" onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();browse(event.key==='ArrowLeft'?-1:1);}}}>
        <button type="button" className={styles.browsePrev} aria-label="Previous character" disabled={!browsing} onClick={()=>browse(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4M4 12l7-7M4 12l7 7" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg></button>
        <div className={styles.browseProfile} ref={browsing?profile:undefined} key={shown} data-browse-profile={shown} data-player-phase="rest">
          <div className={styles.browseArt}>{player.image?<SportsImage asset={player.image}/>:<AthleteStandIn/>}</div>
          <div className={styles.browseInfo}><h3>{label(player)}</h3>{player.japaneseName&&<p lang="ja">{player.japaneseName}</p>}<small>{player.description??'Character artwork and name pending'}</small></div>
        </div>
        <button type="button" className={styles.browseNext} aria-label="Next character" disabled={!browsing} onClick={()=>browse(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m0 0-7-7m7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg></button>
        <p className={styles.browseCount} role="status">{String(players.findIndex(item=>item.id===selected)+1).padStart(2,'0')} / 12</p>
      </div>
    </div> : <div className={styles.courtLayout} data-court-layout>
      <div className={styles.courtSide}>
        <div className={styles.courtHeader}><div><p className={styles.kicker}>02 / POSITIONS</p><h2>SEE THE PLAYER</h2></div></div>
        <div className={styles.courtArea}>
          <span className={styles.teamB}>TEAM B</span><span className={styles.teamA}>TEAM A</span>
          <div className={styles.court} role="group" aria-label="Twelve selectable court positions">
            {courtAssets.overhead ? <SportsImage asset={{...courtAssets.overhead, fit:'contain'}} /> : <CourtDrawing />}
            {players.map(item => { const {x,y} = courtPosition(item.team,item.zone); const px = courtFrame ? courtFrame.left+x*courtFrame.width : x, py = courtFrame ? courtFrame.top+y*courtFrame.height : y; const isSelected = item.id === selected; return <button key={item.id} type="button" className={styles.marker} data-zone={item.id} aria-label={`Team ${item.team}, position ${item.zone}${item.name ? `, ${item.name}` : ''}`} aria-pressed={isSelected} onClick={() => select(item.id)} style={{left:`${px*100}%`,top:`${py*100}%`}}>{isSelected ? <Ball team={item.team}/> : <span>{item.zone}</span>}</button>; })}
          </div>
        </div>
        <div className={styles.courtFoot}><span>Team A · Mikasa V200W / Team B · Molten 500-series</span><small>Ball images and overhead photograph pending · zones are not fixed roles</small></div>
      </div>
      <div className={styles.profileSide} aria-busy={shown !== selected}>
        <div className={styles.profile} ref={profile} key={shown} data-player-profile={shown} data-player-phase="rest">
          <div className={styles.characterArt}>{player.image ? <SportsImage asset={player.image} /> : <><AthleteStandIn/><small>CHARACTER CUTOUT / {player.id} · PENDING</small></>}</div>
          <Stats player={player}/>
          <div className={styles.playerInfo}><p className={styles.kicker}>{player.role ?? 'ROSTER SLOT'} / {player.id}</p><h3>{label(player)} {player.japaneseName && <span lang="ja">{player.japaneseName}</span>}</h3><p>{player.description ?? 'Character name, Japanese spelling, role and reference data awaiting approval.'}</p><small>{player.approved ? 'Approved character data' : 'Provisional palette / no official statistics'}</small></div>
        </div>
        <span className={styles.srOnly} role="status">Selected {label(active)}</span>
      </div>
    </div>}
    </div>
    {(phase==='circle'||phase==='film')&&createPortal(<div ref={cinematic} className={styles.characterCinematic} data-character-cinematic={phase} data-confirmed-player={confirmed} style={{'--circle-color':chosen.jersey.dominant,'--circle-ink':chosen.palette.ink} as CSSProperties} data-nav-tone={chosen.palette.ink!=='#ffffff'?'dark':'light'}>
      {phase==='circle'?<><div className={styles.playerCircle} data-player-circle/><div className={styles.circleName}><strong>{label(chosen)}</strong>{chosen.japaneseName?<span lang="ja">{chosen.japaneseName}</span>:<small>Japanese name pending</small>}</div><button type="button" className={styles.circleSkip} onClick={enterCourt}>Skip introduction</button></>:<VolleyballFilm film={chosen.introduction} still={chosen.image} label="Character introduction film" fallbackMs={0} onFinish={enterCourt}/>}
    </div>,document.body)}
  </section>;
}
