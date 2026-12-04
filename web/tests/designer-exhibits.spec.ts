import { test, expect } from '@playwright/test';

test('Designer book opens in place and reveals the existing hero', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer');
  const opener = page.getByRole('button', { name: 'Open the Designer book', exact: true });
  await expect(opener).toBeVisible();
  await opener.click();
  await expect(page.locator('[data-book-phase]')).toHaveCount(0, { timeout: 5000 });
  await expect(page.getByRole('heading', { level: 1, name: 'Design is my language.' })).toBeVisible();
  await expect(page).toHaveURL(/\/designer$/);
});

test('Designer book can be skipped and deep links bypass it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer');
  await page.getByRole('button', { name: 'Open the Designer book', exact: true }).focus();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-book-phase]')).toHaveCount(0);
  await page.goto('/designer#interfaces');
  await expect(page.locator('[data-book-phase]')).toHaveCount(0);
  await expect(page.getByText('Sneak-Peek application', { exact: true })).toBeVisible();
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

test('reduced motion retains manual poster and shirt controls and existing content', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/designer');
  await expect(page.locator('[data-book-phase]')).toHaveCount(0);
  const stage = page.locator('[data-poster-index]');
  await stage.getByRole('button', { name: 'Next poster' }).click();
  await expect(stage).toHaveAttribute('data-poster-index', '1');
  await stage.getByRole('button', { name: 'Previous poster' }).click();
  await expect(stage).toHaveAttribute('data-poster-index', '0');
  await page.getByRole('button', { name: 'Next T-shirt' }).click();
  await expect(page.getByRole('button', { name: 'Select T-shirt 04' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('navigation', { name: 'Designer chapters' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Building a visual rhythm.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
});
