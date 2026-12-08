import { useLayoutEffect, useState, type RefObject } from 'react';
import { btech, finaleMusic } from '@/content/about';
import { damp } from '../day5/volleyball-motion';
import {
  bookArrival, bookPosition, bookReturn, chapters, clamp, depthEnvelope, geometry, interval,
  mix, portraitPair, roadHeight, sample, tagline, trackFor, treePosition,
} from './about-motion';

export const timeline = geometry(btech.length);
export const anchors = chapters(btech.length);
type StageState = {
  phase: string;
  bookOpen: boolean;
  spread: number;
  turningFrom: number;
  depth: number;
  track: number;
};
const initial: StageState = { phase: 'landscape', bookOpen: false, spread: 0, turningFrom: -1, depth: 0, track: 0 };
const opacity = (element: HTMLElement | SVGElement, value: number) => { element.style.opacity = String(value); };
const move = (element: HTMLElement, x: number, y: number, z = 0) => {
  element.style.transform = `translate3d(${x}px,${y}px,${z}px)`;
};

export function useAboutCinematic(
  enhanced: boolean,
  root: RefObject<HTMLDivElement | null>,
  stage: RefObject<HTMLDivElement | null>,
  frozen: RefObject<boolean>,
  requestJumpRef: RefObject<(distance: number, animated?: boolean) => void>,
) {
  const [state, setState] = useState(initial);
  useLayoutEffect(() => {
    const node = root.current, frame = stage.current;
    if (!node || !frame || !enhanced) return;
    const g = timeline;
    const items = (name: string) => Array.from(frame.querySelectorAll<HTMLElement>(`[data-${name}]`));
    const one = (name: string) => items(name)[0];
    const sections = items('about-scene');
    const [land, school, secondary, intermediate, btechScene, finale] = sections;
    const layers = items('land-depth'), phrases = items('floating-phrase');
    const portraits = items('portrait-photo'), passages = items('portrait-text');
    const panels = items('secondary-panel'), archive = items('archive-photo');
    const floats = items('inter-photo'), tags = items('inter-tag');
    const depthPlanes = items('depth-plane'), moods = items('depth-mood'), depthLabels = items('depth-label');
    const tree = one('memory-tree'), book = one('book-open'), intro = one('land-intro'), guide = one('land-guide');
    const interLetters = items('inter-exit-letter'), interArt = one('inter-content');
    const interMascot = intermediate.querySelector<HTMLElement>('[data-about-mascot]')!;
    const depthMascot = btechScene.querySelector<HTMLElement>('[data-about-mascot]')!;
    const finaleMascot = finale.querySelector<HTMLElement>('[data-about-mascot]')!;
    const title = one('finale-title'), dots = Array.from(frame.querySelectorAll<SVGElement>('[data-finale-dot]'));
    const paths = Array.from(frame.querySelectorAll<SVGPathElement>('[data-branch-line]'));
    const lengthOf = (path: SVGPathElement) => Number(path.dataset.curveLength) || path.getTotalLength();
    const posters = items('identity-poster');
    // Restore only the dynamic attributes this controller changes when switching to the reading layout.
    const original = new Map(Array.from(frame.querySelectorAll<HTMLElement | SVGElement>('*')).map(
      element => [element, [element.getAttribute('style'), element.hasAttribute('inert')]] as const,
    ));
    let raf = 0, last = 0, current = 0, velocity = 0, stateKey = '';
    let snapNext = true, height = Math.max(1, frame.clientHeight), width = frame.clientWidth, unit = width;
    let timeOpen = 0, arrived = false, depthEntranceTime = 0;
    let pendingHistory = false;
    const pointer = { x: 0, y: 0 }, mouse = { x: 0, y: 0 };

    function schedule() {
      if (!raf && !document.hidden) raf = requestAnimationFrame(paint);
    }

    function resize() {
      height = Math.max(1, frame!.clientHeight);
      width = frame!.clientWidth;
      unit = Math.max(width * .83, Math.min(width, height * 1.55));
      node!.style.setProperty('--about-height', `${height}px`);
      frame!.style.setProperty('--world-unit', `${unit}px`);
      snapNext = true;
      schedule();
    }

    function jump(distance: number, animated = false) {
      snapNext = !animated;
      window.scrollTo({
        top: scrollY + node!.getBoundingClientRect().top + Math.max(0, Math.min(g.end, distance)) * height,
        behavior: animated ? 'smooth' : 'instant',
      });
      schedule();
    }
    requestJumpRef.current = jump;

    function visible(el: HTMLElement, active: boolean, show: boolean, z: number) {
      el.style.visibility = show ? 'visible' : 'hidden';
      el.inert = !active;
      el.style.zIndex = String(z);
    }

    function cover(el: HTMLElement, progress: number) {
      el.style.transform = `translate3d(0,${(1 - progress) * 100}%,0)`;
      const radius = 30 * progress * (1 - progress);
      el.style.borderRadius = `50% 50% 0 0 / ${radius}% ${radius}% 0 0`;
    }

    function paint(now: number) {
      raf = 0;
      if (frozen.current) return;
      const goal = Math.max(0, Math.min(g.end * height, -node!.getBoundingClientRect().top));
      const dt = last ? Math.max(1, Math.min(64, now - last)) : 16;
      const old = current;
      const snapping = snapNext;
      current = snapping ? goal : damp(current, goal, dt);
      velocity = snapping ? 0 : damp(velocity, (current - old) / dt, dt, 112);
      mouse.x = damp(mouse.x, pointer.x, dt, 125);
      mouse.y = damp(mouse.y, pointer.y, dt, 125);
      last = now;
      snapNext = false;
      const s = sample(current / height, btech.length);
      const depth = Math.min(btech.length - 1, Math.round(s.depth)), portrait = Math.round(s.portrait);
      const track = s.phase === 'finale' && finaleMusic === 'fade' ? -1 : trackFor(s.d, btech.length);

      if (s.d >= bookArrival) {
        arrived = true;
        timeOpen = s.d >= 3.40 ? 1530 : Math.min(1530, timeOpen + dt);
      } else if (s.d < 2.12) {
        arrived = false;
        timeOpen = 0;
      }
      const arrivalWindow = arrived ? interval(s.d, 2.12, bookArrival) : 0;
      const bookAmount = interval(timeOpen, 110, 715) * arrivalWindow * (1 - interval(s.book.closing, .27, 1));
      const hinge = interval(timeOpen, 245, 990) * arrivalWindow * (1 - interval(s.book.closing, 0, .73));
      const bookOpen = hinge > .985 && bookAmount > .97;
      const turningFrom = s.book.turn > 0 && s.book.turn < 1 ? s.book.from : -1;
      const key = [s.phase, bookOpen, s.book.spread, turningFrom, depth, track].join('/');
      if (key !== stateKey) {
        stateKey = key;
        setState({phase: s.phase, bookOpen, spread: s.book.spread, turningFrom, depth, track});
      }
      node!.dataset.aboutPhase = s.phase;
      node!.dataset.aboutDistance = s.d.toFixed(4);
      node!.dataset.aboutTravel = s.travel.toFixed(4);
      node!.dataset.aboutActivePortrait = String(portrait + 1);
      node!.dataset.aboutActiveDepth = String(depth + 1);
      if (s.d >= g.btech + .64) depthEntranceTime = Math.min(750, depthEntranceTime + dt);
      else if (s.d < g.btech + .44) depthEntranceTime = 0;
      const firstPhoto = Math.max(s.btechPhoto, interval(depthEntranceTime, 105, 750) * interval(s.d, g.btech + .44, g.btech + .64));

      const covering = s.d >= g.school - .88 && s.d < g.school ? school
        : s.d >= g.secondary - .78 && s.d < g.secondary ? secondary
        : s.d >= g.intermediate - .84 && s.d < g.intermediate ? intermediate
        : s.d >= g.btech - .95 && s.d < g.btech ? btechScene : undefined;
      sections.forEach(section => {
        const active = section.dataset.aboutScene === s.phase;
        const incoming = section === covering;
        const finaleBlend = section === finale && s.finaleMix > 0;
        visible(section, active, active || incoming || finaleBlend, incoming || section === finale ? 3 : active ? 2 : 1);
        section.style.transform = 'none';
        section.style.borderRadius = '0';
      });
      if (covering === school) cover(school, s.schoolCover);
      if (covering === secondary) cover(secondary, s.secondaryCover);
      if (covering === intermediate) cover(intermediate, s.intermediateCover);
      if (covering === btechScene) cover(btechScene, s.btechCover);
      opacity(btechScene, covering === btechScene ? mix(.58, 1, s.btechCover) : 1);
      opacity(finale, s.finaleMix);

      if (s.phase === 'landscape') {
        // A parked camera holds the exact composition throughout the reading interval.
        const parallax = 1 - interval(s.d, 1.86, bookArrival) * (1 - interval(s.d, bookReturn, 7.12));
        const parked = String(s.d >= bookArrival && s.d <= bookReturn);
        if (land.dataset.bookParked !== parked) land.dataset.bookParked = parked;
        for (const layer of layers) {
          const k = Number(layer.dataset.landDepth);
          move(layer, -s.travel * unit * k + mouse.x * k * 8 * parallax, mouse.y * k * 5 * parallax);
        }
        opacity(intro, 1 - interval(s.d, .35, 1.32));
        move(intro, -s.travel * unit * .84, 0);
        intro.inert = s.d > 1.3;
        phrases.forEach((el, i) => {
          const delta = [.59, 1.52, 2.03][i] - s.travel;
          move(el, delta * unit, 0);
          opacity(el, (1 - interval(Math.abs(delta), .16, .66)) * (1 - bookAmount) * (1 - interval(s.d, 8.61, 9.04)));
        });
        const guideX = (mix(.58, .26, interval(s.d, .4, 2.18)) + .17 * interval(s.d, bookReturn, 8.8)) * width;
        const speed = clamp(Math.abs(velocity) * 2);
        const guideY = roadHeight(guideX, width, height, unit, s.travel);
        const cadence = (guideX / unit + s.travel) * 68;
        move(guide, guideX, guideY);
        guide.style.setProperty('--hop', `${-speed * Math.abs(Math.sin(cadence)) * 3.4}px`);
        guide.style.setProperty('--step-lean', `${speed * Math.sin(cadence) * 2.2}deg`);
        opacity(guide, (1 - bookAmount) * (1 - interval(s.d, 8.16, 9.06)));
        const bookX = (bookPosition - s.travel) * unit;
        const road = roadHeight(width * .5 + bookX, width, height, unit, s.travel);
        const bookY = mix(road - height * (.145 + .007 * Math.sin(now / 810)), .495 * height, bookAmount);
        const approach = 1 - interval(Math.abs(bookPosition - s.travel), 0, .8);
        const size = mix(mix(.16, .32, approach), 1, bookAmount);
        const coverAngle = -178 * hinge;
        book.style.setProperty('--book-x', `${bookX}px`);
        book.style.setProperty('--book-y', `${bookY}px`);
        book.style.setProperty('--book-scale', String(size));
        book.style.setProperty('--book-angle', `${coverAngle}deg`);
        book.style.setProperty('--book-center', `${-25 * (1 - hinge)}%`);
        book.style.setProperty('--book-paper-visibility', hinge > .012 ? 'visible' : 'hidden');
        book.style.setProperty('--book-paper-clip', hinge > .9 ? 'none' : `inset(0 0 0 ${50 * (1 - interval(hinge, .43, .9))}%)`);
        book.style.setProperty('--book-spread', String(interval(hinge, .03, .22)));
        book.style.setProperty('--lid-height', String(1 - .15 * Math.sin(hinge * Math.PI)));
        book.style.setProperty('--lid-lining', String(1 - interval(hinge, .85, .99)));
        book.style.setProperty('--book-road', `${road}px`);
        book.dataset.hinge = hinge.toFixed(4);
        book.style.setProperty('--book-flat', String(bookAmount));
        const canRead = bookOpen && turningFrom < 0;
        const revealTime = interval(timeOpen, 990, 1530);
        const revealed = turningFrom < 0 ? (s.book.spread > 0 ? interval(
          s.d, s.book.spread === 1 ? 3.98 : 5.34, s.book.spread === 1 ? 4.13 : 5.49,
        ) : revealTime) : 1;
        book.style.setProperty('--page-left', String(interval(revealed, 0, .62)));
        book.style.setProperty('--page-right', String(interval(revealed, .36, 1)));
        const curl = Math.sin(s.book.turn * Math.PI);
        book.style.setProperty('--leaf-angle', `${-180 * s.book.turn - curl * 9}deg`);
        book.style.setProperty('--leaf-bend', `${curl * 17}deg`);
        book.style.setProperty('--leaf-height', String(1 - .10 * Math.sin(s.book.turn * Math.PI)));
        book.style.setProperty('--leaf-shade', String(.22 * Math.sin(s.book.turn * Math.PI)));
        book.inert = Math.abs(bookX) > width * .66;
        book.dataset.readable = String(canRead);
        land.style.setProperty('--book-dim', String(.17 * bookAmount));
        const treeX = (treePosition - s.travel) * unit;
        move(tree, treeX, 0);
        tree.inert = s.d < 8.84;
        tree.style.setProperty('--tree-title', String(interval(s.d, 9.03, 9.42)));
        tree.style.setProperty('--tree-mascot', String(interval(s.d, 9.14, 9.39)));
      }

      if (s.phase === 'school' || covering === school) {
        school.style.setProperty('--school-out', String(s.secondaryCover));
        const pair = portraitPair(s.portrait);
        portraits.forEach((el, i) => {
          const alpha = pair.i === pair.j ? Number(i === pair.i) : i === pair.i ? 1 - pair.t : i === pair.j ? pair.t : 0;
          opacity(el, alpha);
          el.style.transform = `scale(1.035) translateY(${(s.portrait - i) * 2.5}%)`;
        });
        passages.forEach((el, i) => {
          const delta = i - s.portrait;
          move(el, 0, delta * height * .75 - s.secondaryCover * height * .08);
          opacity(el, clamp(1.1 - Math.abs(delta)) * (1 - s.secondaryCover));
          el.inert = Math.abs(delta) > .6;
        });
      }

      if (s.phase === 'secondary' || covering === secondary) {
        panels.forEach((el, i) => {
          const local = i - s.secondary * (panels.length - 1);
          move(el, local * width, 0);
          el.inert = Math.abs(local) > .6;
          el.querySelectorAll<HTMLElement>('[data-secondary-photo]').forEach((photo, j) => {
            photo.style.transform = `translate3d(${local * [18, 35, -20][j]}%,${local * [7, -10, 12][j]}%,0)`;
          });
        });
        archive.forEach((el, i) => {
          const q = interval(s.secondary, .71, .985);
          el.style.transform = `translate3d(${(1 - q) * [40, -32, 23][i]}%,${(1 - q) * [30, -20, 44][i]}%,0)`;
          opacity(el, q);
        });
      }

      if (s.phase === 'intermediate' || covering === intermediate) {
        floats.forEach((el, i) => {
          const q = s.intermediate * (floats.length + .6) - i;
          const y = height * (.92 - q * .39 * (.91 + (i % 3) * .09));
          move(el, 0, y);
          opacity(el, clamp(q + .6) * clamp((height - y + height * .18) / (.3 * height)));
        });
        const t = tagline(s.intermediate);
        tags.forEach((el, i) => {
          el.style.transform = `translateY(${(i === 0 ? -t : 1 - t) * 110}%)`;
          opacity(el, i === 0 ? 1 - t : t);
          el.inert = i === 0 ? t > .5 : t < .5;
        });
        interLetters.forEach((el, i) => {
          const q = interval(s.interExit, i / interLetters.length * .43, .51 + i / interLetters.length * .43);
          move(el, 0, q * 21);
          opacity(el, 1 - q);
        });
        const out = interval(s.interExit, .18, 1);
        move(interArt, -out * width * .28, 0);
        opacity(interArt, 1 - out);
        move(interMascot, out * width * .21, -out * 10);
        opacity(interMascot, 1 - out);
      }

      if (s.phase === 'btech' || covering === btechScene) {
        const available = interval(s.d, g.first + .02, g.first + .42);
        const small = width < 700;
        const perspective = Math.max(540, height * .92);
        const exit = s.btechExit;
        for (const [i, el] of depthPlanes.entries()) {
          const delta = i - s.depth;
          const alpha = depthEnvelope(delta, i === 0 ? 1 : available) * firstPhoto;
          const side = i % 2 ? 1 : -1;
          const x = side * width * (small ? .044 : .067) + mouse.x * (6 + 5 * delta) + side * width * .13 * interval(delta, -.22, -.93);
          const y = -velocity * 12 * (1.1 - clamp(delta)) + mouse.y * (6 + 3 * delta);
          // Project each plane from its actual Z coordinate. Apply the projection
          // to the same DOM box that receives focus and pointer input.
          const z = -delta * perspective * .47;
          const projection = perspective / Math.max(perspective * .22, perspective - z);
          const offsetFromOpticalCentre = height * (small ? -.084 : -.020);
          el.style.transform = `translate3d(${x * projection}px,${y * projection + offsetFromOpticalCentre * (projection - 1)}px,0) scale(${projection})`;
          el.style.zIndex = String(Math.round(1000 - delta * 100));
          opacity(el, alpha);
          el.style.visibility = alpha > .004 ? 'visible' : 'hidden';
          const selectable = alpha >= .5 && depth === i && exit <= .45;
          el.inert = !selectable;
          el.style.pointerEvents = selectable ? 'auto' : 'none';
        }
        const mood = portraitPair(Math.min(btech.length - 1, s.depth), btech.length);
        moods.forEach((el, i) => {
          opacity(el, i === mood.i ? (mood.i === mood.j ? 1 : 1 - mood.t) : i === mood.j ? mood.t : 0);
        });
        btechScene.style.setProperty('--depth-brightness', String(1 + Math.min(.085, Math.abs(velocity) * .064)));
        depthLabels.forEach((el, i) => {
          const alpha = (1 - interval(Math.abs(s.depth - i), .1, .7)) * s.btechIntro * (1 - exit);
          opacity(el, alpha);
          el.inert = i !== depth;
          const label = el.querySelector<HTMLElement>('div');
          const copy = el.querySelector<HTMLElement>('p');
          if (label) move(label, -(1 - s.btechIntro + exit) * width * .13, 0);
          if (copy) move(copy, ((1 - s.btechIntro) * -.09 + exit * .19) * width, 0);
        });
        opacity(one('depth-header'), s.btechIntro * (1 - exit));
        move(depthMascot, ((1 - s.btechIntro) + exit) * width * .17, -exit * 8);
        opacity(depthMascot, s.btechIntro * (1 - exit));
      }

      if (s.finaleMix > 0) {
        move(finaleMascot, 0, (1 - s.finaleMascot) * 16);
        opacity(finaleMascot, s.finaleMascot);
        move(title, 0, (1 - s.finaleTitle) * 13);
        opacity(title, s.finaleTitle);
        dots.forEach(el => opacity(el, s.finaleDot));
        const svg = frame!.querySelector<SVGSVGElement>(width <= 700 ? '[data-branch-mobile]' : '[data-branch-desktop]')!;
        const stem = svg.querySelector<SVGPathElement>('[data-branch-line=stem]')!;
        const stemLength = lengthOf(stem);
        const maxBranch = Math.max(...Array.from(svg.querySelectorAll<SVGPathElement>('path:not([data-branch-line=stem])')).map(lengthOf));
        const drawn = s.finaleDraw * (stemLength + maxBranch);
        const branchAlpha: number[] = [];
        paths.forEach(path => {
          const length = lengthOf(path);
          const isStem = path.dataset.branchLine === 'stem';
          const progress = clamp((drawn - (isStem ? 0 : stemLength)) / length);
          path.style.strokeDasharray = String(length);
          path.style.strokeDashoffset = String((1 - progress) * length);
          opacity(path, progress > 0 ? 1 : 0);
          if (!isStem && path.ownerSVGElement === svg) {
            branchAlpha[Number(path.dataset.branchLine)] = interval(drawn - stemLength, length - .01, length + maxBranch * .10);
          }
        });
        posters.forEach((el, i) => {
          const q = s.finaleDraw === 1 ? 1 : branchAlpha[i] || 0;
          opacity(el, q);
          el.style.scale = String(mix(.94, 1, q));
          el.inert = q < .9;
        });
        opacity(one('finale-footer'), interval(s.finaleDraw, .92, 1));
      }

      const tone = s.phase === 'secondary' && s.secondary < .81 ? 'light' : 'dark';
      if (frame!.dataset.navTone !== tone) frame!.dataset.navTone = tone;
      const bookBreath = s.phase === 'landscape' && ((s.d > .16 && s.d < 2.33) || (s.d > 6.63 && s.d < 8.8));
      if (current !== goal || Math.abs(velocity) > .08 || mouse.x !== pointer.x || mouse.y !== pointer.y ||
          (arrived && s.d >= bookArrival && timeOpen < 1530) ||
          (s.d >= g.btech + .64 && depthEntranceTime < 750) || bookBreath) schedule();
    }

    function chapter(event: Event) {
      const id = (event as CustomEvent<string>).detail;
      const anchor = anchors.find(item => item.id === id);
      if (anchor) jump(anchor.at);
    }
    function hash() {
      if (pendingHistory) return;
      const anchor = anchors.find(item => `#${item.id}` === location.hash);
      if (anchor) jump(anchor.at);
    }
    function history() {
      pendingHistory = true;
      snapNext = true;
      schedule();
      requestAnimationFrame(() => { pendingHistory = false; });
    }
    function pointerMove(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      pointer.x = clamp(event.clientX / Math.max(1, width)) * 2 - 1;
      pointer.y = clamp(event.clientY / height) * 2 - 1;
      schedule();
    }
    function pointerLeave() { pointer.x = pointer.y = 0; schedule(); }

    const observer = new ResizeObserver(resize);
    observer.observe(frame);
    resize();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('portfolio:chapter', chapter);
    window.addEventListener('hashchange', hash);
    window.addEventListener('popstate', history);
    document.addEventListener('visibilitychange', schedule);
    frame.addEventListener('pointermove', pointerMove);
    frame.addEventListener('pointerleave', pointerLeave);
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type !== 'back_forward') hash();
    cancelAnimationFrame(raf);
    paint(performance.now());

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('portfolio:chapter', chapter);
      window.removeEventListener('hashchange', hash);
      window.removeEventListener('popstate', history);
      document.removeEventListener('visibilitychange', schedule);
      frame.removeEventListener('pointermove', pointerMove);
      frame.removeEventListener('pointerleave', pointerLeave);
      for (const [element, [style, inert]] of original) {
        if (style === null) element.removeAttribute('style');
        else element.setAttribute('style', style);
        element.toggleAttribute('inert', inert);
      }
      requestJumpRef.current = () => {};
    };
  }, [enhanced, frozen, requestJumpRef, root, stage]);
  return state;
}
