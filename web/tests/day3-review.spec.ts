import { test, expect, type Page } from '@playwright/test';

test.skip(!process.env.DAY3_CINEMATIC_URL, 'Requires the local Day 3 preview launcher and validated assets.');
test.use({ reducedMotion: 'no-preference' });
test.setTimeout(240_000); // Full private GLBs and the city are intentionally exercised together.

type Stats = {
  progress: number;
  movingVehicles: number;
  traffic: [number, number, number][];
  brainVisible: boolean;
  cameraDistance: number;
  mind: { face: number; brain: number; exterior: number; ribbon: number };
};
const opening = (page: Page) => page.locator('[data-cinematic-state]');
const stats = (page: Page) => page.evaluate(() => (window as unknown as { __day3Stats: Stats }).__day3Stats);
async function chooseRole(page: Page, index: number) {
  const hub = page.getByRole('group', { name: 'Spiral identities' });
  await expect(hub).toBeVisible({ timeout: 30_000 });
  await hub.evaluate(el => (el as HTMLElement).focus({ preventScroll: true }));
  await page.keyboard.press('Home');
  for (let i = 0; i < index; i++) await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-role-preview]')).toBeVisible();
}
async function jump(page: Page, chapter: string) {
  await opening(page).getByText('Chapters', { exact: true }).click();
  await opening(page).getByRole('button', { name: chapter, exact: true }).click();
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 30_000 });
  await expect(opening(page)).toHaveAttribute('data-cinematic-chapter', chapter, { timeout: 30_000 });
}

test('full-screen frames, reversible chapters and live traffic', async ({ page }, info) => {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (r.url().startsWith('http://127.0.0.1:3310/')) requests.push(r.url()); });
  await page.goto('/?day3debug=1');
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 75_000 });
  const canvas = await opening(page).locator('canvas').boundingBox();
  expect(canvas).toEqual({ x: 0, y: 0, ...page.viewportSize() });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
  await jump(page, 'Street level');
  await expect.poll(async () => (await stats(page)).progress, { timeout: 20000 }).toBeCloseTo(.35, 2);
  const first = await stats(page);
  expect(first.movingVehicles).toBe(2);
  await expect.poll(async () => {
    const next = await stats(page);
    return Math.abs(next.traffic[0][0] - first.traffic[0][0]) + Math.abs(next.traffic[0][2] - first.traffic[0][2]);
  }, { timeout: 20000 }).toBeGreaterThan(.08);
  expect((await stats(page)).progress).toBeCloseTo(.35, 2);
  await jump(page, 'Portrait');
  await expect(opening(page).getByRole('heading', { name: 'ABITESH', exact: true })).toBeVisible();
  await jump(page, 'Inside the mind');
  await jump(page, 'Portrait');
  await jump(page, 'Aerial glide');
  await expect(opening(page).getByRole('heading', { name: 'ABITESH', exact: true })).toHaveCount(0);
  expect(requests.filter(url => url.endsWith('/scene.json'))).toHaveLength(1);
  expect(errors, info.project.name).toEqual([]);
});

test('worlds restore the hub through Back, Forward and return links', async ({ page }) => {
  test.setTimeout(300_000); // Multiple independent private-scene initializations.
  const assetRequests: string[] = [];
  page.on('request', r => { if (r.url().startsWith('http://127.0.0.1:3310/')) assetRequests.push(r.url()); });
  await page.goto('/?day3debug=1');
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 75_000 });
  await jump(page, 'Four worlds');
  await expect(page.getByLabel('Spiral stops')).toHaveCount(0);
  await chooseRole(page, 0);
  const projected = opening(page).locator("a[data-projected='true'][href='/editor']");
  if (!test.info().project.use.hasTouch && await projected.isVisible()) {
    // These anchors follow animated 3D projections. Playwright's normal hover
    // requires a stationary DOM box and can wait forever. Follow the real hit
    // target with a real pointer and verify it is actually hovered.
    await expect.poll(async () => {
      const point = await projected.evaluate(el => {
        const label = el.firstElementChild ?? el;
        const box = label.getBoundingClientRect();
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        return el.contains(document.elementFromPoint(x, y)) ? { x, y } : null;
      }, undefined, { timeout: 1000 }).catch(() => null);
      if (!point) return false;
      await page.mouse.move(point.x, point.y);
      return projected.evaluate(el => el.matches(':hover'), undefined, { timeout: 1000 }).catch(() => false);
    }, { timeout: 15_000 }).toBe(true);
    await expect(page.locator('[data-role-preview]')).toContainText('Video Editor');
  }
  await chooseRole(page, 2);
  const saved = await page.evaluate(() => window.scrollY);
  const entry = page.getByRole('link', { name: 'Enter Developer' });
  await entry.focus();
  await page.evaluate(() => {
    const entry = Array.from(document.querySelectorAll('a')).find(link => link.textContent?.includes('Enter Developer'));
    entry?.click();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  });
  await expect(page).toHaveURL(/\/\?day3debug=1$/);
  await entry.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/developer$/);
  await page.goBack();
  await expect(opening(page)).toHaveAttribute('data-cinematic-chapter', 'Four worlds', { timeout: 75_000 });
  await expect.poll(() => page.evaluate(expected => Math.abs(window.scrollY - expected), saved)).toBeLessThan(11);
  expect(assetRequests.filter(url => url.endsWith('.glb')).length).toBe(new Set(assetRequests.filter(url => url.endsWith('.glb'))).size);
  await page.goForward();
  await expect(page).toHaveURL(/\/developer$/);
  await page.getByRole('link', { name: /Return/ }).click();
  await expect(opening(page)).toHaveAttribute('data-cinematic-chapter', 'Four worlds', { timeout: 75_000 });
  await page.reload();
  await expect(opening(page)).toHaveAttribute('data-cinematic-chapter', 'Four worlds', { timeout: 75_000 });

  for (const [name, slug] of [['Video Editor', 'editor'], ['Designer', 'designer'], ['Volleyball Player', 'volleyball']]) {
    await chooseRole(page, ['editor', 'designer', 'developer', 'volleyball'].indexOf(slug));
    const enter = page.getByRole('link', { name: 'Enter ' + name });
    if (test.info().project.use.hasTouch) await enter.tap();
    else await enter.click();
    await expect(page).toHaveURL(new RegExp('/' + slug + '$'));
    if (slug === 'designer') {
      await page.getByRole('button', { name: 'Open the Designer book' }).click();
      await expect(page.locator('[data-book-phase]')).toHaveCount(0, { timeout: 5000 });
    }
    await page.getByRole('link', { name: /Return/ }).click();
    await expect(opening(page)).toHaveAttribute('data-cinematic-chapter', 'Four worlds', { timeout: 75_000 });
  }
});

test('unavailable asset service preserves fallback and can retry', async ({ page }) => {
  const scene = 'http://127.0.0.1:3310/scene.json';
  await page.route(scene, route => route.abort());
  await page.goto('/');
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'fallback', { timeout: 30_000 });
  await expect(opening(page).getByRole('heading', { name: 'ABITESH', exact: true })).toBeVisible();
  await expect(opening(page).getByRole('link', { name: 'Recruiter mode' })).toBeVisible();
  await page.unroute(scene);
  await opening(page).getByRole('button', { name: 'Retry preview' }).click();
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 75_000 });
});

test('one brain forms inside the dissolving head and persists along the hub orbit', async ({ page }) => {
  await page.goto('/?day3debug=render');
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 75_000 });
  async function progress(target: number) {
    await page.evaluate(value => {
      const region = document.querySelector('[data-cinematic-state]') as HTMLElement;
      window.scrollTo({ top: (region.offsetHeight - window.innerHeight) * value, behavior: 'instant' });
    }, target);
    await expect.poll(async () => (await stats(page)).progress, { timeout: 20000 }).toBeCloseTo(target, 2);
    return stats(page);
  }
  const head = await progress(.733);
  expect(head.brainVisible).toBe(true);
  expect(head.mind.face).toBeGreaterThan(0);
  expect(head.mind.face).toBeLessThan(1);
  expect(head.mind.brain).toBeGreaterThan(0);
  expect(head.mind.brain).toBeLessThan(1);
  const formed = await progress(.777);
  expect(formed.mind.brain).toBe(1);
  expect(formed.mind.exterior).toBe(1);
  const reveal = await progress(.825);
  expect(reveal.brainVisible).toBe(true);
  expect(reveal.cameraDistance).toBeGreaterThan(formed.cameraDistance);
  for (const stop of [.87, .911, .956, .998]) {
    const scene = await progress(stop);
    expect(scene.brainVisible).toBe(true);
    expect(scene.mind.brain).toBe(1);
    expect(scene.mind.ribbon).toBe(1);
  }
  expect((await progress(.733)).mind).toEqual(head.mind);
  expect((await progress(.63)).brainVisible).toBe(false);
});

test('cross-world links preserve the original launch position on return', async ({ page }) => {
  await page.goto('/?day3debug=1');
  await expect(opening(page)).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 75_000 });
  await jump(page, 'Four worlds');
  await chooseRole(page, 0);
  const previous = await page.evaluate(() => scrollY);
  await page.getByRole('link', { name: 'Enter Video Editor' }).click();
  await expect(page).toHaveURL(/\/editor$/);
  await page.getByRole('navigation', { name: 'Continue exploring' }).getByRole('link', { name: /Volleyball Player/ }).click();
  await expect(page).toHaveURL(/\/volleyball$/);
  await page.getByRole('link', { name: /Return to spiral/ }).click();
  await expect(opening(page)).toHaveAttribute('data-cinematic-chapter', 'Four worlds', { timeout: 75_000 });
  await expect.poll(() => page.evaluate(saved => Math.abs(scrollY - saved), previous), { timeout: 10000 }).toBeLessThan(12);
});
