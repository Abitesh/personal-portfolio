import { test, expect } from '@playwright/test';

test('Developer case studies and legacy anchors work without WebGL', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/developer#linkship');
  await expect(page.getByRole('heading', { level: 1, name: 'The Builder’s Lab' })).toBeVisible();
  await expect(page.locator('[data-developer-fallback] canvas')).toHaveCount(0);
  await expect(page.locator('#linkship')).toHaveAttribute('open', '');
  await expect(page.locator('#linkship').getByText('Credit', { exact: true })).toBeVisible();
  await expect(page.locator('#sneak-peek').getByText('Authorized project and document sources', { exact: false }).first()).toBeVisible();
  await expect(page.locator('#sneak-peek a[href*="github.com/Abitesh/Sneak-Peek"]')).toHaveCount(0);
  await expect(page.locator('#sneak-peek-web summary')).toHaveText('Sneak-Peek Web');
  await page.reload();
  await expect(page).toHaveURL(/#linkship$/);
  await expect(page.locator('#linkship')).toHaveAttribute('open', '');
});

test('Designer chapters and artwork inspection support keyboard and touch', async ({ page }, info) => {
  await page.goto('/designer');
  await expect(page.getByRole('heading', { level: 1, name: 'Design is my language.' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Designer chapters' })).toHaveCount(0);
  // A server-rendered heading is not proof the App Router has hydrated.
  await expect(page.locator('[data-book-hydrated]')).toHaveAttribute('data-book-hydrated', 'true');
  await page.goto('/designer#process');
  await expect(page).toHaveURL(/#process$/);
  await expect(page.locator('#process')).toBeInViewport();
  // Also exercise a genuine document load with a direct fragment URL.
  await page.reload();
  await expect(page.locator('[data-book-hydrated]')).toHaveAttribute('data-book-hydrated', 'true');
  await expect(page).toHaveURL(/#process$/);
  await expect(page.locator('[data-book-phase]')).toHaveCount(0);
  await expect(page.locator('#process')).toBeInViewport();
  const trigger = page.getByRole('button', { name: 'Enlarge Panel rhythm' });
  if (info.project.use.hasTouch) await trigger.tap();
  else { await trigger.focus(); await page.keyboard.press('Enter'); }
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
  if (info.project.use.hasTouch) await dialog.getByRole('button', { name: 'Next' }).tap();
  else await page.keyboard.press('ArrowRight');
  await expect(dialog.getByRole('heading', { name: 'Ink & halftone' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
});

test('missing private Developer art leaves all six project entries accessible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('http://127.0.0.1:3310/developer/index.json', route => route.abort());
  await page.goto('/developer');
  await expect(page.locator('[data-developer-fallback]')).toBeVisible();
  await expect(page.locator('#projects details')).toHaveCount(6);
  await page.locator('#linkship summary').click();
  await expect(page.locator('#linkship').getByRole('link', { name: /Read the public repository/ })).toBeVisible();
  await expect(page.getByText('Keep exploring.', { exact: true })).toHaveCount(0);
});
