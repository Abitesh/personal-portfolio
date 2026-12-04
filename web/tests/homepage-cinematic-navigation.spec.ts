import { test, expect, type Page } from '@playwright/test';

test.skip(!process.env.DAY3_CINEMATIC_URL, 'Requires the validated local cinematic launcher.');
test.use({ reducedMotion: 'no-preference' });
test.setTimeout(150_000);
const opening = (page: Page) => page.locator('[data-cinematic-state]');
async function choose(page: Page, label: 'Home' | 'Worlds') {
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(page.locator('.site-header')).toHaveAttribute('data-tone', /^(dark|light)$/);
  await nav.getByRole('button', { name: 'Open navigation' }).click();
  await nav.getByRole('link', { name: label, exact: true }).click();
}
async function ready(page: Page) {
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 75_000 });
  await expect.poll(() => opening(page).evaluate(el => {
    const value = (el as HTMLElement).dataset.cinematicProgress;
    return value !== undefined && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 1;
  })).toBe(true);
}
async function home(page: Page) {
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(() => page.evaluate(() => Math.abs(scrollY))).toBeLessThan(2);
  await expect.poll(() => opening(page).evaluate(el => Number((el as HTMLElement).dataset.cinematicProgress))).toBeCloseTo(0, 3);
  await expect(opening(page)).toHaveAttribute('data-cinematic-chapter', 'City formation');
}
async function worlds(page: Page) {
  await expect(page).toHaveURL(/\/#worlds$/);
  await expect.poll(() => page.locator('#worlds').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(3);
  await expect(page.locator('#worlds-title')).toBeInViewport();
  await expect.poll(() => opening(page).evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThan(3);
}
async function atProgress(page: Page, progress: number) {
  await opening(page).evaluate((el, value) => scrollTo({ top: ((el as HTMLElement).offsetHeight - innerHeight) * value, behavior: 'instant' }), progress);
  await expect.poll(() => opening(page).evaluate(el => Number((el as HTMLElement).dataset.cinematicProgress))).toBeCloseTo(progress, 2);
}

test('explicit Home and Worlds override hub restoration without deleting the saved return', async ({ page }) => {
  test.setTimeout(240_000); // Multiple private-scene initializations, not a landing delay.
  await page.goto('/');
  await ready(page);
  for (const progress of [0, .62, .94]) {
    await atProgress(page, progress);
    await choose(page, 'Home');
    await home(page);
  }
  await atProgress(page, .94);
  await choose(page, 'Worlds');
  await worlds(page);
  await choose(page, 'Home');
  await home(page);
  await atProgress(page, .94);
  await page.getByLabel('Spiral stops').getByRole('button', { name: 'Developer', exact: true }).click();
  const saved = await opening(page).evaluate(el => Number((el as HTMLElement).dataset.cinematicProgress));
  await page.getByRole('link', { name: 'Enter Developer' }).click();
  await expect(page).toHaveURL(/\/developer$/);
  const entry = await page.evaluate(() => sessionStorage.getItem('day3:last-hub-entry'));
  expect(entry).not.toBeNull();
  await choose(page, 'Home');
  await ready(page);
  await home(page);
  expect(await page.evaluate(() => sessionStorage.getItem('day3:last-hub-entry'))).toBe(entry);
  await choose(page, 'Worlds');
  await worlds(page);
  await page.locator('#worlds').getByRole('link', { name: /Developer/ }).click();
  await expect(page).toHaveURL(/\/developer$/);
  await page.getByRole('link', { name: /Return to spiral/ }).click();
  await ready(page);
  await expect.poll(() => opening(page).evaluate(el => Number((el as HTMLElement).dataset.cinematicProgress))).toBeCloseTo(saved, 2);
});

test('delayed cinematic initialization retains Worlds and Home, including a direct hash reload', async ({ page }) => {
  let release: () => void = () => {};
  let gate = new Promise<void>(resolve => { release = resolve; });
  const scene = '**/scene.json';
  await page.route(scene, async route => { await gate; await route.continue(); });
  await page.goto('/designer#the-designer');
  await choose(page, 'Worlds');
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'loading');
  await worlds(page);
  release();
  await ready(page);
  await worlds(page);
  gate = new Promise<void>(resolve => { release = resolve; });
  await page.reload();
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'loading');
  await worlds(page);
  await choose(page, 'Home');
  await home(page);
  release();
  await ready(page);
  await home(page);
});

test('failed cinematic lands Worlds after collapse, and a new user scroll cancels pending landing', async ({ page }) => {
  let release: () => void = () => {};
  let gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/scene.json', async route => { await gate; await route.abort(); });
  await page.goto('/#worlds');
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'loading');
  await worlds(page);
  release();
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'fallback', { timeout: 30_000 });
  await worlds(page);
  gate = new Promise<void>(resolve => { release = resolve; });
  await page.reload();
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'loading');
  await worlds(page);
  // User takes ownership before the fallback height changes. A synthetic wheel
  // signal covers the same cancellation path on both desktop and touch projects.
  await page.evaluate(() => {
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }));
    scrollTo(0, 0);
  });
  release();
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'fallback', { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(3);
});
