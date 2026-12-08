export const clamp = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
export const wrap = (value: number, length: number) => length > 0 ? ((value % length) + length) % length : 0;
export const mix = (a: number, b: number, t: number) => a + (b - a) * clamp(t);
export function smooth(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}
export const interval = (distance: number, start: number, end: number) => smooth((distance - start) / (end - start));

// Distances in viewport heights. The scenery and its landmarks share world coordinates.
export const bookPosition = .94;
export const treePosition = 2.29;
export const bookArrival = 2.35;
export const treeArrival = 5.08;
export const depthStep = .76;
export const branchStem = 'M500 24 C477 59 526 80 500 126';
export const mobileStem = 'M500 24 C476 47 525 60 500 112';
export const desktopEnds = [125, 375, 625, 875].map(x => [x, 245] as const);
export const mobileEnds = [[250, 168], [750, 168], [250, 471], [750, 471]] as const;

export function geometry(entries = 9) {
  const school = 6.82, secondary = 14.12, intermediate = 20.12, btech = 26.89;
  const first = btech + .94;
  const last = first + Math.max(0, entries - 1) * depthStep;
  const finale = last + 1.25;
  return { school, secondary, intermediate, btech, first, last, finale, end: finale + 3.55 };
}

export function sample(distance: number, entries = 9) {
  const g = geometry(entries);
  const d = Math.max(0, Math.min(g.end, distance));
  const phase = d < g.school ? 'landscape' : d < g.secondary ? 'school'
    : d < g.intermediate ? 'secondary' : d < g.btech ? 'intermediate' : d < g.finale ? 'btech' : 'finale';
  const travel = mix(0, bookPosition, d / bookArrival) +
    (treePosition - bookPosition) * interval(d, bookArrival, treeArrival);
  const depth = Math.max(0, Math.min(entries - 1 + 1.22, (d - g.first) / depthStep));
  return {
    d, phase, travel, depth,
    schoolCover: interval(d, g.school - .88, g.school),
    secondaryCover: interval(d, g.secondary - .78, g.secondary),
    intermediateCover: interval(d, g.intermediate - .84, g.intermediate),
    btechCover: interval(d, g.btech - .95, g.btech),
    finaleMix: interval(d, g.finale - .47, g.finale),
    portrait: Math.max(0, Math.min(5, (d - g.school - .8) / 1.04)),
    secondary: interval(d, g.secondary + .22, g.intermediate - 1.34),
    intermediate: clamp((d - g.intermediate - .18) / (g.btech - g.intermediate - 2.34)),
    interExit: clamp((d - (g.btech - 1.82)) / .9),
    btechIntro: interval(d, g.btech + .035, g.btech + .48),
    btechPhoto: interval(d, g.btech + .49, g.btech + .79),
    btechExit: interval(d, g.last + .29, g.last + .92),
    finaleMascot: interval(d, g.finale + .05, g.finale + .48),
    finaleTitle: interval(d, g.finale + .46, g.finale + .84),
    finaleDot: interval(d, g.finale + .79, g.finale + 1.0),
    finaleDraw: interval(d, g.finale + 1.30, g.finale + 3.07),
  };
}

export function depthEnvelope(delta: number) {
  // The next plane enters from farther back. Retire the previous one while
  // there is still camera clearance, before it could fill the whole viewport.
  return interval(delta, -.64, -.33) * (1 - interval(delta, .47, .78));
}
export function depthLabelAlpha(depth: number, index: number) {
  const relative = depth - index;
  return interval(relative, -.35, -.12) * (1 - interval(relative, .27, .44));
}
export function portraitPair(value: number, count = 6) {
  const i = Math.max(0, Math.min(count - 1, Math.floor(value)));
  return { i, j: Math.min(count - 1, i + 1), t: smooth(value - i) };
}
export const tagline = (value: number) => clamp((value - .45) / .1);
export function trackFor(d: number, entries = 9) {
  const g = geometry(entries);
  return d < treeArrival - .49 ? 0 : d < g.secondary ? 1 : d < g.intermediate ? 2 : d < g.btech ? 3 : 4;
}
export function carouselOffset(index: number, position: number, count: number) {
  // A pair has one neighbor. Keeping it on a bounded rail avoids flipping sides mid-drag.
  if (count === 2) return index - clamp(position);
  return wrap(index - position + count / 2, count) - count / 2;
}
export const carouselScale = (offset: number) => 1 + .2 * (1 - clamp(Math.abs(offset)));
export function chapters(entries = 9) {
  const g = geometry(entries);
  return [
    {id:'childhood', label:'Childhood', at:bookArrival}, {id:'school', label:'School', at:treeArrival + .04},
    {id:'classes-04-07', label:'Classes 4–7', at:g.school+.8},
    {id:'classes-08-10', label:'Classes 8–10', at:g.secondary+.25},
    {id:'intermediate', label:'Intermediate', at:g.intermediate+.45},
    {id:'btech', label:'BTech', at:g.first},
    {id:'four-worlds', label:'Four Worlds', at:g.finale+3.35},
  ];
}

// Centreline of the exposed dirt in the supplied 2172 × 724 path panorama.
// Sampling uses the same origin, scale and alternating tile order as the CSS band.
const dirtCentre = [569, 569, 562, 554, 565, 578, 606, 601, 591, 577, 568, 577,
  584, 599, 613, 620, 610, 588, 577, 557, 544, 541, 540];
export function roadHeight(x: number, viewport: number, height: number, unit: number, travel: number) {
  const width = Math.max(1.75 * unit, 2.5 * height);
  const tile = (x + .25 * viewport + travel * unit) / Math.max(1, width - 1);
  const fraction = wrap(tile, 2);
  const position = (fraction > 1 ? 2 - fraction : fraction) * (dirtCentre.length - 1);
  const low = Math.floor(position);
  const y = mix(dirtCentre[low], dirtCentre[Math.min(low + 1, dirtCentre.length - 1)], position - low);
  return height * (.13 + .91 * y / 724);
}
