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

test('both hinges reverse and the fixed interior supports direct gallery navigation', async ({page}) => {
  await page.goto('/developer');
  await ready(page);
  await at(page, 0);
  expect(await angle(page, 'gate')).toBeCloseTo(0, 2);
  await at(page, 80);
  expect(await angle(page, 'gate')).toBeGreaterThan(.6);
  expect(await angle(page, 'gate')).toBeLessThan(1);
  await at(page, 150);
  expect(await angle(page, 'gate')).toBeCloseTo(1.58, 2);
  await at(page, timeline.house);
  expect(await angle(page, 'house')).toBeCloseTo(0, 2);
  await at(page, 829);
  expect(await angle(page, 'house')).toBeGreaterThan(.6);
  expect(await angle(page, 'house')).toBeLessThan(1.2);
  await at(page, timeline.threshold);
  expect(await angle(page, 'house')).toBeCloseTo(1.58, 2);
  await at(page, timeline.push + 2);
  const position = await world(page).getAttribute('data-camera-z');
  await at(page, timeline.interiorHold - 5);
  await expect(world(page)).toHaveAttribute('data-camera-z', position!);
  for (const d of [1290, 1230, 1020, 825, 620, 309, 75, 0]) await at(page, d);
  expect(await angle(page, 'gate')).toBeCloseTo(0, 2);
  await page.goto('/developer#technical-interests');
  await ready(page);
  await expect(page.locator('[data-technical-surface]')).not.toHaveAttribute('inert', '');
  await page.getByRole('button', {name:'AI applications', exact:true}).evaluate(el => el.focus({preventScroll:true}));
  await page.keyboard.press('Enter');
  const modal = page.getByRole('dialog', {name:'AI applications'});
  await expect(modal).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog', {name:'Retrieval'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Retrieval',exact:true})).toBeFocused();
  await expect(page.getByRole('heading',{name:'Retrieval',exact:true})).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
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
