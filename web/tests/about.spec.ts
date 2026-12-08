import { test, expect, type Page } from '@playwright/test';
import { chapters, geometry, bookReturn, spreadStops, depthStep } from '../src/components/about/about-motion';

const world = (page: Page) => page.locator('[data-about-world]');
const scene = (page: Page, name: string) => page.locator(`[data-about-scene="${name}"]`);
const g = geometry();

async function at(page: Page, distance: number) {
  await page.evaluate(d => {
    const root = document.querySelector<HTMLElement>('[data-about-world]')!;
    const stage = root.querySelector<HTMLElement>('[data-about-stage]')!;
    window.scrollTo({top: scrollY + root.getBoundingClientRect().top + d * stage.clientHeight, behavior:'instant'});
  }, distance);
  await expect.poll(async () => Math.abs(Number(await world(page).getAttribute('data-about-distance'))-distance)).toBeLessThan(.017);
}

test('the scrapbook opens while stationary, turns each bound leaf and returns to the same road', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/about');
  await expect(world(page)).toHaveAttribute('data-about-enhanced','true');
  const album = page.locator('[data-spread]');
  await at(page, 2.30);
  await expect(album).toHaveAttribute('data-hinge','0.0000');
  await expect(album.locator('[data-book-spread]')).toHaveCSS('visibility','hidden');
  await at(page, spreadStops[0]);
  await expect(album).toHaveAttribute('data-book-open','true');
  await expect(album.locator('[data-book-spread]')).toHaveCSS('visibility','visible');
  const road = await world(page).getAttribute('data-about-travel');
  const spread = page.locator('[data-book-spread]');
  await expect(spread.locator('[data-memory-row]')).toHaveCount(6);
  await at(page, 3.7);
  const leaf = page.locator('[data-turning-leaf]');
  await expect(leaf).toHaveCount(1);
  await expect(leaf.locator('[data-memory-page]')).toHaveCount(6);
  await at(page, spreadStops[1]);
  expect(await spread.locator('[data-memory-page]').evaluateAll(els => els.map(el => el.getAttribute('data-memory-page')))).toEqual(['3','4']);
  await at(page, 5.06);
  await expect(page.locator('[data-turning-leaf]')).toHaveCount(1);
  await at(page, spreadStops[2]);
  expect(await spread.locator('[data-memory-page]').evaluateAll(els => els.map(el => el.getAttribute('data-memory-page')))).toEqual(['5','6']);
  await at(page, spreadStops[1]);
  await expect(album).toHaveAttribute('data-spread','2');
  await at(page, bookReturn);
  await expect(album).toHaveAttribute('data-book-open','false');
  expect(await world(page).getAttribute('data-about-travel')).toBe(road);
  await expect(page.locator('[data-memory-door]')).toHaveCount(0);
  await at(page, chapters()[1].at);
  const tree = page.getByRole('button',{name:'View Class 2 photograph'});
  const treeY = await page.evaluate(()=>scrollY);
  await tree.click();
  const viewer = page.getByRole('dialog');
  await expect(viewer).toBeVisible();
  await expect(viewer.getByRole('button',{name:'Next photograph'})).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);
  await expect(tree).toBeFocused();
  expect(await page.evaluate(()=>scrollY)).toBe(treeY);
});

test('overlapping chapter covers, isolated BTech arrival and connected finale in both directions', async ({page}) => {
  test.setTimeout(90_000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/about#btech');
  await expect(world(page)).toHaveAttribute('data-about-phase','btech');
  for (const [name, from, atDistance] of [
    ['school','landscape',g.school],['secondary','school',g.secondary],
    ['intermediate','secondary',g.intermediate],['btech','intermediate',g.btech],
  ] as const) {
    await at(page, atDistance - .35);
    await expect(scene(page,from)).toBeVisible();
    await expect(scene(page,name)).toBeVisible();
    await at(page, atDistance + .11);
    await expect(scene(page,name)).toBeVisible();
    await at(page, atDistance - .35);
    await expect(scene(page,from)).toBeVisible();
  }
  await at(page, g.btech + .57);
  await expect(page.locator('[data-depth-plane]:visible')).toHaveCount(0);
  await at(page, g.btech + .68);
  await expect(page.locator('[data-depth-plane]:visible')).toHaveCount(1);
  await page.waitForTimeout(750);
  await expect(page.locator('[data-depth-plane]:visible')).toHaveCount(1);
  expect(Number(await page.locator('[data-depth-plane="0"]').evaluate(el => getComputedStyle(el).opacity))).toBeGreaterThan(.98);
  await at(page, g.first);
  await expect(page.getByRole('img',{name:'Semester 01 — cover pending'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Next BTech entry'})).toHaveCount(0);
  await scene(page,'btech').focus();
  await page.keyboard.press('ArrowRight');
  await expect(world(page)).toHaveAttribute('data-about-active-depth','2');
  await expect.poll(async () => Math.abs(Number(await world(page).getAttribute('data-about-distance')) - g.first - depthStep)).toBeLessThan(.01);
  await at(page,g.last);
  await expect(world(page)).toHaveAttribute('data-about-active-depth','9');
  await expect(page.getByRole('button',{name:/Open Semester 05 collection/})).toHaveCount(0);
  await at(page,g.finale-.45);
  await expect(page.locator('[data-depth-plane]:visible')).toHaveCount(0);
  await expect(scene(page,'btech')).toBeVisible();
  await expect(scene(page,'finale')).toBeVisible();
  await at(page,g.finale+1.09);
  const svg = page.locator('svg[data-branch-mobile]:visible,svg[data-branch-desktop]:visible');
  await expect(svg.locator('[data-finale-dot]')).toHaveCSS('opacity','1');
  await expect(svg.locator('[data-branch-line=stem]')).toHaveCSS('opacity','0');
  await at(page,g.end-.1);
  const geometry = await svg.evaluate((element: SVGSVGElement) => {
    const stem = element.querySelector<SVGPathElement>('[data-branch-line=stem]')!;
    const paths = Array.from(element.querySelectorAll<SVGPathElement>('[data-branch-line]:not([data-branch-line=stem])'));
    const joint = stem.getPointAtLength(stem.getTotalLength());
    return paths.map((path,index) => {
      const start = path.getPointAtLength(0), end = path.getPointAtLength(path.getTotalLength());
      const p = new DOMPoint(end.x,end.y).matrixTransform(element.getScreenCTM()!);
      const poster = document.querySelector(`[data-poster-slot="${index}"]`)!.getBoundingClientRect();
      return {joint:Math.hypot(start.x-joint.x,start.y-joint.y), x:Math.abs(p.x-(poster.left+poster.width/2)), y:Math.abs(p.y-poster.top)};
    });
  });
  expect(geometry).toHaveLength(4);
  for (const path of geometry) {
    expect(path.joint).toBeLessThan(.01);
    expect(path.x).toBeLessThan(3);
    expect(path.y).toBeLessThan(3);
  }
  if (!page.viewportSize() || page.viewportSize()!.width > 700) {
    const poster = page.locator('[data-identity-poster="0"]');
    const curve = svg.locator('[data-branch-line="0"]');
    const anchored = await curve.getAttribute('d');
    await poster.hover();
    await expect(curve).toHaveAttribute('d',anchored!);
    expect(await poster.evaluate(el=>getComputedStyle(el).transformOrigin.endsWith(' 0px'))).toBe(true);
  }
  await at(page,g.finale+1.09);
  await expect(svg.locator('[data-branch-line=stem]')).toHaveCSS('opacity','0');
});

test('direct anchors and narrow reduced-motion content retain the full scrapbook', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:320,height:620});
  await page.goto('/about#btech');
  await expect(world(page)).toHaveAttribute('data-about-enhanced','false');
  await expect(page.getByRole('heading',{name:'Semester 05',exact:true})).toBeVisible();
  await expect(page.locator('#childhood [data-memory-page]')).toHaveCount(6);
  await expect(page.locator('#childhood [data-memory-row]')).toHaveCount(18);
  for (const [width,height] of [[320,568],[390,844],[320,620]]) {
    await page.setViewportSize({width,height});
    await expect.poll(() => page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    const bounds = await page.locator('[data-memory-tree]').evaluate(el => {
      const tree = el.getBoundingClientRect();
      const card = el.querySelector('button')!.parentElement!.getBoundingClientRect();
      return {left:card.left-tree.left,right:tree.right-card.right};
    });
    expect(bounds.left).toBeGreaterThanOrEqual(-.5);
    expect(bounds.right).toBeGreaterThanOrEqual(-.5);
  }
  const menu = page.getByRole('navigation',{name:'Main navigation'});
  await menu.getByRole('button',{name:'Open navigation'}).click();
  await expect(menu.locator('#site-menu a[href="/about"]')).toHaveCount(0);
});

test('the chapter posters and About Me use the shared animated route entry', async ({page, isMobile}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  for (const slug of ['editor','designer','developer','volleyball']) {
    await page.goto('/about#four-worlds');
    const poster = page.locator(`[data-identity-poster][href="/${slug}"]`);
    await expect(poster).toHaveCSS('opacity','1');
    const transition = page.locator('[data-world-transition]');
    await expect(transition).toHaveAttribute('data-ready','true');
    if (isMobile) await poster.tap();
    else await poster.click();
    await expect(transition).toHaveAttribute('data-world', slug);
    await expect(page).toHaveURL(new RegExp(`/${slug}$`));
    const nav = page.getByRole('navigation',{name:'Main navigation'});
    await nav.getByRole('button',{name:'Open navigation'}).click();
    const about = nav.locator('#site-menu').getByRole('link').last();
    if (isMobile) await about.tap();
    else await about.click();
    await expect(transition).toHaveAttribute('data-world','about');
    await expect(page).toHaveURL(/\/about$/);
  }
});
