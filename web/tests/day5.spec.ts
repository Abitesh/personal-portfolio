import { expect, test } from '@playwright/test';

test('editor links, pending reel, and accessible timeline are independent of WebGL', async ({ page }) => {
  await page.goto('/editor');
  await expect(page.getByRole('heading', { level: 1, name: 'Every frame tells a story.' })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.getByRole('link', { name: /Main monitor/ }).click();
  await expect(page).toHaveURL(/#showreel$/);
  await expect(page.getByText('Awaiting approved footage')).toBeVisible();
  await expect(page.locator('video')).toHaveCount(0);
  const slider = page.getByRole('slider', { name: 'Move playhead' });
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Cut');
  await page.getByRole('button', { name: 'Motion pass' }).click();
  await expect(slider).toHaveAttribute('aria-valuetext', 'Animate');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'The reel.' })).toBeVisible();
});

test('court roles, libero replacement, and enlargement support keyboard and touch', async ({ page }, info) => {
  await page.goto('/volleyball');
  const court = page.getByRole('group', { name: 'Six active positions' });
  await expect(court.getByRole('button')).toHaveCount(6);
  await expect(court.getByRole('button', { name: /Outside Hitter/ })).toHaveCount(2);
  await expect(court.getByRole('button', { name: /Middle Blocker/ })).toHaveCount(2);
  await court.getByRole('button', { name: 'Zone 5, Setter' }).click();
  await expect(page.getByRole('heading', { name: 'Setter', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Libero replacement' }).click();
  await expect(court.getByRole('button')).toHaveCount(6);
  await expect(court.getByRole('button', { name: 'Zone 6, Libero' })).toBeVisible();
  await expect(court.getByRole('button', { name: /Middle Blocker/ })).toHaveCount(1);
  await page.getByRole('button', { name: 'Libero replacement' }).click();
  await expect(court.getByRole('button', { name: 'Zone 6, Middle Blocker' })).toBeVisible();

  const trigger = page.getByRole('button', { name: 'Inspect The playing surface' });
  if (info.project.use.hasTouch) await trigger.tap();
  else { await trigger.focus(); await page.keyboard.press('Enter'); }
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  if (info.project.use.hasTouch) {
    const artwork = await dialog.locator('[aria-hidden=true]').first().boundingBox();
    if (!artwork) throw new Error('Gallery artwork did not load.');
    const gesture = await page.context().newCDPSession(page);
    const y = artwork.y + artwork.height / 2;
    await gesture.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: artwork.x + artwork.width * .8, y }] });
    await gesture.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: artwork.x + artwork.width * .2, y }] });
    await gesture.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await gesture.detach();
  } else await page.keyboard.press('ArrowRight');
  await expect(dialog.getByRole('heading', { name: 'Approach to the pin' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('studio monitor opens the reel and court ball turns in the real scenes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/editor');
  const canvas = page.locator('[data-day5-scene=ready] canvas');
  await expect(canvas).toBeVisible({ timeout: 30_000 });
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error('Studio did not render.');
  await page.mouse.click(bounds.x + .35 * bounds.width, bounds.y + .34 * bounds.height);
  await expect(page).toHaveURL(/#showreel$/);
  await page.goto('/volleyball');
  await expect(canvas).toBeVisible({ timeout: 30_000 });
  const button = page.getByRole('button', { name: 'Turn ball' });
  await expect(button).toBeVisible();
  const host = page.locator('[data-day5-scene=ready]');
  await canvas.scrollIntoViewIfNeeded();
  await expect(host).toHaveAttribute('data-scene-entrance', '1.0000', { timeout: 15_000 });
  await expect(host).toHaveAttribute('data-ball-angle', '0.0000');
  const before = await canvas.screenshot();
  await button.click();
  // Assert a completed *rendered* turn as well as the original visual comparison.
  await expect(host).toHaveAttribute('data-ball-target', '0.5500', { timeout: 15_000 });
  await expect(host).toHaveAttribute('data-ball-angle', '0.5500', { timeout: 15_000 });
  await canvas.scrollIntoViewIfNeeded();
  await expect.poll(async () => (await canvas.screenshot()).equals(before), { timeout: 15_000 }).toBe(false);
  expect(errors).toEqual([]);
});

test('failed canvas leaves both new worlds and recruiter content reachable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
      if (String(args[0]).startsWith('webgl')) return null;
      return Reflect.apply(getContext, this, args);
    } as typeof getContext;
  });
  await page.goto('/editor');
  await expect(page.getByRole('link', { name: /Timeline monitor/ })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Portfolio footer worlds' }).getByRole('link', { name: 'Volleyball Player' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Beyond the net.' })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Explore the positions/ })).toBeVisible();
  for (const route of ['about','resume','contact']) {
    await page.goto('/' + route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
  }
  await expect(page.locator('form')).toHaveCount(0);
  await expect(page.getByRole('link', {name: /GitHub/}).first()).toHaveAttribute('href', 'https://github.com/Abitesh');
  await page.goto('/resume');
  await expect(page.getByRole('button', { name: 'Print resume' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Download resume PDF/ })).toHaveCount(0);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Selected projects' })).toBeVisible();
});
