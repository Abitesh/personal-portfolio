'use client';

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { WorldReturn } from '@/components/world-return';
import type { Assets } from './developer-assets';
import { exhibitions, interests } from './developer-content';
import { circlePose, clamp, damp, gardenCue, gardenDuration, gardenSample, sceneSample, technicalSample, timeline } from './developer-motion';
import { buildDeveloperSpace } from './developer-space';
import styles from './developer.module.css';

type Props = {
  assets: Assets;
  selected: RefObject<number | null>;
  choose: (index: number, button: HTMLButtonElement) => void;
  reject: () => void;
  technical: ReactNode;
};
const sealNumerals = ['一', '二', '三', '四', '五', '六'];

export function DeveloperScene({assets, selected, choose, reject, technical}: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const gallery = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLElement>(null);
  const controls = useRef<Array<HTMLButtonElement | null>>([]);

  useLayoutEffect(() => {
    const el = stage.current;
    const outer = el?.closest<HTMLDivElement>('[data-developer-world]');
    const surface = canvas.current;
    if (!outer || !el || !surface) return;
    let space: ReturnType<typeof buildDeveloperSpace>;
    try {
      if (!surface.getContext('webgl2', {antialias:true, powerPreference:'high-performance'})) throw Error('WebGL2 unavailable');
      space = buildDeveloperSpace(surface, assets);
      space.prepareRoom();
    } catch {
      const frame = requestAnimationFrame(reject);
      return () => cancelAnimationFrame(frame);
    }
    const fine = matchMedia('(hover: hover) and (pointer: fine)');
    const technicalSurface = gallery.current!;
    const interestCards = [...technicalSurface.querySelectorAll<HTMLElement>('[data-interest-card]')];
    let frame = 0, height = 1, last = 0, distance = 0, lastRaw = 0;
    let cueClock = 0, playsCue = false, visible = true, snap = true;
    let px = 0, py = 0, tx = 0, ty = 0;
    let lastPose: ReturnType<typeof sceneSample> | undefined;
    let lastCue = -1, lastX = 0, lastY = 0, redraw = true;
    let ambience = 0, ambienceFrame = 0;
    let galleryDistance = -1;
    const retreats = Array<number>(6).fill(0);

    function wake() {
      if (visible && !document.hidden && !frame) frame = requestAnimationFrame(paint);
    }

    function paint(now: number) {
      frame = 0;
      if (!visible || document.hidden) return;
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      const raw = clamp(-outer!.getBoundingClientRect().top / height * 100, 0, timeline.end);
      if (selected.current === null) {
        if (raw < timeline.gateOpen) {
          cueClock = 0;
          playsCue = false;
        } else if (snap || raw >= timeline.garden) {
          cueClock = sceneSample(raw).garden * gardenDuration;
          playsCue = raw < timeline.garden;
        } else if (raw < lastRaw - .05) {
          playsCue = false;
        } else if (lastRaw < timeline.gateOpen || raw > lastRaw + .05) {
          playsCue = true;
        }
        distance = snap ? raw : damp(distance, raw, dt);
        snap = false;
        const motion = sceneSample(distance);
        if (motion.gate >= .999 && playsCue) cueClock = Math.min(cueClock + dt, gardenDuration);
        const targetCue = motion.garden * gardenDuration;
        cueClock = playsCue ? Math.max(cueClock, targetCue) : damp(cueClock, targetCue, dt, 120);
        lastRaw = raw;
      }
      const s = selected.current !== null && lastPose ? lastPose : sceneSample(distance);
      const airMoves = selected.current === null &&
        (cueClock > gardenCue.left.start && s.z < 10 || s.inside > .1 && s.technical < .998);
      if (airMoves) ambience += dt / 1000;
      if (selected.current === null) {
        px = damp(px, fine.matches ? tx : 0, dt, 155);
        py = damp(py, fine.matches ? ty : 0, dt, 155);
      }
      const movingCamera = !lastPose || s.d !== lastPose.d && (s.d <= timeline.push || lastPose.d < timeline.push);
      if (redraw || movingCamera || lastCue !== cueClock || lastX !== px || lastY !== py ||
        airMoves && now - ambienceFrame >= 31) {
        const painted = space.draw(s, gardenSample(cueClock), px, py, ambience);
        outer!.dataset.drawCalls = String(painted.calls);
        outer!.dataset.houseFacade = String(painted.facade);
        outer!.dataset.houseRoom = String(painted.room);
        outer!.dataset.lanternCount = String(painted.lanterns);
        outer!.dataset.hachimanHeight = painted.hachimanHeight.toFixed(4);
        outer!.dataset.hachimanFoot = painted.hachimanFoot.toFixed(4);
        ambienceFrame = now;
        lastPose = s;
        lastCue = cueClock;
        lastX = px;
        lastY = py;
        redraw = false;
      }
      let retreating = false;
      controls.current.forEach((button, i) => {
        if (!button) return;
        const target = selected.current !== null && selected.current !== i ? 1 : 0;
        retreats[i] = damp(retreats[i], target, dt, 115);
        retreating ||= retreats[i] !== target;
        const pose = circlePose(i, s.d, retreats[i]);
        const interactive = pose.enabled && retreats[i] < .10;
        button.style.setProperty('--circle-x', `calc(${pose.offset}% + ${pose.retreatX}vw)`);
        button.style.setProperty('--circle-scale', String(pose.scale));
        button.style.opacity = String(pose.opacity);
        button.dataset.shown = String(pose.opacity > .005);
        button.dataset.active = String(interactive);
        button.disabled = !interactive;
        button.tabIndex = interactive && selected.current === null ? 0 : -1;
      });
      el!.style.setProperty('--gate', String(s.gate));
      el!.style.setProperty('--room-copy', String(s.typography));
      if (heading.current) heading.current.inert = s.gate > .995;
      if (galleryDistance !== s.d) {
        const next = technicalSample(s.d, interests.length);
        technicalSurface.style.setProperty('--cover', String(next.cover));
        technicalSurface.style.setProperty('--cover-curve', `${next.curve}%`);
        technicalSurface.dataset.cover = next.cover.toFixed(4);
        for (const [name,value] of Object.entries({label:next.label,title:next.title,description:next.description,link:next.link})) {
          technicalSurface.style.setProperty(`--interest-${name}`, String(value));
        }
        interestCards.forEach((card,i) => card.style.setProperty('--arrival', String(next.cards[i])));
        if (technicalSurface.inert === next.ready) {
          technicalSurface.inert = !next.ready;
          technicalSurface.dispatchEvent(new Event('developer:gallery'));
        }
        galleryDistance = s.d;
      }
      outer!.dataset.developerDistance = s.d.toFixed(3);
      outer!.dataset.gateAngle = (s.gate * 1.58).toFixed(4);
      outer!.dataset.houseAngle = (s.door * 1.58).toFixed(4);
      outer!.dataset.cameraZ = s.z.toFixed(4);
      outer!.dataset.gardenCue = cueClock.toFixed(2);
      if (airMoves || retreating || (selected.current === null &&
        (distance !== raw || (playsCue && cueClock < gardenDuration) ||
        Math.abs(cueClock - sceneSample(distance).garden * gardenDuration) > .001 && !playsCue ||
        px !== (fine.matches ? tx : 0) || py !== (fine.matches ? ty : 0)))) wake();
    }

    function measure() {
      height = Math.max(1, el!.clientHeight);
      space.resize(Math.max(1, el!.clientWidth), height);
      redraw = true;
      wake();
    }
    function pointer(event: PointerEvent) {
      if (!fine.matches || event.pointerType !== 'mouse' || selected.current !== null) return;
      if (event.target instanceof Element && event.target.closest('button,a,[data-technical-surface]')) {
        neutral();
        return;
      }
      const bounds = el!.getBoundingClientRect();
      tx = clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1);
      ty = clamp(1 - (event.clientY - bounds.top) / bounds.height * 2, -1, 1);
      wake();
    }
    function neutral() { tx = ty = 0; wake(); }
    function chapter() { snap = true; neutral(); }
    function suspend() {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
    function tabVisibility() { if (document.hidden) suspend(); else { snap = true; wake(); } }
    function lost(event: Event) { event.preventDefault(); reject(); }

    const resize = new ResizeObserver(measure);
    resize.observe(el);
    const observer = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) { snap = true; wake(); } else suspend();
    });
    observer.observe(el);
    window.addEventListener('scroll', wake, {passive:true});
    const chapterEvents = ['hashchange', 'popstate', 'portfolio:chapter'];
    chapterEvents.forEach(event => window.addEventListener(event, chapter));
    document.addEventListener('visibilitychange', tabVisibility);
    el.addEventListener('pointermove', pointer, {passive:true});
    el.addEventListener('pointerleave', neutral);
    outer.addEventListener('developer:selection', wake);
    surface.addEventListener('webglcontextlost', lost);
    const id = location.hash.slice(1);
    if (id) outer.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`)?.scrollIntoView({behavior:'instant'});
    measure();
    outer.dataset.developerReady = 'true';
    return () => {
      suspend();
      resize.disconnect();
      observer.disconnect();
      window.removeEventListener('scroll', wake);
      chapterEvents.forEach(event => window.removeEventListener(event, chapter));
      document.removeEventListener('visibilitychange', tabVisibility);
      el.removeEventListener('pointermove', pointer);
      el.removeEventListener('pointerleave', neutral);
      outer.removeEventListener('developer:selection', wake);
      surface.removeEventListener('webglcontextlost', lost);
      space.dispose();
    };
  }, [assets, selected, reject]);

  return <div ref={stage} className={styles.stage} data-developer-stage data-nav-tone="dark">
    <canvas ref={canvas} className={styles.spaceCanvas} aria-hidden="true"/>
    <section ref={heading} className={styles.gateHeading}>
      <WorldReturn world="developer"/>
      <p className={styles.eyebrow}>開発 / PROJECTS</p>
      <h1 tabIndex={-1}>The Builder’s Lab</h1>
    </section>
    <div className={styles.circleControls} aria-label="Project exhibition">
      {exhibitions.map((item, i) => <button key={item.id} ref={el => {controls.current[i] = el;}}
        tabIndex={-1} className={styles.circle} type="button" data-project-circle={i} data-side={item.side}
        aria-label={item.name} onMouseDown={event => {
          // Focusing a transformed button with the default pointer action can
          // scroll its sticky ancestor. Preserve the current camera on click.
          event.preventDefault();
          event.currentTarget.focus({preventScroll:true});
        }} onClick={event => choose(i, event.currentTarget)} style={{
          '--row': Math.floor(i / 2), '--motif': `url("${assets.urls[item.pattern]}")`,
        } as CSSProperties}>
        <span aria-hidden="true" className={styles.circleSeal} lang="ja">{sealNumerals[i]}</span>
        <span aria-hidden="true" className={styles.circleName}>{Array.from(item.name).map((letter, k) =>
          <span key={k} style={{'--order': item.side === 'left' ? k : item.name.length - k - 1} as CSSProperties}>
            {letter === ' ' ? '\u00a0' : letter}
          </span>)}</span>
      </button>)}
    </div>
    <div className={styles.roomCopy} aria-hidden="true">
      <p className={styles.roomKicker}>開発 / THE BUILDER’S LAB</p>
      <div className={styles.roomTitle}>
        <p>Beyond the code.</p>
        <small>A space for curiosity, engineering and the ideas that connect them.</small>
      </div>
    </div>
    <div className={styles.technical} ref={gallery} data-technical-surface aria-label="Technical Interests" inert>
      {technical}
    </div>
  </div>;
}
