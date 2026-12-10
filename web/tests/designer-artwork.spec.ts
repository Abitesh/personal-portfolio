import { test, expect, type Locator } from '@playwright/test';
import { posterArtwork, apparelArtwork } from '../src/components/worlds/designer-assets';

// Run separately with the actual owner pack. The ordinary regression suite keeps
// its original placeholders and all of its existing motion assertions unchanged.
test.skip(process.env.DESIGNER_PRIVATE_REVIEW !== '1' || process.env.NEXT_PUBLIC_DESIGNER_REVIEW !== '1', 'Requires the prepared private Designer pack and both review flags.');

async function decoded(image: Locator) {
  await expect(image).toHaveCount(1);
  await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true);
  await expect(image).toHaveCSS('object-fit', 'contain');
}

test('real cover stays on the turning book; intro and missing cover fallback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer');
  const gate = page.locator('[data-book-phase]');
  await expect(page.locator('[data-book-hydrated]')).toHaveAttribute('data-book-hydrated', 'true');
  const cover = gate.locator('[data-designer-art="book.webp"]');
  await decoded(cover);
  await expect(gate.locator('[data-brand-placement="book"]')).toHaveCount(0);
  const opener = gate.getByRole('button', { name: 'Open the Designer book' });
  await expect(opener).toBeEnabled();
  await opener.click();
  await expect(gate).toHaveAttribute('data-book-phase', 'opening');
  await expect(cover).toHaveCount(1);
  await expect(gate).toHaveCount(0, { timeout: 10000 });
  await decoded(page.locator('#the-designer [data-designer-art="intro.webp"]'));
  await page.route('**/designer-media/book.webp', route => route.abort());
  await page.goto('/designer');
  await expect(gate.getByText('LAYOUT PLACEHOLDER', { exact: false })).toBeVisible();
  await expect(gate.getByRole('button', { name: 'Open the Designer book' })).toBeEnabled();
  await gate.getByRole('button', { name: 'Open the Designer book' }).click();
  await expect(gate).toHaveCount(0, { timeout: 10000 });
});

test('five filled posters retain reversible native arrival and palette geometry', async ({ page }) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer#posters');
  const stage = page.locator('[data-poster-index]');
  await expect(stage).toHaveAttribute('data-poster-ready', 'true');
  await expect(stage.locator('[data-poster-card]')).toHaveCount(5);
  for (const [i, art] of posterArtwork.entries()) {
    await expect(stage.locator(`[data-poster-card="${i}"] [data-designer-art="${art.id}"]`)).toHaveCount(1);
  }
  for (const i of [0, 1, 2, 3, 4, 3, 2, 1, 0]) {
    const art = posterArtwork[i];
    await stage.evaluate((el, n) => {
      const section = el.closest('section')!;
      scrollTo(0, scrollY + section.getBoundingClientRect().top + (section.offsetHeight - (el as HTMLElement).offsetHeight) * n / 4);
    }, i);
    await expect(stage).toHaveAttribute('data-poster-index', String(i));
    await expect(stage).toHaveAttribute('data-poster-position', i.toFixed(3));
    await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
    await expect(stage.getByRole('heading', { name: art.title, exact: true })).toHaveCSS('opacity', '1');
    await expect(stage.locator('[data-poster-gradient]')).toHaveCSS('opacity', '1');
    await expect.poll(() => stage.evaluate(el => getComputedStyle(el).getPropertyValue('--arrival-base').trim())).toBe(art.background);
    await expect.poll(() => stage.evaluate(el => getComputedStyle(el).getPropertyValue('--arrival-accent').trim())).toBe(art.accent);
    await decoded(stage.locator(`[data-poster-card="${i}"] img`));
    await expect(stage).toHaveAttribute('data-nav-tone', 'light');
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
});

test('apparel slot mapping, complete process pair, keyboard/touch inspection and private route', async ({ page, request }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/designer#identity');
  const deck = page.locator('#identity');
  await expect(deck.locator('[data-shirt-centre] [data-designer-art]')).toHaveAttribute('data-designer-art', 'apparel-03.webp');
  for (const [side, ids] of [['left', [1, 2, 4, 5]], ['right', [6, 7, 8, 9]]] as const) {
    for (const [slot, id] of ids.entries()) {
      await expect(deck.locator(`[data-shirt-side="${side}"][data-shirt-slot="${slot + 1}"] [data-designer-art]`)).toHaveAttribute('data-designer-art', `apparel-0${id}.webp`);
    }
  }
  for (const art of apparelArtwork) {
    const image = deck.locator(`[data-designer-art="${art.id}"]`);
    await image.scrollIntoViewIfNeeded();
    await decoded(image);
  }
  await page.goto('/designer#process');
  const processSection = page.locator('#process');
  const figures = processSection.locator('figure');
  await expect(figures).toHaveCount(2);
  const before = figures.nth(0).locator('[data-designer-art="process-before.webp"]');
  const after = figures.nth(1).locator('[data-designer-art="process-after.webp"]');
  await decoded(before); await decoded(after);
  const size = (img: Locator) => img.evaluate(el => { const image = el as HTMLImageElement; return [image.naturalWidth, image.naturalHeight]; });
  expect(await size(before)).toEqual(await size(after));
  const trigger = processSection.getByRole('button', { name: 'Enlarge Dream Bigger — Before' });
  if (info.project.use.hasTouch) await trigger.tap();
  else { await trigger.focus(); await page.keyboard.press('Enter'); }
  const dialog = processSection.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await decoded(dialog.locator('[data-designer-art="process-before.webp"]'));
  await dialog.getByRole('button', { name: 'Next' }).click();
  await decoded(dialog.locator('[data-designer-art="process-after.webp"]'));
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden(); await expect(trigger).toBeFocused();
  await expect(page.locator('#leadership')).toContainText('NovaGRID');
  await expect(page.locator('#leadership')).toContainText('upcoming flagship design event planned for February');
  await expect(page.locator('#interfaces')).toContainText('Case study pending');
  const response = await request.get('/designer-media/book.webp');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe('image/webp');
  expect((await request.get('/designer-media/manifest.json')).status()).toBe(404);
  expect((await request.get('/designer-media/book.webp', { headers: { Origin: 'https://other.example' } })).status()).toBe(404);
});
