import { test, expect, type Page } from '@playwright/test';

const opening = (page: Page) => page.locator('[data-cinematic-state]');
const header = (page: Page) => page.locator('.site-header');
async function choose(page: Page, label: 'Home' | 'Worlds') {
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(page.locator('.site-header')).toHaveAttribute('data-tone', /^(dark|light)$/);
  await nav.getByRole('button', { name: 'Open navigation' }).click();
  await nav.getByRole('link', { name: label, exact: true }).click();
  await expect(nav.locator('#site-menu')).toBeHidden();
}
async function expectHome(page: Page) {
  await expect(page).toHaveURL(/\/$/);
  await expect(opening(page)).toHaveAttribute('data-homepage-navigation-ready', 'true');
  await expect.poll(() => page.evaluate(() => Math.abs(scrollY))).toBeLessThan(2);
}
async function expectWorlds(page: Page) {
  await expect(page).toHaveURL(/\/#worlds$/);
  await expect(opening(page)).toHaveAttribute('data-homepage-navigation-ready', 'true');
  const index = page.locator('#worlds');
  await expect.poll(() => index.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(3);
  const heading = index.getByRole('heading', { name: 'One mind. Four worlds.' });
  await expect(heading).toBeInViewport();
  await expect(index.locator('.world-link').first()).toBeInViewport();
  await expect.poll(() => opening(page).evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThan(3);
  await expect(header(page)).toHaveAttribute('data-tone', 'dark');
  await expect(header(page).locator('.menu-toggle span').first()).toHaveCSS('background-color', 'rgb(23, 23, 23)');
}

test('Home and Worlds remain separate from every route and fit the menu', async ({ page }) => {
  test.setTimeout(120_000);
  for (const route of ['/designer', '/editor', '/developer', '/volleyball', '/about', '/resume', '/contact']) {
    await page.goto(route);
    await choose(page, 'Worlds');
    await expectWorlds(page);
    await page.goto(route);
    await choose(page, 'Home');
    await expectHome(page);
  }
});

test('homepage controls use exact landing positions, direct links and history', async ({ page }) => {
  await page.goto('/');
  await expectHome(page);
  await choose(page, 'Home');
  await expectHome(page);
  await choose(page, 'Worlds');
  await expectWorlds(page);
  await choose(page, 'Home');
  await expectHome(page);
  await page.goBack();
  await expectWorlds(page);
  await page.goForward();
  await expectHome(page);
  await opening(page).getByRole('link', { name: 'Skip intro', exact: true }).click();
  await expectWorlds(page);
  await page.reload();
  await expectWorlds(page);
  await page.goto('/#worlds');
  await expectWorlds(page);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  // A short footer may not reach the top-right sampling point even at the
  // document end; assert its tone only if it actually lies behind the menu.
  const footerBehindMenu = await page.locator('footer').last().evaluate(el => el.getBoundingClientRect().top <= 24);
  if (footerBehindMenu) {
    await expect(header(page)).toHaveAttribute('data-tone', 'light');
    await expect(header(page).locator('.menu-toggle span').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  }
  await choose(page, 'Worlds');
  await expectWorlds(page);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await choose(page, 'Home');
  await expectHome(page);
});
