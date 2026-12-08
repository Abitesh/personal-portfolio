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
    await expect(link).toHaveText(label);
    await expect(link).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(link).toHaveCSS('border-top-width', '0px');
  }
  const skip = opening.getByRole('link', { name: 'Skip intro', exact: true });
  const recruiter = opening.getByRole('link', { name: 'Recruiter mode', exact: true });
  const toggle = page.locator('.site-header .menu-toggle');
  const bounds = (await toggle.boundingBox())!;
  const skipBounds = (await skip.boundingBox())!;
  const recruiterBounds = (await recruiter.boundingBox())!;
  expect(Math.abs(skipBounds.x + skipBounds.width - bounds.x - bounds.width)).toBeLessThan(1);
  expect(Math.abs(recruiterBounds.x + recruiterBounds.width - bounds.x - bounds.width)).toBeLessThan(1);
  expect(skipBounds.y).toBeGreaterThanOrEqual(bounds.y + bounds.height - 1);
  expect(skipBounds.y - bounds.y - bounds.height).toBeLessThan(12);
  expect(recruiterBounds.y).toBeGreaterThan(skipBounds.y);
  expect(page.viewportSize()!.width - bounds.x - bounds.width).toBeLessThan(20);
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

test('Designer chapter menu bypasses book, visits every section and resets Posters', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer');
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  const toggle = nav.getByRole('button');
  const menu = nav.locator('#site-menu');
  await expect(page.locator('[data-book-phase]')).toHaveCount(1);
  const entries = [['The Designer', 'the-designer'], ['Posters', 'posters'], ['UI/UX', 'interfaces'], ['Branding', 'identity'], ['Leadership', 'leadership'], ['Process', 'process']];
  for (const [label, id] of entries) {
    await toggle.click();
    await expect(menu.getByRole('link')).toHaveText(['Home', 'Worlds', ...entries.map(([name]) => name), 'About Me']);
    await expect(menu.getByRole('link').last()).toHaveAttribute('href', '/about');
    await expect(menu.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', `/designer#${id}`);
    await menu.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.locator('[data-book-phase]')).toHaveCount(0);
    await expect(menu).toBeHidden();
    await expect.poll(() => page.locator(`#${id}`).evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(3);
    await expect(page.locator('[data-world-transition]')).toHaveAttribute('data-active', 'false');
  }
  await toggle.click();
  await menu.getByRole('link', { name: 'Posters', exact: true }).click();
  const stage = page.locator('[data-poster-index]');
  await expect(stage).toHaveAttribute('data-poster-index', '0');
  await stage.getByRole('button', { name: 'Next poster' }).click();
  await expect(stage).toHaveAttribute('data-poster-index', '1');
  await toggle.click();
  await menu.getByRole('link', { name: 'Posters', exact: true }).click();
  await expect(stage).toHaveAttribute('data-poster-index', '0');
  await expect.poll(() => page.locator('#posters').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(3);
  await page.goBack();
  await expect(page.locator('[data-book-phase]')).toHaveCount(0);
  await page.goForward();
  await expect(page).toHaveURL(/#posters$/);
  await expect(page.locator('[data-book-phase]')).toHaveCount(0);
});

test('all other world menus use real anchors and fit the viewport', async ({ page }) => {
  const configurations = [
    ['/editor', ['Home', 'Worlds', 'Studio', 'Editing Journey', 'Workflow', 'About Me']],
    ['/volleyball', ['Home', 'Worlds', 'Volleyball', 'Positions', 'Jersey', 'My Journey', 'About Me']],
    ['/developer', ['Home', 'Worlds', 'Projects', 'Technical interests', 'About Me']],
  ] as const;
  for (const [route, labels] of configurations) {
    await page.goto(route);
    const nav = page.getByRole('navigation', { name: 'Main navigation' });
    const menu = nav.locator('#site-menu');
    const toggle = nav.getByRole('button');
    await toggle.click();
    await expect(menu.getByRole('link')).toHaveText([...labels]);
    await expect(menu.getByRole('link').last()).toHaveAttribute('href', '/about');
    const links = await menu.getByRole('link').evaluateAll(els => els.map(el => el as HTMLAnchorElement).filter(el => el.pathname === location.pathname).map(el => el.hash).filter(Boolean));
    for (const hash of links) await expect(page.locator(hash)).toHaveCount(1);
    const bounds = (await menu.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    for (const [index, hash] of links.entries()) {
      await toggle.click();
      await menu.getByRole('link', { name: labels[index + 2], exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${hash}$`));
      await expect(page.locator(hash)).toBeInViewport();
      await expect(menu).toBeHidden();
    }
  }
});

test('expected WebGL refusal stays on the fallback without renderer exceptions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const noise: string[] = [];
  page.on('console', message => {
    if (message.text().includes('Error creating WebGL context')) noise.push(message.text());
  });
  await page.addInitScript(() => {
    const state = window as unknown as { __refusedWebGL: number };
    state.__refusedWebGL = 0;
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof getContext>) {
      if (String(args[0]).startsWith('webgl')) { state.__refusedWebGL++; return null; }
      return Reflect.apply(getContext, this, args);
    } as typeof getContext;
  });
  for (const route of ['developer', 'editor']) {
    await page.goto('/' + route);
    if (route === 'editor') await expect.poll(() => page.evaluate(() => (window as unknown as { __refusedWebGL: number }).__refusedWebGL)).toBeGreaterThan(0);
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator(route === 'developer' ? '[data-developer-fallback]' : '[data-day5-scene=fallback]')).toBeVisible();
  }
  await page.goto('/volleyball');
  await expect(page.getByRole('heading',{level:1,name:'VOLLEYBALL'})).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __refusedWebGL: number }).__refusedWebGL)).toBe(0);
  expect(noise).toEqual([]);
});
