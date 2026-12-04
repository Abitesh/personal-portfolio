import { test, expect, type Page } from '@playwright/test';
const stage = (page: Page) => page.locator('[data-edit-index]');
async function progress(page: Page, value: number) {
  await page.locator('#editing-journey').evaluate((element, p) => {
    const stage = element.querySelector<HTMLElement>('[data-edit-index]')!;
    scrollTo({ top: scrollY + element.getBoundingClientRect().top + (element.getBoundingClientRect().height - stage.offsetHeight) * p, behavior: 'instant' });
  }, value);
  await expect.poll(() => stage(page).evaluate(element => Number((element as HTMLElement).dataset.journeyProgress))).toBeCloseTo(value, 2);
}
test('five edits, native reversible scroll, continuous ruler, and direction-specific media paths', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/editor#editing-journey');
  const view = stage(page);
  await expect(view).toHaveAttribute('data-edit-index', '0');
  const titles = ['The First Cut','In Motion','Beyond the Frame','A Different Rhythm','The Final Frame'];
  for (const i of [0,1,2,3,4,3,2,1,0]) {
    await progress(page, (i + .5)/5);
    await expect(view).toHaveAttribute('data-edit-index', String(i));
    await expect(view).toHaveAttribute('data-edit-settled','true');
    await expect(view.getByRole('heading', { name: titles[i], exact: true })).toBeVisible();
    await expect(view.locator('[data-track=V1] button[aria-pressed=true]')).toHaveCount(1);
    await expect(view.locator('[data-track=V2] button[aria-pressed=true]')).toHaveCount(1);
    await expect(view.locator('video')).toHaveCount(1);
  }
  await progress(page,.03); const x = (await view.locator('[data-editor-playhead]').boundingBox())!.x;
  await progress(page,.11); expect((await view.locator('[data-editor-playhead]').boundingBox())!.x).toBeGreaterThan(x);
  await view.getByRole('button', { name: 'Photo 5: The Final Frame' }).click();
  await expect(view).toHaveAttribute('data-edit-index','4');
  await page.locator('#editing-process').scrollIntoViewIfNeeded();
  await expect(view.locator('video')).toHaveCount(0);
});
test('preview, on-demand full media, viewer close, focus and scroll restoration', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const full: string[] = []; page.on('request', request => { if (request.url().includes('-full.mp4')) full.push(request.url()); });
  await page.goto('/editor#editing-journey'); await progress(page,.3);
  const view = stage(page); await expect(view).toHaveAttribute('data-edit-settled','true');
  const preview = view.locator('video'); await expect(preview).toHaveCount(1);
  expect(await preview.evaluate((el: HTMLVideoElement) => el.muted && el.loop && el.playsInline)).toBe(true);
  expect(full).toEqual([]);
  const trigger = view.getByRole('button',{name:'Open full video: In Motion'});
  const before = await page.evaluate(() => scrollY); await trigger.click();
  const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible();
  await expect(dialog.locator('video[controls]')).toHaveCount(1);
  await expect.poll(() => full.length).toBeGreaterThan(0);
  await expect(view.locator('video')).toHaveCount(0);
  await page.keyboard.press('Escape'); await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused(); await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(before,0);
  await expect(view).toHaveAttribute('data-edit-index','1'); await expect(view.locator('video')).toHaveCount(1);
});
test('contact is honest, validates email and follows workflow', async ({ page }) => {
  await page.goto('/editor#editor-contact');
  const contact = page.locator('#editor-contact');
  await expect(contact.getByRole('heading',{name:'Want an edit?'})).toBeVisible();
  const email = contact.getByRole('textbox',{name:'Your email address'});
  await email.fill('invalid'); await contact.getByRole('button',{name:'Get Started'}).click();
  expect(await email.evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
  await email.fill('review@example.com'); await contact.getByRole('button',{name:'Get Started'}).click();
  await expect(contact.getByRole('status')).toContainText('No inquiry has been sent');
  await expect(contact.locator('a[href^="mailto:"],a[href^="tel:"]')).toHaveCount(0);
  expect(await contact.evaluate(el => Boolean(el.previousElementSibling?.id === 'editing-process'))).toBe(true);
});
test('responsive journey fits viewport with 35/65 desktop split and no overlap', async ({ page }, info) => {
  const sizes = info.project.use.hasTouch ? [[390,844],[320,568],[844,390]] : [[1440,900],[1280,720],[1280,600],[1024,768],[768,1024]];
  await page.goto('/editor#editing-journey');
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height}); await progress(page,.1);
    const view = stage(page); const bounds = await view.boundingBox();
    expect(bounds!.height).toBe(height);
    if(width > 820 || width > height) expect(await view.evaluate(el => el.firstElementChild!.getBoundingClientRect().width / el.getBoundingClientRect().width)).toBeCloseTo(.35,2);
    await expect(view.getByRole('group',{name:'Editing journey timeline'})).toBeInViewport();
    await expect(view.getByRole('button',{name:'Open full video: The First Cut'})).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
