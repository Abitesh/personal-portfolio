import { useLayoutEffect, useState, type RefObject } from 'react';
import { btech, finaleMusic } from '@/content/about';
import { bookInteraction, bookWheelGate, roadsideBookScale } from './about-book-motion';
import { damp } from '../day5/volleyball-motion';
import {
  bookArrival, bookPosition, chapters, clamp, depthEnvelope, depthLabelAlpha, geometry, interval,
  mix, portraitPair, roadHeight, sample, tagline, trackFor, treeArrival, treePosition,
} from './about-motion';

export const timeline = geometry(btech.length);
export const anchors = chapters(btech.length);
type StageState = {
  phase: string;
  bookOpen: boolean;
  bookBusy: boolean;
  spread: number;
  turningFrom: number;
  depth: number;
  track: number;
};
const initial: StageState = { phase: 'landscape', bookOpen: false, bookBusy: false, spread: 0, turningFrom: -1, depth: 0, track: 0 };
const opacity = (element: HTMLElement | SVGElement, value: number) => { element.style.opacity = String(value); };
const move = (element: HTMLElement, x: number, y: number, z = 0) => {
  element.style.transform = `translate3d(${x}px,${y}px,${z}px)`;
};

export function useAboutCinematic(
  enhanced: boolean,
  root: RefObject<HTMLDivElement | null>,
  stage: RefObject<HTMLDivElement | null>,
  frozen: RefObject<boolean>,
  advanceBookRef: RefObject<(direction: -1 | 1) => void>,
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
    const depthHost = one('depth-canvas');
    let live = true, depthRequested = false;
    let gallery: ReturnType<typeof import('./about-depth-stage')['createDepthStage']>;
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
    let depthEntranceTime = 0;
    const bookMotion = bookInteraction(), wheelGate = bookWheelGate();
    let requestedBook: -1 | 1 | undefined;
    let touch: { x: number; y: number; start: number; until: number; used: boolean } | undefined;
    const rawDistance = () => -node!.getBoundingClientRect().top / height;
    const atBook = () => Math.abs(rawDistance() - bookArrival) * height <= 2;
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
    requestJumpRef.current = (distance, animated) => {
      requestedBook = undefined;
      bookMotion.reset(distance > bookArrival ? 'after' : 'before');
      jump(distance, animated);
    };
    advanceBookRef.current = direction => {
      const now = performance.now();
      bookMotion.read(now);
      const side = bookMotion.side();
      if (side && direction === 1) {
        requestedBook = side === 'before' ? 1 : -1;
        if (!atBook()) jump(bookArrival, true);
      } else {
        bookMotion.advance(direction, now);
      }
      schedule();
    };

    function bookGesture(delta: number, intentional: boolean, now: number) {
      const distance = rawDistance();
      if (frozen.current || delta === 0) return false;
      bookMotion.read(now);
      const side = bookMotion.side();
      const direction = delta > 0 ? 1 : -1;
      if (!side) {
        if (intentional) bookMotion.advance(direction, now);
        schedule();
        return true;
      }
      if (atBook()) {
        const entering = direction === (side === 'before' ? 1 : -1);
        if (!intentional) return true;
        if (!entering) return false;
        requestedBook = direction;
        schedule();
        return true;
      }
      const next = distance + delta / height;
      if ((distance < bookArrival && next >= bookArrival) || (distance > bookArrival && next <= bookArrival)) {
        arriveAtBook(distance, now);
        return true;
      }
      return false;
    }

    function arriveAtBook(from: number, now: number) {
      bookMotion.reset(from < bookArrival ? 'before' : 'after');
      wheelGate.hold(now);
      jump(bookArrival);
      snapNext = false;
    }

    function scrolled() {
      const now = performance.now();
      if (touch && !touch.used && touch.until >= now && !frozen.current && !requestedBook) {
        const distance = rawDistance(), before = touch.start < bookArrival;
        // Native touch inertia can cross the stop after touchmove has ended.
        if (Math.abs(touch.start - bookArrival) * height > 2 &&
            (before ? distance >= bookArrival : distance <= bookArrival)) {
          touch.used = true;
          arriveAtBook(touch.start, now);
        }
      }
      schedule();
    }

    function wheel(event: WheelEvent) {
      if (event.defaultPrevented || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
      const delta = event.deltaY * scale;
      const intentional = wheelGate.consume(delta, event.timeStamp) !== undefined;
      if (event.cancelable && bookGesture(delta, intentional, performance.now())) event.preventDefault();
    }

    function touchStart(event: TouchEvent) {
      const point = event.touches[0];
      touch = event.touches.length === 1 ? {
        x: point.clientX, y: point.clientY, start: rawDistance(), until: Infinity, used: false,
      } : undefined;
    }

    function touchMove(event: TouchEvent) {
      if (!touch || !event.cancelable || event.touches.length !== 1) return;
      const point = event.touches[0], delta = touch.y - point.clientY;
      if (!touch.used && (Math.abs(delta) <= (atBook() ? 5 : 10) || Math.abs(delta) < Math.abs(touch.x - point.clientX))) return;
      if (bookGesture(delta, !touch.used, performance.now())) {
        touch.used = true;
        event.preventDefault();
      }
    }

    function touchEnd() {
      if (touch) touch.until = performance.now() + 420;
    }

    function keyBook(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const direction = ['PageDown', 'ArrowDown'].includes(event.key) ? 1
        : ['PageUp', 'ArrowUp'].includes(event.key) ? -1 : 0;
      if (direction && bookGesture(direction * height * .85, !event.repeat, performance.now())) event.preventDefault();
    }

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
      const targetDistance = goal / height;
      const traversingDepth = targetDistance >= g.btech && targetDistance < g.finale &&
        Math.max(current / height, targetDistance) >= g.first - .08;
      current = snapping ? goal : damp(current, goal, dt, traversingDepth ? 196 : 85);
      velocity = snapping ? 0 : damp(velocity, (current - old) / dt, dt, 112);
      mouse.x = damp(mouse.x, pointer.x, dt, 125);
      mouse.y = damp(mouse.y, pointer.y, dt, 125);
      last = now;
      snapNext = false;
      const s = sample(current / height, btech.length);
      const depth = Math.min(btech.length - 1, Math.round(s.depth)), portrait = Math.round(s.portrait);
      const track = s.phase === 'finale' && finaleMusic === 'fade' ? -1 : trackFor(s.d, btech.length);

      if (Math.abs(goal / height - bookArrival) > .032 && !requestedBook) {
        bookMotion.reset(goal / height < bookArrival ? 'before' : 'after');
      }
      if (requestedBook && atBook() && Math.abs(current - goal) <= 2) {
        bookMotion.advance(requestedBook, now);
        requestedBook = undefined;
      }
      const bookPose = bookMotion.read(now);
      const {open: bookOpen, turningFrom, hinge, zoom: bookAmount, spread} = bookPose;
      const key = [s.phase, bookPose.phase, spread, turningFrom, depth, track].join('/');
      if (key !== stateKey) {
        stateKey = key;
        setState({phase: s.phase, bookOpen, bookBusy: bookPose.busy, spread, turningFrom, depth, track});
      }
      node!.dataset.aboutPhase = s.phase;
      node!.dataset.aboutDistance = s.d.toFixed(4);
      node!.dataset.aboutTravel = s.travel.toFixed(4);
      node!.dataset.aboutActivePortrait = String(portrait + 1);
      node!.dataset.aboutActiveDepth = String(depth + 1);
      if (s.d >= g.btech + .48) depthEntranceTime = Math.min(650, depthEntranceTime + dt);
      else depthEntranceTime = 0;
      const firstPhoto = Math.max(s.btechPhoto, interval(depthEntranceTime, 110, 650));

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
        const parallax = interval(Math.abs(s.d - bookArrival), 0, .49);
        const parked = String(atBook() || bookPose.parked);
        if (land.dataset.bookParked !== parked) land.dataset.bookParked = parked;
        land.toggleAttribute('data-book-hold', bookPose.parked);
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
          opacity(el, (1 - interval(Math.abs(delta), .16, .66)) * (1 - bookAmount) * (1 - interval(s.d, treeArrival - .62, treeArrival - .22)));
        });
        const guideX = (mix(.58, .26, interval(s.d, .4, 2.18)) + .17 * interval(s.d, bookArrival, treeArrival - .07)) * width;
        const speed = clamp(Math.abs(velocity) * 2);
        const guideY = roadHeight(guideX, width, height, unit, s.travel);
        const cadence = (guideX / unit + s.travel) * 68;
        move(guide, guideX, guideY);
        guide.style.setProperty('--hop', `${-speed * Math.abs(Math.sin(cadence)) * 3.4}px`);
        guide.style.setProperty('--step-lean', `${speed * Math.sin(cadence) * 2.2}deg`);
        opacity(guide, (1 - bookAmount) * (1 - interval(s.d, treeArrival - .70, treeArrival - .2)));
        const bookX = (bookPosition - s.travel) * unit;
        const road = roadHeight(width * .5 + bookX, width, height, unit, s.travel);
        const bookY = mix(road - height * (.145 + .008 * Math.sin(now / 810) * (1 - hinge)), .495 * height, bookAmount);
        const size = mix(roadsideBookScale, 1, bookAmount);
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
        book.dataset.aboutBookPhase = bookPose.phase;
        book.dataset.bookScale = size.toFixed(4);
        book.style.setProperty('--book-wiggle', `${1.35 * Math.sin(now / 960) * (1 - hinge)}deg`);
        const canRead = bookOpen;
        book.style.setProperty('--page-left', String(bookPose.left));
        book.style.setProperty('--page-right', String(bookPose.right));
        const curl = Math.sin(bookPose.turn * Math.PI);
        book.style.setProperty('--leaf-angle', `${-180 * bookPose.turn - curl * 9}deg`);
        book.style.setProperty('--leaf-bend', `${curl * 17}deg`);
        book.style.setProperty('--leaf-height', String(1 - .10 * curl));
        book.style.setProperty('--leaf-shade', String(.22 * curl));
        book.inert = Math.abs(bookX) > width * .66;
        book.dataset.readable = String(canRead);
        land.style.setProperty('--book-dim', String(.17 * bookAmount));
        const treeX = (treePosition - s.travel) * unit;
        move(tree, treeX, 0);
        tree.inert = s.d < treeArrival - .29;
        tree.style.setProperty('--tree-title', String(interval(s.d, treeArrival - .23, treeArrival + .08)));
        tree.style.setProperty('--tree-mascot', String(interval(s.d, treeArrival - .12, treeArrival + .09)));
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
        if (!depthRequested) {
          depthRequested = true;
          void import('./about-depth-stage').then(({createDepthStage}) => {
            if (!live) return;
            gallery = createDepthStage(depthHost, btech, schedule);
            schedule();
          }, () => { if (live) depthHost.dataset.depthRenderer = 'unavailable'; });
        }
        const small = width < 700;
        const exit = s.btechExit;
        const visibility = firstPhoto * (1 - exit);
        const boxes = gallery?.draw({width, height, depth:s.depth, alpha:visibility, pointer:mouse, time:now});
        for (const [i, el] of depthPlanes.entries()) {
          const delta = i - s.depth;
          const box = boxes?.[i];
          const alpha = box?.alpha ?? depthEnvelope(delta) * visibility;
          if (box) {
            el.style.left = `${box.x}px`;
            el.style.top = `${box.y}px`;
            el.style.width = `${box.width}px`;
            el.style.height = `${box.height}px`;
            el.style.transform = 'none';
          } else {
            el.style.removeProperty('left');
            el.style.removeProperty('top');
            el.style.removeProperty('width');
            el.style.removeProperty('height');
            const projection = 1 / Math.max(.25, 1 + delta);
            const x = (i % 2 ? 1 : -1) * width * (small ? .045 : .082) + mouse.x * 13;
            el.style.transform = `translate3d(${x * projection}px,${mouse.y * 9 * projection}px,0) scale(${projection})`;
          }
          el.style.zIndex = String(depthPlanes.length - i);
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
          const alpha = depthLabelAlpha(s.depth, i) * s.btechIntro * (1 - exit);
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
      const bookBreath = s.phase === 'landscape' && Math.abs(bookPosition - s.travel) * unit < width * .65 && bookPose.phase === 'road';
      if (current !== goal || Math.abs(velocity) > .08 || mouse.x !== pointer.x || mouse.y !== pointer.y ||
          bookPose.busy || requestedBook ||
          (s.d >= g.btech + .48 && depthEntranceTime < 650) || bookBreath || (gallery && s.phase === 'btech')) schedule();
    }

    function chapter(event: Event) {
      const id = (event as CustomEvent<string>).detail;
      const anchor = anchors.find(item => item.id === id);
      if (anchor) requestJumpRef.current(anchor.at);
    }
    function hash() {
      if (pendingHistory) return;
      const anchor = anchors.find(item => `#${item.id}` === location.hash);
      if (anchor) requestJumpRef.current(anchor.at);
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
    window.addEventListener('scroll', scrolled, { passive: true });
    window.addEventListener('portfolio:chapter', chapter);
    window.addEventListener('hashchange', hash);
    window.addEventListener('popstate', history);
    document.addEventListener('visibilitychange', schedule);
    frame.addEventListener('about:resume', schedule);
    frame.addEventListener('wheel', wheel, { passive: false });
    frame.addEventListener('touchstart', touchStart, { passive: true });
    frame.addEventListener('touchmove', touchMove, { passive: false });
    frame.addEventListener('touchend', touchEnd);
    frame.addEventListener('touchcancel', touchEnd);
    frame.addEventListener('keydown', keyBook);
    frame.addEventListener('pointermove', pointerMove);
    frame.addEventListener('pointerleave', pointerLeave);
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav?.type !== 'back_forward') hash();
    cancelAnimationFrame(raf);
    paint(performance.now());

    return () => {
      live = false;
      gallery?.dispose();
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('scroll', scrolled);
      window.removeEventListener('portfolio:chapter', chapter);
      window.removeEventListener('hashchange', hash);
      window.removeEventListener('popstate', history);
      document.removeEventListener('visibilitychange', schedule);
      frame.removeEventListener('about:resume', schedule);
      frame.removeEventListener('wheel', wheel);
      frame.removeEventListener('touchstart', touchStart);
      frame.removeEventListener('touchmove', touchMove);
      frame.removeEventListener('touchend', touchEnd);
      frame.removeEventListener('touchcancel', touchEnd);
      frame.removeEventListener('keydown', keyBook);
      frame.removeEventListener('pointermove', pointerMove);
      frame.removeEventListener('pointerleave', pointerLeave);
      for (const [element, [style, inert]] of original) {
        if (style === null) element.removeAttribute('style');
        else element.setAttribute('style', style);
        element.toggleAttribute('inert', inert);
      }
      requestJumpRef.current = () => {};
      advanceBookRef.current = () => {};
    };
  }, [advanceBookRef, enhanced, frozen, requestJumpRef, root, stage]);
  return state;
}
