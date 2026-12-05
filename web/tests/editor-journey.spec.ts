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
    for (const i of [1,2,3,4]) {
      await progress(page,(i+.5)/5);
      await expect(view).toHaveAttribute('data-edit-index',String(i));
      const layout = await view.evaluate(el => {
        const heading = el.querySelector<HTMLElement>('[data-photo-heading][aria-hidden=false]')!;
        const text = heading.firstElementChild!.getBoundingClientRect();
        const meta = el.querySelector<HTMLElement>('[data-edit-metadata][aria-hidden=false]')!;
        const timeline = el.querySelector('[data-editor-ruler]')!.getBoundingClientRect();
        return { headingWidth: text.width, available: heading.clientWidth, metadataBottom: meta.getBoundingClientRect().bottom, rulerTop: timeline.top };
      });
      expect(layout.headingWidth).toBeLessThanOrEqual(layout.available+1);
      expect(layout.metadataBottom).toBeLessThanOrEqual(layout.rulerTop+1);
    }
  }
});

test('fractional motion freezes, reverses without flashing and keeps media and typography coordinated', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/editor#editing-journey');
  const view = stage(page);
  const sample = () => view.evaluate(el => {
    const index = Number((el as HTMLElement).dataset.editIndex);
    const layers = Array.from(el.querySelectorAll<HTMLElement>('[data-journey-layer]'));
    const photo = layers.find(node => node.dataset.journeyLayer === 'photo' && Number(node.dataset.editSlot) === index)!;
    const video = layers.find(node => node.dataset.journeyLayer === 'video' && Number(node.dataset.editSlot) === index)!;
    return { index, direction: (el as HTMLElement).dataset.journeyDirection, progress: (el as HTMLElement).dataset.journeyProgress,
      photo: photo.style.transform, video: video.style.transform, opacity: Number(photo.style.opacity),
      visiblePhotos: layers.filter(node => node.dataset.journeyLayer === 'photo' && Number(node.style.opacity) > .001).length,
      visibleVideos: layers.filter(node => node.dataset.journeyLayer === 'video' && Number(node.style.opacity) > .001).length,
      left: (el as HTMLElement).style.getPropertyValue('--left'), heading: (el as HTMLElement).dataset.headingProgress,
      title: (el as HTMLElement).dataset.titleProgress, description: (el as HTMLElement).dataset.descriptionProgress };
  });
  await expect(view.getByText('THE EDITING JOURNEY', { exact: true })).toBeVisible();
  await expect(view.getByText('02 / VIDEO EDITOR', { exact: true })).toHaveCount(0);
  await progress(page,.1);
  await progress(page,.207);
  await expect(view).toHaveAttribute('data-edit-settled','false');
  const before = await sample();
  expect(before.opacity).toBeGreaterThan(0); expect(before.opacity).toBeLessThan(1);
  expect(before.visiblePhotos).toBe(1); expect(before.visibleVideos).toBe(1);
  // The former independent 560ms animation would continue after this pause.
  await page.waitForTimeout(750);
  expect(await sample()).toEqual(before);
  await progress(page,.205);
  await expect(view).toHaveAttribute('data-journey-direction','-1');
  const reversed = await sample();
  expect(reversed.visiblePhotos).toBeLessThanOrEqual(1); expect(reversed.visibleVideos).toBeLessThanOrEqual(1);
  expect(Math.abs(reversed.opacity - before.opacity)).toBeLessThan(.35);
  await page.waitForTimeout(400); expect(await sample()).toEqual(reversed);
  const headings = ['AUTHENTIC.','EXPRESSIVE.','CURIOUS.','INSTINCTIVE.','EVOLVING.'];
  for (const i of [0,3,4,2,1,0]) {
    await progress(page,(i+.5)/5);
    await expect(view).toHaveAttribute('data-edit-index',String(i));
    await expect(view).toHaveAttribute('data-edit-settled','true');
    await expect(view.getByRole('heading',{ name: headings[i], exact: true })).toBeVisible();
    await expect(view.locator('[data-photo-heading][aria-hidden=false]')).toHaveCount(1);
    await expect(view.locator('[data-edit-metadata][aria-hidden=false]')).toHaveCount(1);
    expect((await sample()).opacity).toBe(1);
  }
});

test('timeline ruler, captured playhead drag, keyboard and native scroll use the same fractional position', async ({ page }, info) => {
  await page.goto('/editor#editing-journey');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const view = stage(page), ruler = view.locator('[data-editor-ruler]');
  const head = view.getByRole('slider', { name: 'Editing journey progress' });
  const read = () => view.evaluate(el => Number((el as HTMLElement).dataset.journeyProgress));
  const expectPosition = async (value: number) => {
    await expect.poll(read).toBeCloseTo(value,2);
    await expect.poll(() => page.locator('#editing-journey').evaluate(el => {
      const stage = el.querySelector<HTMLElement>('[data-edit-index]')!;
      return Math.max(0,Math.min(1,-el.getBoundingClientRect().top/(el.getBoundingClientRect().height-stage.offsetHeight)));
    })).toBeCloseTo(value,2);
  };
  await progress(page,.1);
  const rect = (await ruler.boundingBox())!;
  const x = (p: number) => rect.x + rect.width * p, y = rect.y + rect.height / 2;
  const click = async (p: number) => {
    if (info.project.use.hasTouch) await page.touchscreen.tap(x(p),y);
    else await page.mouse.click(x(p),y);
    await expectPosition(p);
  };
  await click(.25); await click(.72);
  const touch = info.project.use.hasTouch ? await page.context().newCDPSession(page) : null;
  const down = async (px: number, py: number) => {
    if (touch) await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:px,y:py}]});
    else { await page.mouse.move(px,py); await page.mouse.down(); }
  };
  const move = async (px: number, py: number) => {
    if (touch) await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:px,y:py}]});
    else await page.mouse.move(px,py);
  };
  const up = async () => { if (touch) await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); else await page.mouse.up(); };
  // Grab the line, then leave its hit area while the pointer is captured.
  const handle = (await head.boundingBox())!;
  expect(handle.width).toBeGreaterThanOrEqual(20);
  await down(x(.72), y);
  await move(x(.43), y-28); await expectPosition(.43);
  await move(x(.91), y-28); await expectPosition(.91);
  await move(x(.207), y-28); await expectPosition(.207);
  await up(); await expectPosition(.207);
  await page.waitForTimeout(700); await expectPosition(.207);
  // Ruler drag begins away from the playhead and seeks an arbitrary position.
  await down(x(.55),y); await expectPosition(.55);
  await move(x(.34),y); await expectPosition(.34); await up();
  if (touch) await touch.detach();
  await head.focus(); await page.keyboard.press('End'); await expectPosition(1);
  await page.keyboard.press('Home'); await expectPosition(0);
  await page.keyboard.press('ArrowRight'); await expectPosition(.01);
  await view.getByRole('button',{name:'Edit 4: A Different Rhythm'}).click(); await expectPosition(.7);
  await expect(view).toHaveAttribute('data-edit-settled','true');
  await progress(page,.76); await expectPosition(.76);
  await expect.poll(async () => Number(await head.getAttribute('aria-valuenow'))).toBeCloseTo(76,0);
  await page.locator('#editing-process').scrollIntoViewIfNeeded();
  await expect(view.locator('video')).toHaveCount(0);
});

test('studio removes redundant fallback link and contact leads directly to shared footer', async ({ page }) => {
  await page.goto('/editor');
  await expect(page.locator('#motion-studio').getByRole('link',{name:/All worlds/})).toHaveCount(0);
  await expect(page.locator('#motion-studio').getByRole('heading',{name:'Every frame tells a story.'})).toBeVisible();
  await expect(page.getByText('Watch the next cut.',{exact:true})).toHaveCount(0);
  const contact = page.locator('#editor-contact');
  await expect(contact).toBeVisible();
  expect(await contact.evaluate(el => el.nextElementSibling === null)).toBe(true);
  await expect(page.getByRole('navigation',{name:'Portfolio footer worlds'})).toBeVisible();
  for (const hash of ['showreel','editing-timeline','selected-edits']) {
    await page.goto(`/editor#${hash}`);
    await expect(stage(page)).toHaveAttribute('data-edit-index','0');
    await expect(stage(page).getByRole('heading',{name:'AUTHENTIC.',exact:true})).toBeVisible();
  }
});
