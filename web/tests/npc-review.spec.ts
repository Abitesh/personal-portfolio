import { expect, test, type Page } from '@playwright/test';

test.skip(!process.env.DAY3_NPC_REVIEW || !process.env.DAY3_CINEMATIC_URL, 'Requires the nine private NPC derivatives and the Day 3 launcher.');
test.use({ reducedMotion: 'no-preference' });
test.setTimeout(120_000);

type Actor = { id: string; visible: boolean; animated: boolean; position: number[]; apple?: number[] };
type Stats = { progress: number; npcs?: Actor[]; mind: { exterior: number }; movingVehicles: number };
const stats = (page: Page) => page.evaluate(() => (window as unknown as { __day3Stats: Stats }).__day3Stats);
async function seek(page: Page, progress: number) {
  await page.evaluate(value => {
    const scene = document.querySelector('[data-cinematic-state]') as HTMLElement;
    window.scrollTo(0, (scene.offsetHeight - innerHeight) * value);
  }, progress);
  await expect.poll(async () => (await stats(page)).progress, { timeout: 20_000 }).toBeCloseTo(progress, 2);
}

test('private actors load once, move only on their walks and restore with the city', async ({ page }, info) => {
  const requests: string[] = [];
  const errors: string[] = [];
  page.on('response', response => {
    if (response.url().includes(':3310/npc/') && response.ok()) requests.push(new URL(response.url()).pathname);
  });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/?day3debug=1&living=off');
  await expect(page.locator('[data-cinematic-state]')).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 75_000 });
  expect(requests).toEqual([]);
  await seek(page, .392);
  await expect.poll(async () => (await stats(page)).npcs?.length, {timeout: 30_000}).toBe(9);
  expect((await stats(page)).npcs?.filter(actor => ['gojo', 'naruto', 'totoro', 'ryuk'].includes(actor.id))
    .every(actor => !actor.visible)).toBe(true);
  await seek(page, .527);
  await expect.poll(async () => (await stats(page)).npcs?.length, {timeout: 30_000}).toBe(9);
  const start = await stats(page);
  expect(start.npcs?.filter(actor => actor.animated).map(actor => actor.id).sort()).toEqual(['doraemon', 'gojo', 'naruto', 'ryuk']);
  expect(start.movingVehicles).toBe(2);
  const actorAt = async (id: string) => (await stats(page)).npcs?.find(actor => actor.id === id)?.position;
  const naruto = await actorAt('naruto');
  const goku = await actorAt('goku');
  await expect.poll(() => actorAt('naruto')).not.toEqual(naruto);
  expect(await actorAt('goku')).toEqual(goku);
  expect(new Set(requests).size).toBe(10);
  expect(requests).toHaveLength(10);
  if (info.project.name === 'chromium') {
    await seek(page, .536);
    const appleAt = async () => (await stats(page)).npcs?.find(actor => actor.id === 'ryuk')?.apple;
    const start = await appleAt();
    expect(start).toHaveLength(3);
    await expect.poll(appleAt, { timeout: 12_000 }).not.toEqual(start);
  }
  await seek(page, .627);
  expect((await stats(page)).npcs?.find(actor => actor.id === 'naruto')?.visible).toBe(false);
  await seek(page, .827);
  const interior = await stats(page);
  expect(interior.mind.exterior).toBe(1);
  expect(interior.npcs?.every(actor => !actor.visible)).toBe(true);
  await seek(page, .534);
  await expect.poll(async () => (await stats(page)).npcs?.some(actor => actor.visible)).toBe(true);
  expect(requests).toHaveLength(10);
  expect(errors).toEqual([]);
});

test('an incomplete NPC pack keeps the cinematic available', async ({ page }) => {
  await page.route('**/npc/index.json', route => route.fulfill({
    json: { models: [{ id: 'naruto', path: '/npc/naruto.glb' }] },
    headers: { 'Access-Control-Allow-Origin': new URL(process.env.DAY3_CINEMATIC_URL!).origin },
  }));
  const modelRequests: string[] = [];
  page.on('request', request => { if (request.url().includes('/npc/') && request.url().endsWith('.glb')) modelRequests.push(request.url()); });
  await page.goto('/?day3debug=1&living=off');
  await expect(page.locator('[data-cinematic-state]')).toHaveAttribute('data-cinematic-state', 'ready', { timeout: 75_000 });
  const requested = page.waitForResponse('**/npc/index.json');
  await seek(page, .53);
  await requested;
  expect((await stats(page)).npcs).toBeUndefined();
  expect(modelRequests).toEqual([]);
});
