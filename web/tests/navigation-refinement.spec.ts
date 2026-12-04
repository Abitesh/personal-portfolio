import { test, expect } from '@playwright/test';

test('minimal navigation is horizontal, transparent and keyboard accessible', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Chapters', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Sakura-dori / Yokohama', { exact: true })).toHaveCount(0);

  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  const toggle = nav.getByRole('button');
  const menu = nav.locator('#site-menu');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeHidden();
  await expect(toggle).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(toggle).toHaveCSS('border-top-width', '0px');
  await expect(toggle.locator('span')).toHaveCount(3);

  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('link')).toHaveText(['Home', 'Worlds', 'About', 'Resume']);
  await expect(page.getByRole('dialog', { name: 'Menu' })).toHaveCount(0);

  const bounds = await menu.boundingBox();
  const button = await toggle.boundingBox();
  expect(bounds).not.toBeNull();
  expect(button).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(button!.x + 1);
  expect(button!.x + button!.width).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  expect(Math.abs(bounds!.y + bounds!.height / 2 - button!.y - button!.height / 2)).toBeLessThan(2);
  await expect(menu).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');

  await page.keyboard.press('Tab');
  await expect(menu.getByRole('link', { name: 'Home', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();

  await toggle.click();
  await page.mouse.click(8, 100);
  await expect(menu).toBeHidden();
  await toggle.click();
  await menu.getByRole('link', { name: 'Resume', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('/resume$'));
  await expect(menu).toBeHidden();
});

test('opening shortcuts retain their destinations without boxes', async ({ page }) => {
  await page.goto('/');
  const opening = page.getByRole('region', { name: 'Opening cinematic' });
  for (const [label, href] of [['Skip intro', '#worlds'], ['Recruiter mode', '/resume']]) {
    const link = opening.getByRole('link', { name: label, exact: true });
    await expect(link).toHaveAttribute('href', href);
    await expect(link).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(link).toHaveCSS('border-top-width', '0px');
  }
});

test('world index and footer share the expansion overlay', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/scene.json', route => route.abort());

  await page.goto('/');
  const transition = page.locator('[data-world-transition]');

  await page.locator('#worlds').getByRole('link', { name: /Designer/ }).click();
  await expect(transition).toHaveAttribute('data-world', 'designer');
  await expect(page).toHaveURL(new RegExp('/designer$'));
  await expect(transition).toHaveAttribute('data-active', 'false');
  await page.getByRole('button', { name: 'Open the Designer book' }).click();
  await expect(page.locator('[data-book-phase]')).toHaveCount(0, { timeout: 5000 });

  await page.getByRole('navigation', { name: 'Portfolio footer worlds' })
    .getByRole('link', { name: 'Video Editor', exact: true }).click();

  await expect(transition).toHaveAttribute('data-world', 'editor');
  await expect(page).toHaveURL(new RegExp('/editor$'));
  await expect(transition).toHaveAttribute('data-active', 'false');
});

test('every world has a transparent fixed navigation overlay', async ({ page }) => {
  for (const world of ['designer', 'editor', 'developer', 'volleyball']) {
    await page.goto('/' + world);
    const header = page.locator('.site-header');
    await expect(header).toHaveCSS('position', 'fixed');
    await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(header).toHaveCSS('border-top-width', '0px');
    const button = (await header.getByRole('button', { name: 'Open navigation' }).boundingBox())!;
    expect(button.x + button.width).toBeGreaterThan(page.viewportSize()!.width - 20);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  }
});
