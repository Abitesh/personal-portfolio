import { test, expect, type Page } from '@playwright/test';
import { timeline } from '../src/components/developer/developer-motion';

test.skip(!process.env.DAY3_CINEMATIC_URL, 'Requires the validated private spatial pack and local server.');
test.use({reducedMotion:'no-preference'});
test.setTimeout(120_000);
const world = (page: Page) => page.locator('[data-developer-world]');
async function ready(page: Page) {
  await expect(world(page)).toHaveAttribute('data-developer-ready','true',{timeout:45_000});
}
async function at(page: Page, distance: number) {
  await world(page).evaluate((el, n) => scrollTo({
    top: scrollY + el.getBoundingClientRect().top + el.querySelector('canvas')!.clientHeight * n / 100,
    behavior: 'instant',
  }), distance);
  await expect.poll(async () => Number(await world(page).getAttribute('data-developer-distance')))
    .toBeCloseTo(distance, 0);
}
async function angle(page: Page, kind: 'gate' | 'house') {
  return Number(await world(page).getAttribute(`data-${kind}-angle`));
}

test('Oikawa approach, two lanterns and the closed room hold on both scroll directions', async ({page}) => {
  const localArt = new Set<string>();
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.port==='3310' && response.ok() && url.pathname.startsWith('/developer/')) {
      localArt.add(url.pathname.split('/').at(-1)!);
    }
  });
  await page.goto('/developer');
  await ready(page);
  for (const asset of ['genkan-plate','getabako','bonsai','paper-lantern','slippers-sage','slippers-ash','slippers-clay']) {
    expect(localArt.has(asset+'.webp')).toBe(true);
  }
  await at(page, 0);
  expect(await angle(page, 'gate')).toBeCloseTo(0, 2);
  await at(page, 80);
  expect(await angle(page, 'gate')).toBeGreaterThan(.6);
  expect(await angle(page, 'gate')).toBeLessThan(1);
  await at(page, 150);
  expect(await angle(page, 'gate')).toBeCloseTo(1.58, 2);
  await at(page,timeline.garden);
  await expect(world(page)).toHaveAttribute('data-lantern-count','2');
  const gardenZ = Number(await world(page).getAttribute('data-camera-z'));
  await at(page,timeline.gardenNear);
  expect(Number(await world(page).getAttribute('data-camera-z'))).toBeGreaterThan(gardenZ+1.5);
  const circles=page.locator('[data-project-circle]');
  await expect(circles.first()).toBeHidden();
  await at(page,timeline.projects+20);
  await expect(circles).toHaveCount(6);
  for (const label of await circles.locator('span[aria-hidden]').all()) {
    const box=await label.boundingBox();
    if(box) {expect(box.x).toBeGreaterThanOrEqual(-1);expect(box.x+box.width).toBeLessThanOrEqual(page.viewportSize()!.width+1);}
  }
  await at(page, timeline.house);
  expect(await angle(page, 'house')).toBeCloseTo(0, 2);
  await at(page, 829);
  expect(await angle(page, 'house')).toBeGreaterThan(.6);
  expect(await angle(page, 'house')).toBeLessThan(1.2);
  await at(page, timeline.threshold);
  expect(await angle(page, 'house')).toBeCloseTo(1.58, 2);
  for(const distance of [890,901,915,936,945,936,915,901,890]) {
    await at(page,distance);
    await expect(world(page)).toHaveAttribute('data-house-facade','true');
    await expect(world(page)).toHaveAttribute('data-house-room','true');
  }
  await at(page,timeline.interior+1);
  const height = Number(await world(page).getAttribute('data-hachiman-height'));
  expect(height).toBeGreaterThan(.57);
  expect(height).toBeLessThan(.75);
  await at(page, timeline.push + 2);
  const position = await world(page).getAttribute('data-camera-z');
  await at(page, timeline.interiorHold - 5);
  await expect(world(page)).toHaveAttribute('data-camera-z', position!);
  expect(Number(await world(page).getAttribute('data-hachiman-foot'))).toBeLessThan(1);
  for (const d of [1290, 1230, 1020, 825, 620, 309, 75, 0]) await at(page, d);
  expect(await angle(page, 'gate')).toBeCloseTo(0, 2);
});

test('Dock selection changes centre text only and magnification leaves resting rotation fixed', async ({page},info) => {
  await page.goto('/developer#technical-interests');
  await ready(page);
  await expect(page.locator('[data-technical-surface]')).not.toHaveAttribute('inert', '');
  const cards=page.locator('[data-interest-card]');
  await expect(cards).toHaveCount(10);
  await expect(cards.last()).toHaveAttribute('data-dock-rotation','324.00');
  const positions = await cards.evaluateAll(elements => elements.map(el => {
    const card = el as HTMLButtonElement;
    return {x:Number(card.dataset.dockX),y:Number(card.dataset.dockY),title:card.ariaLabel};
  }));
  expect(new Set(positions.map(item=>item.title)).size).toBe(10);
  const radius=Math.abs(positions[0].y);
  for (const point of positions) expect(Math.hypot(point.x,point.y)).toBeCloseTo(radius,2);
  const initial = await cards.nth(1).getAttribute('data-dock-rotation');
  if(!info.project.use.hasTouch) {
    const box=(await cards.nth(1).boundingBox())!;
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    const scales = () => cards.evaluateAll(items => items.map(el => (el as HTMLElement).dataset.dockScale));
    await expect.poll(scales).toEqual(['1.150','1.350','1.150','1.050','1.000','1.000','1.000','1.000','1.000','1.050']);
    await expect(cards.nth(1)).toHaveAttribute('data-dock-rotation',initial!);
    await page.mouse.move(page.viewportSize()!.width/2,page.viewportSize()!.height/2);
    await expect.poll(scales).toEqual(Array(10).fill('1.000'));
  }
  if(info.project.use.hasTouch) await cards.nth(1).tap();
  else {
    await page.getByRole('button', {name:'Backend Engineering', exact:true}).evaluate(el => el.focus({preventScroll:true}));
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-interest-copy]').getByRole('heading',{name:'Backend Engineering'})).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-interest-copy]').getByRole('heading',{name:'Backend Engineering'})).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button',{name:'Large Language Models',exact:true})).toBeFocused();
  }
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'Large Language Models',exact:true})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});

test('curved cover and clockwise reveal reverse through the same scroll positions', async ({page}) => {
  await page.goto('/developer#technical-interests');
  await ready(page);
  const cards = page.locator('[data-interest-card]');
  const cover = page.locator('[data-technical-surface]');
  const midway = (timeline.interiorHold+timeline.technical)/2;
  async function pose() {
    return cover.evaluate(el => ({
      cover: Number((el as HTMLElement).dataset.cover),
      curve: parseFloat((el as HTMLElement).style.getPropertyValue('--cover-curve')),
      camera: Number(el.closest('[data-developer-world]')?.getAttribute('data-camera-z')),
    }));
  }
  await at(page,midway);
  const reverse = await pose();
  expect(reverse.cover).toBeCloseTo(.5,1);
  expect(reverse.curve).toBeCloseTo(7.5,2);
  await at(page,timeline.interiorHold-2);
  await expect(cover).toHaveAttribute('data-cover','0.0000');
  await at(page,midway);
  const forward = await pose();
  expect(Math.abs(forward.cover-reverse.cover)).toBeLessThan(.02);
  expect(forward.curve).toBeCloseTo(reverse.curve,2);
  expect(forward.camera).toEqual(reverse.camera);
  await at(page,timeline.technical+42);
  await expect(cover).toHaveAttribute('data-cover','1.0000');
  await expect(cover).toHaveAttribute('inert','');
  const arrivals = () => cards.evaluateAll(items=>items.map(el=>Number((el as HTMLElement).style.getPropertyValue('--arrival'))));
  const partial = await arrivals();
  expect(partial[0]).toBe(1);
  expect(partial[3]).toBeGreaterThan(partial[4]);
  expect(partial[9]).toBe(0);
  await at(page,timeline.galleryReady+5);
  await expect(cover).not.toHaveAttribute('inert','');
  expect(await arrivals()).toEqual(Array(10).fill(1));
  await at(page,timeline.end-2);
  expect(await arrivals()).toEqual(Array(10).fill(1));
  await at(page,timeline.technical+42);
  expect((await arrivals())[4]).toBeCloseTo(partial[4],1);
});

test('reduced motion offers a static selectable compact gallery on a narrow viewport', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:320,height:620});
  await page.goto('/developer#technical-interests');
  const gallery = page.locator('[data-static-gallery]');
  await expect(gallery).toHaveAttribute('data-gallery-compact','true');
  await expect(gallery.getByRole('heading',{name:'Technical Interests'})).toBeVisible();
  await gallery.getByRole('button',{name:'Database Engineering'}).click();
  await expect(gallery.getByRole('heading',{name:'Database Engineering'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});

test('six project controls restore scroll and focus after rapid close cycles', async ({page}, info) => {
  await page.goto('/developer#sneak-peek');
  await ready(page);
  await at(page, timeline.projects + 25);
  const buttons = page.locator('[data-project-circle]');
  await expect(buttons).toHaveCount(6);
  for (let i = 0; i < 6; i++) {
    const button = buttons.nth(i);
    await expect(button).toBeEnabled();
    const scroll = await page.evaluate(() => scrollY);
    const stage = page.locator('[data-developer-stage] canvas');
    const stageY = (await stage.boundingBox())!.y;
    await button.evaluate(element => element.focus({preventScroll:true}));
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('data-side', i % 2 ? 'right' : 'left');
    expect((await stage.boundingBox())!.y).toBeCloseTo(stageY, 0);
    const media = dialog.locator('figure').first();
    if (!info.project.use.hasTouch) {
      await media.evaluate(async element => {
        await Promise.all(element.getAnimations().map(animation => animation.finished));
      });
      const rect = (await media.boundingBox())!;
      const width = page.viewportSize()!.width;
      expect(rect.width).toBeCloseTo(width * .4, 0);
      expect(i % 2 ? rect.x + rect.width : rect.x).toBeCloseTo(i % 2 ? width : 0, 0);
      if (i < 2) {
        const neighbor = dialog.locator('figure').nth(1);
        const other = (await neighbor.boundingBox())!;
        await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
        await expect.poll(async () => (await media.boundingBox())!.width).toBeCloseTo(rect.width * 1.065, 0);
        const enlarged = (await media.boundingBox())!;
        expect(i % 2 ? enlarged.x + enlarged.width : enlarged.x).toBeCloseTo(i % 2 ? width : 0, 0);
        expect((await neighbor.boundingBox())!.width).toBeCloseTo(other.width, 0);
        await page.mouse.move(width / 2, page.viewportSize()!.height - 5);
        await expect.poll(async () => (await media.boundingBox())!.width).toBeCloseTo(rect.width, 0);
      }
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(scroll);
    await expect(button).toBeFocused();
  }
  await at(page, timeline.projectsGone + 30);
  await expect(buttons.first()).toBeHidden();
});

test('no WebGL context leaves the semantic project and direct technical route available', async ({page}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof original>) {
      if (String(args[0]).startsWith('webgl')) return null;
      return Reflect.apply(original, this, args);
    } as typeof original;
  });
  await page.goto('/developer#linkship');
  await expect(page.locator('[data-developer-fallback]')).toBeVisible({timeout:45_000});
  await expect(page.locator('#linkship')).toHaveAttribute('open','');
  await expect(page.locator('#linkship').getByRole('link',{name:/public repository/})).toBeVisible();
  await expect(page.locator('#technical-interests').getByRole('heading')).toBeVisible();
});
