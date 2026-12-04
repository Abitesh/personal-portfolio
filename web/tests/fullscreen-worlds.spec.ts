import { test, expect } from '@playwright/test';
import { chapterLinks } from '../src/components/world-navigation';

test('existing chapters fill the viewport and can grow without horizontal overflow', async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sizes = info.project.use.hasTouch
    ? [[390, 844], [320, 568], [844, 390]]
    : [[1440, 900], [1280, 720], [1280, 600], [1024, 768], [768, 1024]];
  for (const [route, links] of Object.entries(chapterLinks)) {
    await page.goto(route);
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      for (const { id } of links) {
        const section = page.locator(`#${id}`);
        await expect(section).toHaveCount(1);
        const measured = await section.evaluate(el => ({ height: el.getBoundingClientRect().height, width: el.getBoundingClientRect().width }));
        expect(measured.height, `${route}#${id} ${width}×${height}`).toBeGreaterThanOrEqual(height - 1);
        expect(measured.width).toBeLessThanOrEqual(width + 1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${route} ${width}×${height}`).toBe(width);
    }
  }
});

test('normal-motion Designer stage and apparel regions fit short and narrow screens', async ({ page }, info) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer#posters');
  const sizes = info.project.use.hasTouch ? [[390, 844], [320, 568], [844, 390]] : [[1440, 900], [1280, 600], [768, 1024]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const stage = page.locator('[data-poster-state]');
    await page.locator('#posters').evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
    await expect(stage).toHaveAttribute('data-poster-position', '0.000');
    expect((await stage.boundingBox())!.height).toBe(height);
    await expect(stage.getByRole('button', { name: 'Next poster' })).toBeInViewport();
    const regions = await page.locator('#identity').evaluate(el => {
      const [heading, deck, footer] = Array.from(el.children).map(child => child.getBoundingClientRect());
      return { height: el.getBoundingClientRect().height, headingBottom: heading.bottom, deckTop: deck.top, deckBottom: deck.bottom, footerTop: footer.top };
    });
    expect(regions.height).toBeGreaterThanOrEqual(height - 1);
    expect(regions.headingBottom).toBeLessThanOrEqual(regions.deckTop + 1);
    expect(regions.deckBottom).toBeLessThanOrEqual(regions.footerTop + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
