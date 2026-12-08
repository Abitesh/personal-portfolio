'use client';

import Image from 'next/image';
import {usePathname} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import styles from './brand.module.css';

export const brandingEnabled = process.env.NEXT_PUBLIC_BRANDING_REVIEW === '1';
type Mark = 'clover' | 'signature';
type Variant = 'primary' | 'black' | 'white' | 'contrast';
type Placement = 'nav' | 'book' | 'editor' | 'about' | 'finale' | 'resume' | 'contact' | 'footer' | 'loader';
const source = (mark: Mark, variant: Exclude<Variant,'contrast'>) => `/branding/${mark}-${variant}.svg`;

function StaticImage({mark,variant,onFailure}:{mark:Mark;variant:Exclude<Variant,'contrast'>;onFailure?:()=>void}) {
  return <Image src={source(mark,variant)} width={240} height={240} alt="" unoptimized
    data-brand-variant={variant} onError={event=>{event.currentTarget.style.visibility='hidden';onFailure?.();}} />;
}

export function BrandMark({mark,variant,placement}:{mark:Mark;variant:Variant;placement:Placement}) {
  if (!brandingEnabled) return null;
  return <span className={`${styles.mark} ${styles[placement]}`} data-brand={mark} data-brand-placement={placement} aria-hidden="true">
    {variant==='contrast' ? <><StaticImage mark={mark} variant="black"/><StaticImage mark={mark} variant="white"/></> : <StaticImage mark={mark} variant={variant}/>}
  </span>;
}

// The source is an offline alpha WebP derived from the supplied six-second film.
// The static SVG is present before media loads, after completion and on failure.
function Encounter({mark,placement}:{mark:Mark;placement:'footer'|'loader'}) {
  const node=useRef<HTMLSpanElement>(null), played=useRef(false), loaded=useRef(false), lifecycle=useRef<{timer?:number}>({});
  const [staticFailed,setStaticFailed]=useState(false);
  const [phase,setPhase]=useState<'waiting'|'static'|'fetching'|'playing'|'done'>(placement==='loader'?'waiting':'static');
  const variant=mark==='signature'?'white':'primary';
  useEffect(()=>{
    const element=node.current, life=lifecycle.current;
    if(!element)return;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const finish=()=>{clearTimeout(life.timer);played.current=true;setPhase('done');};
    const observer=new IntersectionObserver(entries=>{
      const visible=entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=.45);
      if(!visible){if(played.current)finish();return;}
      if(played.current||document.hidden||getComputedStyle(element).visibility==='hidden')return;
      if(motion.matches){if(placement==='loader')finish();return;}
      if(placement==='loader'){
        try{
          if(location.hash||history.state?.day3Hub||sessionStorage.getItem('abitesh-brand-entry')){finish();return;}
          sessionStorage.setItem('abitesh-brand-entry','1');
        }catch{finish();return;}
      }
      played.current=true;setPhase('fetching');
      life.timer=window.setTimeout(finish,8000);
    },{threshold:[0,.45]});
    const visibility=()=>{if(document.hidden&&played.current)finish();};
    const preference=()=>{if(motion.matches)finish();};
    observer.observe(element);document.addEventListener('visibilitychange',visibility);motion.addEventListener('change',preference);
    return()=>{observer.disconnect();document.removeEventListener('visibilitychange',visibility);motion.removeEventListener('change',preference);clearTimeout(life.timer);};
  },[placement]);
  const animated=phase==='fetching'||phase==='playing';
  return <span ref={node} className={`${styles.animated} ${styles[placement]}`} data-brand={mark} data-brand-placement={placement} data-brand-phase={phase} aria-hidden="true">
    <span className={styles.still}><StaticImage mark={mark} variant={variant} onFailure={()=>setStaticFailed(true)}/></span>
    {staticFailed&&placement==='loader'&&phase!=='playing'&&<span className={styles.loaderFallback}>Loading the private city preview…</span>}
    {animated&&<Image className={styles.film} src={`/branding/${mark}-motion.webp`} width={384} height={384} alt="" unoptimized loading="eager"
      onLoad={()=>{if(loaded.current)return;loaded.current=true;clearTimeout(lifecycle.current.timer);setPhase('playing');lifecycle.current.timer=window.setTimeout(()=>setPhase('done'),6000);}}
      onError={()=>{clearTimeout(lifecycle.current.timer);setPhase('done');}}/>}
  </span>;
}

export function AnimatedBrand(props:{mark:Mark;placement:'footer'|'loader'}) {
  const pathname=usePathname();
  return brandingEnabled ? <Encounter key={`${pathname}:${props.placement}`} {...props}/> : null;
}
