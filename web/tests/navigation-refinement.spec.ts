import { test, expect } from '@playwright/test';

test('clean navigation drawer supports keyboard dismissal', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Chapters', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Sakura-dori / Yokohama', { exact: true })).toHaveCount(0);

  const toggle = page.getByRole('button', { name: 'Open navigation' });
  await toggle.click();

  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Designer', exact: true })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'About', exact: true })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();

  await toggle.click();
  await menu.getByRole('link', { name: 'Resume', exact: true }).click();
  await expect(page).toHaveURL(new RegExp('/resume$'));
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

  await page.getByRole('navigation', { name: 'Portfolio footer worlds' })
    .getByRole('link', { name: 'Video Editor', exact: true }).click();

  await expect(transition).toHaveAttribute('data-world', 'editor');
  await expect(page).toHaveURL(new RegExp('/editor$'));
  await expect(transition).toHaveAttribute('data-active', 'false');
});
