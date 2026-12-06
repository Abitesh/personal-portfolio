import { expect, test } from '@playwright/test';

test('editor links, placeholder footage, and accessible timeline are independent of WebGL', async ({ page }) => {
  await page.goto('/editor');
  await expect(page.getByRole('heading', { level: 1, name: 'Every frame tells a story.' })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Main monitor/ })).toHaveCount(0);
  const stage = page.locator('[data-edit-index]');
  // The first controller paint is emitted only after hydration and listener setup.
  // Exercise native same-document hash navigation, not a second goto racing Next.
  await expect(stage).toHaveAttribute('data-edit-phase', /.+/);
  await page.evaluate(() => { location.hash = 'showreel'; });
  await expect(page).toHaveURL(/#showreel$/);
  await expect(stage).toHaveAttribute('data-edit-index', '0');
  await expect(stage.getByRole('heading', { name: 'The First Cut' })).toBeVisible();
  const clip = stage.getByRole('button', { name: 'Edit 3: Beyond the Frame' });
  await clip.focus();
  await page.keyboard.press('Enter');
  await expect(stage).toHaveAttribute('data-edit-index', '2');
  await expect(stage).toHaveAttribute('data-edit-settled', 'true');
  await expect(stage.getByRole('heading', { name: 'Beyond the Frame' })).toBeVisible();
  await expect(stage.locator('video')).toHaveCount(1);
  await expect(page).toHaveURL(/#showreel$/);
  await page.reload();
  await expect(page).toHaveURL(/#showreel$/);
  await expect(stage).toHaveAttribute('data-edit-index', '0');
  await expect(stage.getByRole('heading', { name: 'The First Cut' })).toBeVisible();
});

test('twelve court zones support keyboard and touch without WebGL', async ({ page }, info) => {
  await page.goto('/volleyball#positions');
  await page.getByRole('button', { name: 'Skip to court' }).click();
  const court = page.getByRole('group', { name: 'Twelve selectable court positions' });
  await expect(court.getByRole('button')).toHaveCount(12);
  await expect(court.getByRole('button', { name: 'Team A, position 1' })).toHaveAttribute('aria-pressed','true');
  for (const team of ['A','B']) for (let zone=1;zone<=6;zone++) {
    const marker = court.getByRole('button', { name: `Team ${team}, position ${zone}` });
    if (info.project.use.hasTouch) await marker.tap();
    else { await marker.focus(); await page.keyboard.press('Enter'); }
    await expect(marker).toHaveAttribute('aria-pressed','true');
    await expect(court.locator('[aria-pressed=true]')).toHaveCount(1);
    await expect(court.locator('[data-ball-team]')).toHaveAttribute('data-ball-team',team);
    await expect(page.locator('[data-player-profile]')).toHaveAttribute('data-player-profile',`${team}${zone}`);
    await expect(page.locator('[data-stats-for]')).toHaveAttribute('data-stats-for',`${team}${zone}`);
  }
  await expect(page.locator('canvas')).toHaveCount(0);
});

test('studio monitor opens the editing journey in the real scene and Volleyball has no 3D ball', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/editor');
  const canvas = page.locator('[data-day5-scene=ready] canvas');
  await expect(canvas).toBeVisible({ timeout: 30_000 });
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error('Studio did not render.');
  await page.mouse.click(bounds.x + .35 * bounds.width, bounds.y + .34 * bounds.height);
  await expect(page).toHaveURL(/#editing-journey$/);
  await page.goto('/volleyball');
  await expect(page.getByRole('heading', {level:1,name:'VOLLEYBALL'})).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.getByRole('button', { name:'Turn ball' })).toHaveCount(0);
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
  await expect(page.getByRole('link', { name: /Timeline monitor/ })).toHaveCount(0);
  await page.goto('/editor#editing-journey');
  await expect(page.getByRole('group', { name: 'Editing journey timeline' })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Portfolio footer worlds' }).getByRole('link', { name: 'Volleyball Player' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'VOLLEYBALL' })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.goto('/volleyball#positions');
  await page.getByRole('button', {name:'Skip to court'}).click();
  await expect(page.getByRole('group',{name:'Twelve selectable court positions'})).toBeVisible();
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
