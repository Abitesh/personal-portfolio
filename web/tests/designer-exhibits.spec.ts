import { test, expect } from '@playwright/test';

test('Designer book opens in place and reveals the existing hero', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer');
  const opener = page.getByRole('button', { name: 'Open the Designer book', exact: true });
  await expect(opener).toBeVisible();
  const intro = page.locator('[data-book-phase]');
  const viewport = page.viewportSize()!;
  await expect(intro).toHaveAttribute('data-book-phase', 'closed');
  expect(await intro.boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  await page.mouse.wheel(0, 1600);
  await page.keyboard.press('PageDown');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(intro).toHaveAttribute('data-book-phase', 'closed');
  await expect(page.getByRole('button', { name: /Skip opening/ })).toHaveCount(0);
  // The corner outside the book is also an activation target.
  await opener.click({ position: { x: 20, y: viewport.height - 30 } });
  await expect(page.locator('[data-book-phase]')).toHaveCount(0, { timeout: 5000 });
  await expect(page.getByRole('heading', { level: 1, name: 'Design is my language.' })).toBeVisible();
  await expect(page).toHaveURL(/\/designer$/);
});

test('Designer book supports keyboard activation and deep links bypass it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer');
  await page.getByRole('button', { name: 'Open the Designer book', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-book-phase]')).toHaveCount(0, { timeout: 5000 });
  await page.goto('/designer#interfaces');
  await expect(page.locator('[data-book-phase]')).toHaveCount(0);
  await expect(page.getByText('Sneak-Peek application', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'UI / UX design' })).toBeInViewport();
});

test('native scroll selects all five posters and reverses without trapping the page', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer#posters');
  const stage = page.locator('[data-poster-index]');
  const go = async (index: number) => {
    await stage.evaluate((el, i) => {
      const section = el.closest('section')!;
      const top = parseFloat(getComputedStyle(el).top) || 0;
      const start = window.scrollY + section.getBoundingClientRect().top - top;
      window.scrollTo(0, start + (section.offsetHeight - (el as HTMLElement).offsetHeight) * (i + .5) / 5);
    }, index);
    await expect(stage).toHaveAttribute('data-poster-index', String(index));
  };
  for (const i of [0, 1, 2, 3, 4, 3, 2, 1, 0]) await go(i);
  const bounds = (await stage.boundingBox())!;
  expect(bounds.y).toBeCloseTo(0, 0);
  expect(bounds.height).toBe(page.viewportSize()!.height);
  const left = (await stage.getByRole('button', { name: 'Previous poster' }).boundingBox())!;
  const right = (await stage.getByRole('button', { name: 'Next poster' }).boundingBox())!;
  expect(left.x).toBeLessThan(48);
  expect(right.x + right.width).toBeGreaterThan(bounds.width - 48);
  expect(Math.abs(left.y + left.height / 2 - bounds.height / 2)).toBeLessThan(3);
  await page.keyboard.press('ArrowRight');
  await expect(stage).toHaveAttribute('data-poster-index', '1');
  await stage.getByRole('button', { name: 'Next poster' }).click();
  await expect(stage).toHaveAttribute('data-poster-index', '2');
  if (!info.project.use.hasTouch) {
    const box = await stage.getByRole('button', { name: 'Select Poster 03' }).boundingBox();
    if (!box) throw new Error('Selected poster is missing');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 85, box.y + box.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(stage).toHaveAttribute('data-poster-index', '3');
  }
  await go(4);
  await page.locator('#interfaces').scrollIntoViewIfNeeded();
  await expect(page.getByRole('heading', { name: 'UI / UX design' })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
});

test('reduced motion retains poster controls, all nine static shirts and existing content', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/designer');
  await expect(page.locator('[data-book-phase]')).toHaveCount(0);
  const stage = page.locator('[data-poster-index]');
  await stage.getByRole('button', { name: 'Next poster' }).click();
  await expect(stage).toHaveAttribute('data-poster-index', '1');
  await stage.getByRole('button', { name: 'Previous poster' }).click();
  await expect(stage).toHaveAttribute('data-poster-index', '0');
  await expect(page.locator('#identity [role=img]')).toHaveCount(9);
  await expect(page.locator('[data-shirt-slot]').first()).toHaveCSS('animation-name', 'none');
  await expect(page.getByRole('navigation', { name: 'Designer chapters' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Explore selected work/ })).toHaveAttribute('href', '#posters');
  await expect(page.getByRole('heading', { name: 'Building a visual rhythm.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
});

test('apparel keeps the central mockup fixed while eight side slots cycle automatically', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer#identity');
  const section = page.locator('#identity');
  const centre = section.locator('[data-shirt-centre]');
  const side = section.locator('[data-shirt-side=left]').first();
  await expect(section).toBeVisible();
  await expect(section.locator('[data-shirt-side=left]')).toHaveCount(4);
  await expect(section.locator('[data-shirt-side=right]')).toHaveCount(4);
  await expect(section.getByRole('button', { name: /Next T-shirt|Previous T-shirt/ })).toHaveCount(0);
  const fixed = await centre.evaluate(el => getComputedStyle(el).transform);
  const moving = await side.evaluate(el => getComputedStyle(el).transform);
  await expect.poll(() => side.evaluate(el => getComputedStyle(el).transform)).not.toBe(moving);
  expect(await centre.evaluate(el => getComputedStyle(el).transform)).toBe(fixed);
  await section.getByRole('button', { name: 'Pause motion' }).click();
  await expect(side).toHaveCSS('animation-play-state', 'paused');
  await section.getByRole('button', { name: 'Resume motion' }).click();
  await expect(side).toHaveCSS('animation-play-state', 'running');
});
