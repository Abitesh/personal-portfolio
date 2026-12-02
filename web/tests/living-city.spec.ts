import { expect, test, type Page } from '@playwright/test';

test.skip(!process.env.DAY3_LIVING_REVIEW || !process.env.DAY3_CINEMATIC_URL, 'Requires the private living city pack and preview launcher.');
test.use({ reducedMotion: 'no-preference' });
test.setTimeout(120_000);

type Stats = {
  progress: number;
  performer: string;
  avatarRendered: boolean;
  pikachu?: number[];
  npcs: { id: string; position: number[]; animated: boolean; visible: boolean }[];
  scenery?: { name: string; location: number[]; wingAngles?: number[]; yaw: number; visible: boolean }[];
  neurons: number;
  mind: { brain: number; face: number; exterior: number; neural: number; brainScale: number };
  brainVisible: boolean;
  camera: number[];
  parallax: { yaw: number; pitch: number; tracking: boolean; scrolling: boolean };
  mindCenter: number[];
  clock: number;
  traffic: number[][];
};

const current = (page: Page) => page.evaluate(() => (window as unknown as { __day3Stats: Stats }).__day3Stats);

async function seek(page: Page, progress: number) {
  await page.evaluate(value => {
    const opening = document.querySelector<HTMLElement>('[data-cinematic-state]')!;
    window.scrollTo({ top: (opening.offsetHeight - innerHeight) * value, behavior: 'instant' });
  }, progress);
  await expect.poll(async () => (await current(page)).progress, { timeout: 20_000 }).toBeCloseTo(progress, 2);
}

test('actors and selected assets are ready together, with a reversible anatomical brain', async ({ page }) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on('response', response => {
    if (response.url().includes(':3310/living/') && response.ok()) requests.push(new URL(response.url()).pathname);
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && message.text().includes('Shader Error')) errors.push(message.text());
  });
  await page.goto('/?day3debug=1');
  await expect(page.locator('[data-cinematic-state]')).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 75_000 });
  const start = await current(page);
  expect(start.performer).toBe('supplied');
  expect(start.npcs).toHaveLength(14);
  expect(start.neurons).toBeGreaterThan(100);
  expect(start.npcs.filter(actor => actor.animated)).toHaveLength(13);
  expect(requests).toHaveLength(40);
  expect(new Set(requests).size).toBe(40);

  await seek(page, .478);
  const fly = async () => (await current(page)).scenery?.find(actor => actor.name === 'flying-wyvern')?.location;
  const before = await fly();
  await expect.poll(fly).not.toEqual(before);
  await expect.poll(async () => {
    const angles = (await current(page)).scenery?.find(actor => actor.name === 'flying-wyvern')?.wingAngles;
    return angles?.length === 2 && angles.every(angle => angle > .24);
  }).toBe(true);
  if (test.info().project.name === 'chromium') {
    const flight = async () => (await current(page)).scenery?.find(actor => actor.name === 'flying-wyvern');
    const heading = (await flight())?.yaw;
    await expect.poll(async () => {
      const next = await flight();
      return Math.abs(Math.sin((next?.yaw ?? 0) - (heading ?? 0)) / 2) > .35;
    }, { timeout: 18_000 }).toBe(true);
    expect((await flight())?.wingAngles).toHaveLength(2);
  }
  await seek(page, .48);
  const eva = async () => (await current(page)).npcs.find(actor => actor.id === 'eva')?.position;
  const evaStart = await eva();
  await expect.poll(eva).not.toEqual(evaStart);
  await seek(page, .536);
  const cast = await current(page);
  expect(cast.pikachu?.every(Number.isFinite)).toBe(true);
  expect(cast.npcs.some(actor => actor.visible)).toBe(true);

  await seek(page, .623);
  expect((await current(page)).avatarRendered).toBe(true);
  await seek(page, .729);
  expect((await current(page)).mind.neural).toBeGreaterThan(.3);
  expect((await current(page)).mind.brain).toBe(0);
  await seek(page, .751);
  const head = (await current(page)).mind;
  expect(head.face).toBeCloseTo(1, 2);
  expect(head.brain).toBeCloseTo(.75, 2);
  expect(head.brainScale * .151).toBeCloseTo(.222, 3);
  await seek(page, .779);
  expect((await current(page)).mind.exterior).toBe(1);
  expect((await current(page)).brainVisible).toBe(true);
  await seek(page, .88);
  const hub = await current(page);
  expect(hub.brainVisible).toBe(true);
  expect(Math.abs(hub.mindCenter[0])).toBeLessThan(.67);
  expect(Math.abs(hub.mindCenter[1])).toBeLessThan(.82);
  await seek(page, .751);
  expect((await current(page)).mind.brain).toBeCloseTo(.75, 2);
  await seek(page, .536);
  expect((await current(page)).mind.brain).toBe(0);
  expect((await current(page)).npcs.some(actor => actor.visible)).toBe(true);
  expect(requests).toHaveLength(40);
  expect(errors).toEqual([]);
});

test('an incomplete living city manifest leaves the Day 5.1 stage available', async ({ page }) => {
  const models: string[] = [];
  page.on('request', request => {
    if (request.url().includes(':3310/living/') && request.url().endsWith('.glb')) models.push(request.url());
  });
  await page.route('**/living/index.json', route => route.fulfill({
    json: { models: [{ id: 'personal', path: '/living/personal.glb' }] },
    headers: { 'Access-Control-Allow-Origin': new URL(process.env.DAY3_CINEMATIC_URL!).origin },
  }));
  await page.goto('/?day3debug=1');
  await expect(page.locator('[data-cinematic-state]')).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 75_000 });
  const state = await current(page);
  expect(state.performer).toBe('preview');
  expect(state.scenery).toBeUndefined();
  expect(models).toEqual([]);
});

test('the mouse adjusts the 3D camera, yields to scrolling and leaves controls usable', async ({ page }, info) => {
  test.skip(info.project.name !== 'chromium', 'Fine-pointer interaction is desktop only.');
  await page.goto('/?day3debug=1');
  const opening = page.locator('[data-cinematic-state]');
  await expect(opening).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 75_000 });
  await seek(page, .19);
  const viewport = page.viewportSize()!;
  const start = await current(page);
  const pointer = async () => (await current(page)).parallax;
  await page.mouse.move(viewport.width * .83, viewport.height * .27);
  await expect.poll(async () => (await pointer()).yaw).toBeGreaterThan(.30);
  expect((await current(page)).camera).not.toEqual(start.camera);
  expect((await pointer()).pitch).toBeGreaterThan(.08);

  await page.evaluate(() => new Promise<void>(resolve => {
    let frames = 0;
    function scroll() {
      window.scrollBy(0, 13);
      if (++frames < 18) requestAnimationFrame(scroll); else resolve();
    }
    requestAnimationFrame(scroll);
  }));
  await expect.poll(async () => Math.abs((await pointer()).yaw)).toBeLessThan(.16);
  const stage = page.locator('[data-camera-cursor]');
  await expect(stage).toHaveAttribute('data-camera-cursor', 'hidden');
  await expect.poll(async () => (await pointer()).scrolling).toBe(false);
  await expect(stage).toHaveAttribute('data-camera-cursor', 'hidden');
  await page.mouse.move(viewport.width * .78, viewport.height * .30);
  await expect(stage).toHaveCount(0);
  await expect.poll(async () => (await pointer()).yaw).toBeGreaterThan(.30);
  await opening.getByRole('link', { name: /skip intro/i }).hover();
  await expect.poll(async () => (await pointer()).tracking).toBe(false);
  await expect(stage).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect.poll(async () => Math.abs((await pointer()).yaw)).toBeLessThan(.13);
});
