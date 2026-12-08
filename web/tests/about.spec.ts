import { test, expect, type Page } from '@playwright/test';
import { chapters, geometry, bookArrival, depthStep } from '../src/components/about/about-motion';

const world = (page: Page) => page.locator('[data-about-world]');
const scene = (page: Page, name: string) => page.locator(`[data-about-scene="${name}"]`);
const g = geometry();

async function bookWheel(page: Page, delta: number, tail = false) {
  await page.locator('[data-about-stage]').dispatchEvent('wheel', {
    deltaY:delta, bubbles:true, cancelable:true,
  });
  if (!tail) return;
  for (const impulse of [36, 24, 15, 9, 4, 2]) {
    await page.waitForTimeout(24);
    await page.locator('[data-about-stage]').dispatchEvent('wheel', {
      deltaY:Math.sign(delta) * impulse, bubbles:true, cancelable:true,
    });
  }
}

async function at(page: Page, distance: number) {
  await page.evaluate(d => {
    const root = document.querySelector<HTMLElement>('[data-about-world]')!;
    const stage = root.querySelector<HTMLElement>('[data-about-stage]')!;
    window.scrollTo({top: scrollY + root.getBoundingClientRect().top + d * stage.clientHeight, behavior:'instant'});
  }, distance);
  await expect.poll(async () => Math.abs(Number(await world(page).getAttribute('data-about-distance'))-distance)).toBeLessThan(.017);
}

test('book arrival, timed opening, both turn directions and the exact roadside return', async ({page, isMobile}, info) => {
  test.setTimeout(45_000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/about');
  await expect(world(page)).toHaveAttribute('data-about-enhanced','true');
  if (!isMobile) {
    const guide = page.locator('[data-land-guide] [data-about-mascot]');
    await expect(guide).toHaveCSS('opacity','1');
    await page.screenshot({path:info.outputPath('01-white-totoro.jpg')});
  }
  const album = page.locator('[data-spread]');
  const spread = page.locator('[data-book-spread]');
  await at(page, 1.8);
  const scale = await album.getAttribute('data-book-scale');
  await at(page, bookArrival - .07);
  if (!isMobile) {
    await page.mouse.move(600, 460);
    await page.mouse.wheel(0, 220);
    await expect.poll(async () => Math.abs(Number(await world(page).getAttribute('data-about-distance'))-bookArrival)).toBeLessThan(.003);
  } else await at(page, bookArrival);
  await expect(album).toHaveAttribute('data-hinge','0.0000');
  await expect(album).toHaveAttribute('data-book-scale',scale!);
  await expect(spread).toHaveCSS('visibility','hidden');
  const parked = await page.evaluate(()=>scrollY);
  await page.waitForTimeout(180);
  if (isMobile) {
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:157,y:625}]});
    for (const y of [602,580,550,520]) {
      await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:157,y}]});
      await page.waitForTimeout(30);
    }
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await session.detach();
  } else await bookWheel(page, 96, true);
  await expect(album).toHaveAttribute('data-about-book-phase','opening');
  await expect(album).toHaveAttribute('data-hinge','1.0000',{timeout:1600});
  await expect(album).toHaveAttribute('data-book-scale',scale!);
  await expect(album).toHaveAttribute('data-about-book-phase','read');
  await expect(spread.locator('[data-memory-row]')).toHaveCount(6);
  const road = await world(page).getAttribute('data-about-travel');
  if (isMobile) await page.screenshot({path:info.outputPath('mobile-book.jpg')});
  expect(await page.evaluate(()=>scrollY)).toBe(parked);

  await bookWheel(page, 84, true);
  const leaf = page.locator('[data-turning-leaf]');
  await expect(leaf).toHaveCount(1);
  await expect(leaf.locator('[data-memory-page]')).toHaveCount(6);
  await expect(album).toHaveAttribute('data-about-book-phase','read');
  await expect(spread.locator('[data-memory-page]').first()).toHaveAttribute('data-memory-page','3');
  await page.getByRole('button',{name:'Previous',exact:false}).click();
  await expect(leaf).toHaveCount(1);
  await expect(album).toHaveAttribute('data-about-book-phase','read');
  await expect(album).toHaveAttribute('data-spread','1');
  for (const number of ['2','3']) {
    await page.getByRole('button',{name:'Next →',exact:true}).click();
    await expect(album).toHaveAttribute('data-about-book-phase','turning');
    await expect(album).toHaveAttribute('data-about-book-phase','read');
    await expect(album).toHaveAttribute('data-spread',number);
  }
  await page.getByRole('button',{name:'Close book',exact:true}).click();
  await expect(album).toHaveAttribute('data-about-book-phase','road');
  await expect(album).toHaveAttribute('data-book-scale',scale!);
  await expect(album).toHaveAttribute('data-hinge','0.0000');
  expect(await world(page).getAttribute('data-about-travel')).toBe(road);
  expect(await page.evaluate(()=>scrollY)).toBe(parked);
  // Re-enter from the Memory Tree side to the last spread.
  await bookWheel(page,-99);
  await expect(album).toHaveAttribute('data-about-book-phase','read');
  await expect(album).toHaveAttribute('data-spread','3');
});

test('three independent class collections circle, drag and restore the tree', async ({page,isMobile}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/about#school');
  await expect.poll(async () => Math.abs(Number(await world(page).getAttribute('data-about-distance')) - chapters()[1].at)).toBeLessThan(.017);
  const treeY = await page.evaluate(()=>scrollY);
  for (const number of [1,2,3]) {
    const cover = page.getByRole('button',{name:`Open Class ${number} collection`});
    await cover.click();
    const viewer = page.getByRole('dialog',{name:`Class ${number} photograph collection`});
    await expect(viewer).toBeVisible();
    await expect(viewer.locator('[data-index]')).toHaveCount(5);
    await expect(viewer.locator('[aria-current=true]')).toHaveAttribute('data-scale','1.200');
    await viewer.getByRole('button',{name:'Previous photograph'}).click();
    await expect(viewer.locator('[aria-current=true]')).toHaveAttribute('data-index','4');
    await viewer.getByRole('button',{name:'Next photograph'}).click();
    await expect(viewer.locator('[aria-current=true]')).toHaveAttribute('data-index','0');
    if (!isMobile && number === 2) {
      const active = await viewer.locator('[aria-current=true]').boundingBox();
      if (!active) throw new Error('Active photograph has no bounds');
      const x = active.x + active.width * .7, y = active.y + active.height * .53;
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(x - 330,y,{steps:9});
      await page.mouse.up();
      await expect(viewer.locator('[aria-current=true]')).not.toHaveAttribute('data-index','0');
    }
    await page.keyboard.press('Escape');
    await expect(viewer).toHaveCount(0);
    await expect(cover).toBeFocused();
    expect(await page.evaluate(()=>scrollY)).toBe(treeY);
  }
});

test('overlapping chapter covers, isolated BTech arrival and connected finale in both directions', async ({page,isMobile}, info) => {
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
  await at(page, g.btech + .34);
  await expect(page.locator('[data-depth-plane]:visible')).toHaveCount(0);
  await at(page, g.btech + .60);
  await expect(page.locator('[data-depth-plane]:visible')).toHaveCount(1);
  await page.waitForTimeout(750);
  await expect(page.locator('[data-depth-plane]:visible')).toHaveCount(1);
  expect(Number(await page.locator('[data-depth-plane="0"]').evaluate(el => getComputedStyle(el).opacity))).toBeGreaterThan(.98);
  await at(page, g.first);
  await expect(page.getByRole('img',{name:'Semester 01 — cover pending'})).toBeVisible();
  if (isMobile) await page.screenshot({path:info.outputPath('mobile-btech.jpg')});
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
  const measureBranches = () => svg.evaluate((element: SVGSVGElement) => {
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
  if (isMobile) await page.screenshot({path:info.outputPath('mobile-finale.jpg')});
  const geometry = await measureBranches();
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
  const viewport = page.viewportSize();
  if (viewport) {
    await page.setViewportSize({width:viewport.width - 24,height:viewport.height - 38});
    await at(page,g.end-.1);
    await expect.poll(async () =>
      Math.max(...(await measureBranches()).map(({x,y}) => Math.max(x,y))),
    ).toBeLessThan(3);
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
