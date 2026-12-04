import { test, expect } from '@playwright/test';

test('Developer case studies and workstation links work without WebGL', async ({ page }) => {
  await page.goto('/developer');
  await expect(page.getByRole('heading', { level: 1, name: 'Think. Build. Iterate.' })).toBeVisible();
  const station = page.locator('figure').filter({ hasText: 'Interactive workstation' });
  await expect(station.locator('canvas')).toHaveCount(0);
  const project = station.getByRole('link', { name: /Linkship/ });
  await project.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#linkship$/);
  await expect(page.locator('#linkship')).toHaveAttribute('open', '');
  await expect(page.locator('#linkship').getByText('Credit', { exact: true })).toBeVisible();
  await page.getByText('Retrieve', { exact: true }).click();
  await expect(page.getByText('Authorized project and document sources', { exact: false })).toBeVisible();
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

test('Developer raycast opens the project from the monitor', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/developer');
  const view = page.locator('[data-scene=ready] canvas');
  await expect(view).toBeVisible({ timeout: 30_000 });
  // The monitor's project title sits in the same fraction of both preview layouts.
  const box = await view.boundingBox();
  if (!box) throw new Error('The workstation has no rendered bounds.');
  await page.mouse.click(box.x + box.width * .42, box.y + box.height * .27);
  await expect(page).toHaveURL(/#sneak-peek$/);
  expect(pageErrors).toEqual([]);
});

test('failure to create a context leaves workstation links usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
      if (String(args[0]).startsWith('webgl')) return null;
      return Reflect.apply(getContext, this, args);
    } as typeof getContext;
  });
  await page.goto('/developer');
  const station = page.locator('figure').filter({ hasText: 'Interactive workstation' });
  await station.getByRole('link', { name: /Sneak-Peek/ }).click();
  await expect(page).toHaveURL(/#sneak-peek$/);
  await expect(station.locator('canvas')).toHaveCount(0);
});
