import { expect, test } from '@playwright/test';

test.skip(!process.env.DAY3_CINEMATIC_URL, 'Requires the validated private Day 3 launcher and miniature pack.');
test.use({ reducedMotion: 'no-preference' });
test.setTimeout(180_000);
const ids = ['editor-spiderman-seated', 'editor-workstation', 'editor-chair', 'designer-midoriya',
  'developer-mech', 'developer-robot', 'volleyball-oikawa-posed'];
type Stats = { miniatures: string[]; progress: number; mind: { ribbon: number }; brainVisible: boolean };

test('seven private miniature derivatives load once, retain role order and reverse through the hub', async ({ page }) => {
  const errors: string[] = [], requested: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.url().includes('/miniatures/') && request.url().endsWith('.glb')) requested.push(request.url()); });
  await page.goto('/?day3debug=1');
  const opening = page.locator('[data-cinematic-state]');
  await expect(opening).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 110_000 });
  const stats = () => page.evaluate(() => (window as unknown as { __day3Stats: Stats }).__day3Stats);
  await expect.poll(async () => (await stats()).miniatures).toEqual(ids);
  const seek = async (value: number) => {
    await opening.evaluate((el, p) => window.scrollTo({ top: (el.getBoundingClientRect().height - innerHeight) * p, behavior: 'instant' }), value);
    await expect.poll(async () => (await stats()).progress, { timeout: 20_000 }).toBeCloseTo(value, 2);
  };
  for (const p of [.87, .911, .956, .998, .911, .87]) {
    await seek(p);
    const frame = await stats();
    expect(frame.mind.ribbon).toBe(1);
    expect(frame.brainVisible).toBe(true);
    expect(frame.miniatures).toEqual(ids);
  }
  await expect(page.getByLabel('Spiral stops')).toHaveCount(0);
  const hub = page.getByRole('group', { name: 'Spiral identities' });
  await hub.evaluate(el => (el as HTMLElement).focus({ preventScroll: true }));
  await expect(opening.getByRole('link', { name: 'Skip intro' })).toHaveCSS('color', 'rgb(23, 23, 23)');
  await expect(opening.getByRole('link', { name: 'Recruiter mode' })).toHaveCSS('color', 'rgb(23, 23, 23)');
  let roleIndex = 0;
  for (const [name, slug] of [['Video Editor', 'editor'], ['Designer', 'designer'], ['Developer', 'developer'], ['Volleyball Player', 'volleyball']]) {
    await page.keyboard.press(roleIndex++ === 0 ? 'Home' : 'ArrowRight');
    await expect(page.getByRole('link', { name: 'Enter ' + name })).toHaveAttribute('href', '/' + slug);
    await expect.poll(() => hub.evaluate(el => {
      const stage = el.getBoundingClientRect();
      const labels = [...el.querySelectorAll<HTMLAnchorElement>('a[data-projected="true"]')];
      const bounds = [...el.querySelectorAll<HTMLAnchorElement>('a[data-hub-envelope]')].map(link =>
        link.dataset.hubEnvelope!.split(',').map(Number));
      const visible = labels.map(link => {
        const r = link.getBoundingClientRect();
        return [r.left-stage.left,r.top-stage.top,r.right-stage.left,r.bottom-stage.top];
      });
      const overlap = (a: number[], b: number[]) => a[0] < b[2]-.5 && a[2] > b[0]+.5 && a[1] < b[3]-.5 && a[3] > b[1]+.5;
      return visible.every((r,i) => r[0] >= 0 && r[1] >= 0 && r[2] <= stage.width && r[3] <= stage.height &&
        !bounds.some(b => overlap(r,b)) && !visible.some((b,j) => i !== j && overlap(r,b)));
    }), { timeout: 15_000 }).toBe(true);
  }
  expect(requested).toHaveLength(7);
  expect(new Set(requested).size).toBe(7);
  expect(errors).toEqual([]);
});

test('missing miniature pack leaves the established hub and role navigation available', async ({ page }) => {
  await page.route('http://127.0.0.1:3310/miniatures/index.json', route => route.fulfill({
    status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"models":[]}',
  }));
  await page.goto('/?day3debug=1');
  const opening = page.locator('[data-cinematic-state]');
  await expect(opening).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 110_000 });
  await expect.poll(() => page.evaluate(() => (window as unknown as { __day3Stats: Stats }).__day3Stats.miniatures)).toEqual([]);
  await opening.evaluate(el => window.scrollTo({ top: (el.getBoundingClientRect().height - innerHeight) * .9, behavior: 'instant' }));
  const hub = page.getByRole('group', { name: 'Spiral identities' });
  await expect(hub).toBeVisible();
  await hub.evaluate(el => (el as HTMLElement).focus({ preventScroll: true }));
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('link', { name: 'Enter Developer' })).toHaveAttribute('href', '/developer');
});
