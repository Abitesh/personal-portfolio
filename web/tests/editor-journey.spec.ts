import { test, expect, type Page } from '@playwright/test';
const stage = (page: Page) => page.locator('[data-edit-index]');
async function readProgress(page: Page) {
  return stage(page).evaluate(el => Number((el as HTMLElement).dataset.journeyProgress));
}
async function expectPosition(page: Page, value: number) {
  await expect.poll(() => readProgress(page)).toBeCloseTo(value, 2);
  await expect.poll(() => page.locator('#editing-journey').evaluate(el => {
    const frame = el.querySelector<HTMLElement>('[data-edit-index]')!;
    return Math.max(0, Math.min(1, -el.getBoundingClientRect().top / (el.getBoundingClientRect().height - frame.offsetHeight)));
  })).toBeCloseTo(value, 2);
}
async function progress(page: Page, value: number) {
  const view = stage(page);
  await expect(view).toHaveAttribute('data-journey-owner', /.+/);
  await expect(view).toHaveAttribute('data-panel-state', /arriving|established/);
  await expect(view).toBeInViewport({ ratio: .98 });
  // Wait for the resize/scroll observer to paint the current measured geometry
  // before reading pointer coordinates. The ruler uses absolute seeking.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const ruler = (await view.locator('[data-editor-ruler]').boundingBox())!;
  const current = await readProgress(page);
  const grab = Math.max(ruler.x + 1, Math.min(ruler.x + ruler.width - 1, ruler.x + ruler.width * current));
  const y = ruler.y + ruler.height / 2;
  await page.mouse.move(grab, y); await page.mouse.down();
  await page.mouse.move(ruler.x + ruler.width * value, y); await page.mouse.up();
  await expectPosition(page, value);
}
const titles = ['The First Cut','In Motion','Beyond the Frame','A Different Rhythm','The Final Frame'];
const headings = ['AUTHENTIC.','EXPRESSIVE.','CURIOUS.','INSTINCTIVE.','EVOLVING.'];
async function arrived(page: Page, slot: number) {
  const view = stage(page);
  await expect(view).toHaveAttribute('data-edit-target', String(slot));
  await expect(view).toHaveAttribute('data-edit-index', String(slot));
  await expect(view).toHaveAttribute('data-edit-settled', 'true', { timeout: 6000 });
  await expect(view.getByRole('heading', { name: titles[slot], exact: true })).toBeVisible();
  await expect(view.getByRole('heading', { name: headings[slot], exact: true })).toBeVisible();
  await expect(view.locator('[data-track=V1] button[aria-pressed=true]')).toHaveCount(1);
  await expect(view.locator('[data-track=V2] button[aria-pressed=true]')).toHaveCount(1);
  await expect(view.locator('video')).toHaveCount(1);
  await expect(view.locator('video')).toHaveAttribute('aria-label', `${titles[slot]} short preview`);
}
async function wheel(page: Page, delta: number) {
  const bounds = (await stage(page).boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width * .15, Math.max(10, bounds.y + bounds.height * .5));
  await page.mouse.wheel(0, delta);
}
test('ordinary scroll moves one edit at a time and settles in the intended direction', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/editor#editing-journey');
  await progress(page,.1); await arrived(page,0);
  const view = stage(page);
  const before = await view.getAttribute('data-edit-transition');
  await wheel(page,4); await page.waitForTimeout(350);
  expect(await view.getAttribute('data-edit-transition')).toBe(before); await expectPosition(page,.1);
  for (const i of [1,2,3,4,3,2,1,0]) {
    await wheel(page, i > Number(await view.getAttribute('data-edit-index')) ? 60 : -60);
    await expect(view).toHaveAttribute('data-edit-target',String(i));
    await arrived(page,i); await expectPosition(page,(i+.5)/5);
  }
  // An entire inertial burst remains one gesture, even when it is larger than a clip.
  await progress(page,.3); await arrived(page,1);
  const burstBounds = (await view.boundingBox())!;
  await page.mouse.move(burstBounds.x + burstBounds.width * .15, Math.max(10, burstBounds.y + burstBounds.height * .5));
  // Keep the pointer stationary during one physical-style burst. Repeated
  // bounding-box reads and pointer moves can insert unrelated scheduler gaps.
  for (let i=0;i<6;i++) { await page.mouse.wheel(0,220); await page.waitForTimeout(25); }
  await arrived(page,2); await expectPosition(page,.5);
  await wheel(page,80); await expect(view).toHaveAttribute('data-edit-target','3');
  await wheel(page,-80); await arrived(page,2); await expectPosition(page,.5);
  await progress(page,.9); await arrived(page,4);
  await wheel(page,1500); await expect(page.locator('#editing-process')).toBeInViewport();
  await expect(view.locator('video')).toHaveCount(0);
  await page.goto('/editor#motion-studio'); await page.goto('/editor#editing-journey'); await progress(page,.1); await arrived(page,0);
  await wheel(page,-1500); await expect(view).toHaveAttribute('data-navigation-target','-1');
  await expect.poll(() => page.locator('[data-editor-cover]').evaluate(el => el.getBoundingClientRect().top)).toBeCloseTo(0,0);
  await expect(view).toHaveAttribute('data-panel-state','waiting');
});
test('preview, on-demand full media, viewer close, focus and scroll restoration', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const full: string[] = []; page.on('request', request => { if (request.url().includes('-full.mp4')) full.push(request.url()); });
  await page.goto('/editor#editing-journey'); await progress(page,.273);
  const view = stage(page); await arrived(page,1);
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
  await expectPosition(page,.273);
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
  await progress(page,.1); await arrived(page,0);
  let retained = .1;
  for (const [width,height] of sizes) {
    const serial = await stage(page).getAttribute('data-edit-transition');
    await page.setViewportSize({width,height});
    await expectPosition(page,retained);
    await expect(stage(page)).toBeInViewport({ ratio: .98 });
    expect(await stage(page).getAttribute('data-edit-transition')).toBe(serial);
    await progress(page,.1); await arrived(page,0);
    const view = stage(page); const bounds = await view.boundingBox();
    expect(bounds!.height).toBe(height);
    const ratio = await view.evaluate(el => (el.closest('section')!.getBoundingClientRect().height - el.getBoundingClientRect().height) / (5 * el.getBoundingClientRect().height));
    expect(ratio).toBeCloseTo(.6,2);
    await expect(view.getByText('PERSONAL PERSPECTIVE', { exact: true })).toHaveCount(0);
    if(width > 820 || width > height) expect(await view.evaluate(el => el.firstElementChild!.getBoundingClientRect().width / el.getBoundingClientRect().width)).toBeCloseTo(.35,2);
    await expect(view.getByRole('group',{name:'Editing journey timeline'})).toBeInViewport();
    await expect(view.getByRole('button',{name:'Open full video: The First Cut'})).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    for (const i of [1,2,3,4]) {
      await progress(page,(i+.5)/5);
      await arrived(page,i);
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
    // Preserve a non-centre fraction across the next responsive resize.
    retained = .827; await progress(page,retained); await arrived(page,4);
  }
});

test('manual fractions finish automatically, direct jumps hand over only current and requested edits', async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/editor#editing-journey');
  const view = stage(page);
  await progress(page,.1); await arrived(page,0);
  await expect(view.getByText('THE EDITING JOURNEY', { exact: true })).toBeVisible();
  await expect(view.getByText('02 / VIDEO EDITOR', { exact: true })).toHaveCount(0);
  for (const [from,to] of [[0,2],[2,0],[0,4],[4,1],[1,3],[3,0]]) {
    await arrived(page,from);
    const log = await view.evaluate(el => {
      const original = el.querySelector('video');
      const trace: { slot: number; photoSlot: number; photoPhase: string; videoPhase: string; photoY: number; videoX: number; photoScale: number; videoScale: number; photoOpacity: number; photos: number; videos: number; oldPreview: boolean; videoOpacity: number }[] = [];
      const capture = () => {
        const frame = el as HTMLElement, slot = Number(frame.dataset.editIndex), photoSlot = Number(frame.dataset.photoIndex);
        const photo = frame.querySelector<HTMLElement>(`[data-journey-layer=photo][data-edit-slot="${photoSlot}"]`)!;
        const video = frame.querySelector<HTMLElement>(`[data-journey-layer=video][data-edit-slot="${slot}"]`)!;
        // CSSOM normalizes units and whitespace; inspect actual computed poses.
        const pm = new DOMMatrixReadOnly(getComputedStyle(photo).transform);
        const vm = new DOMMatrixReadOnly(getComputedStyle(video).transform);
        trace.push({ slot, photoSlot, photoPhase: frame.dataset.photoPhase || '', videoPhase: frame.dataset.videoPhase || '',
          photoY: pm.m42, videoX: vm.m41, photoScale: pm.m11, videoScale: vm.m11, photoOpacity: Number(photo.style.opacity),
          oldPreview: Boolean(original?.isConnected), videoOpacity: Number(video.style.opacity),
          photos: Array.from(frame.querySelectorAll<HTMLElement>('[data-journey-layer=photo]')).filter(node => Number(node.style.opacity) > .001).length,
          videos: Array.from(frame.querySelectorAll<HTMLElement>('[data-journey-layer=video]')).filter(node => Number(node.style.opacity) > .001).length });
      };
      const observer = new MutationObserver(capture); observer.observe(el, { attributes: true, attributeFilter: ['data-video-entrance','data-heading-progress','data-photo-phase','data-video-phase'] });
      Object.assign(el, { __journeyTrace: trace, __journeyObserver: observer }); capture();
      return trace.length;
    });
    expect(log).toBe(1);
    await view.getByRole('button',{name:`Edit ${to+1}: ${titles[to]}`}).click();
    await arrived(page,to); await expectPosition(page,(to+.5)/5);
    const trace = await view.evaluate(el => {
      const tracked = el as HTMLElement & { __journeyTrace: {slot:number;photoSlot:number;photoPhase:string;videoPhase:string;photoY:number;videoX:number;photoScale:number;videoScale:number;photoOpacity:number;photos:number;videos:number;oldPreview:boolean;videoOpacity:number}[]; __journeyObserver: MutationObserver };
      tracked.__journeyObserver.disconnect(); return tracked.__journeyTrace;
    });
    expect(trace.every(frame => [from,to].includes(frame.slot) && [from,to].includes(frame.photoSlot) && frame.photos <= 1 && frame.videos <= 1)).toBe(true);
    expect(trace.some(frame => frame.photoSlot === from && frame.photoPhase === 'exit' && frame.photoY > 0 && frame.photoScale < 1 && frame.photoScale >= .699 && frame.photoOpacity > 0 && frame.photoOpacity < 1)).toBe(true);
    expect(trace.some(frame => frame.photoSlot === to && frame.photoPhase === 'enter' && frame.photoY > 0 && frame.photoScale >= .799 && frame.photoScale < 1)).toBe(true);
    expect(trace.some(frame => frame.slot === from && frame.videoPhase === 'exit' && frame.videoX > 0 && frame.videoScale >= .799 && frame.videoScale < 1)).toBe(true);
    expect(trace.some(frame => frame.slot === to && frame.videoPhase === 'enter' && frame.videoX > 0 && frame.videoScale >= .799 && frame.videoScale < 1)).toBe(true);
    expect(trace.some(frame => frame.slot === from && frame.videoPhase === 'exit' && frame.videoOpacity > .1 && frame.oldPreview)).toBe(true);
  }
  for (const [p,slot] of [[.273,1],[.473,2],[.827,4]]) {
    await progress(page,p); await arrived(page,slot); await expectPosition(page,p);
    const retained = await readProgress(page);
    await page.waitForTimeout(700); await expectPosition(page,p);
    expect(await readProgress(page)).toBe(retained);
    const serial = await view.getAttribute('data-edit-transition');
    await progress(page,p+.015); await arrived(page,slot);
    expect(await view.getAttribute('data-edit-transition')).toBe(serial);
  }
  await progress(page,.38); await arrived(page,1);
  await progress(page,.42); await arrived(page,2);
  await progress(page,.38); await arrived(page,1);
  await progress(page,.473); await arrived(page,2); await wheel(page,60); await arrived(page,3); await expectPosition(page,.7);
  // Retarget before a previous destination can finish entering.
  await progress(page,.1); await arrived(page,0);
  await view.getByRole('button',{name:'Edit 3: Beyond the Frame'}).click();
  await view.getByRole('button',{name:'Edit 5: The Final Frame'}).click();
  await arrived(page,4); await expectPosition(page,.9);
  const serial = await view.getAttribute('data-edit-transition');
  const active = view.getByRole('button',{name:'Edit 5: The Final Frame'});
  await active.click({position:{x:4,y:10}}); await arrived(page,4);
  expect(await view.getAttribute('data-edit-transition')).toBe(serial);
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
  await down(x(.72), handle.y + handle.height / 2);
  await move(x(.43), y-28); await expectPosition(.43);
  await move(x(.91), y-28); await expectPosition(.91);
  await move(x(.473), y-28); await expectPosition(.473);
  await up(); await expectPosition(.473);
  await arrived(page,2); await expectPosition(.473);
  await page.waitForTimeout(700); await expectPosition(.473);
  await page.evaluate(() => scrollTo({ top: scrollY + 16, behavior: 'instant' }));
  await expectPosition(.473);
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
  await wheel(page,70); await arrived(page,4); await expectPosition(.9);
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
  await progress(page,.473); await arrived(page,2);
  await page.reload();
  await arrived(page,0); await expectPosition(page,0);
  // Catch a late browser scroll restoration after the legacy hash is aligned.
  await page.waitForTimeout(950); await expectPosition(page,0);
  // Legacy URLs explicitly reset to Edit 01 even when the browser restores
  // an obsolete saved position after the initial short arrival window.
  await page.locator('#editing-journey').evaluate(el => {
    const frame = el.querySelector<HTMLElement>('[data-edit-index]')!;
    scrollTo({ top: scrollY + el.getBoundingClientRect().top + .473 * (el.getBoundingClientRect().height - frame.offsetHeight), behavior: 'instant' });
  });
  await expectPosition(page,0); await arrived(page,0);
  await progress(page,.473); await arrived(page,2);
});

test('blank stage stays within viewport and direct Journey entry recovers late anchor restoration', async ({ page }) => {
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/about');
    await page.goto('/editor');
    const view = stage(page);
    await expect(view).toHaveAttribute('data-journey-owner', /.+/);
    await expect(view).toHaveAttribute('data-panel-state', 'waiting');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
    await page.goto('/editor#editing-journey');
    await arrived(page, 0);
    // Reproduce a browser applying an old scroll position after an explicit
    // chapter request, before the initial arrival frame is painted.
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('portfolio:chapter', { detail: 'editing-journey' }));
      window.scrollBy({ top: -48, behavior: 'instant' });
    });
    await expect.poll(() => page.locator('#editing-journey').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThanOrEqual(2);
    await arrived(page, 0);
    await expectPosition(page, 0);
    await expect(view.getByRole('heading', { name: 'AUTHENTIC.', exact: true })).toBeVisible();
    await expect(view.getByRole('heading', { name: 'The First Cut', exact: true })).toBeVisible();
    await expect(view.getByRole('group', { name: 'Editing journey timeline' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  }
});

test('native keyboard and touch gestures settle while timeline keyboard remains fractional', async ({ page }, info) => {
  await page.goto('/editor#editing-journey');
  await progress(page,.3); await arrived(page,1);
  const view = stage(page);
  if (info.project.use.hasTouch) {
    const session = await page.context().newCDPSession(page);
    const bounds = (await view.boundingBox())!;
    const x = bounds.x + bounds.width * .15, y = bounds.y + bounds.height * .45;
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for (const dy of [20,40,65,90]) {
      await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-dy}]});
      await page.waitForTimeout(20);
    }
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await session.detach();
  } else {
    await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
    await page.keyboard.press('PageDown');
  }
  await arrived(page,2); await expectPosition(page,.5);
  const head = view.getByRole('slider',{name:'Editing journey progress'});
  await head.focus(); await page.keyboard.press('ArrowRight'); await expectPosition(page,.51);
  await page.waitForTimeout(700); await expectPosition(page,.51); await arrived(page,2);
});


test('rapid consecutive gestures retarget before media completion without inertial skipping', async ({ page }) => {
  test.setTimeout(35_000);
  await page.emulateMedia({reducedMotion:'no-preference'}); await page.goto('/editor#editing-journey');
  await progress(page,.1); await arrived(page,0);
  const view=stage(page);
  // The second input arrives well before a 450ms settle or the incoming
  // typography can finish. Only an input gap, not edit completion, separates it.
  await wheel(page,65); await expect(view).toHaveAttribute('data-navigation-target','1');
  for(let i=0;i<4;i++){ await wheel(page,35); await page.waitForTimeout(18); }
  await expect(view).toHaveAttribute('data-navigation-target','1');
  await page.waitForTimeout(135); await wheel(page,90); await expect(view).toHaveAttribute('data-navigation-target','2');
  await expect(view).toHaveAttribute('data-edit-settled','false'); await arrived(page,2); await expectPosition(page,.5);
  await wheel(page,80); await expect(view).toHaveAttribute('data-navigation-target','3');
  await page.waitForTimeout(135); await wheel(page,80); await expect(view).toHaveAttribute('data-navigation-target','4');
  await arrived(page,4); await expectPosition(page,.9);
  await wheel(page,-80); await expect(view).toHaveAttribute('data-navigation-target','3');
  await page.waitForTimeout(135); await wheel(page,-80); await expect(view).toHaveAttribute('data-navigation-target','2');
  await arrived(page,2); await expectPosition(page,.5);
  await wheel(page,-80); await expect(view).toHaveAttribute('data-navigation-target','1');
  await page.waitForTimeout(135); await wheel(page,-80); await expect(view).toHaveAttribute('data-navigation-target','0');
  await arrived(page,0); await expectPosition(page,.1);
  await wheel(page,80); await expect(view).toHaveAttribute('data-navigation-target','1');
  await wheel(page,-80); await expect(view).toHaveAttribute('data-navigation-target','0'); await arrived(page,0);
  await wheel(page,-80); await expect(view).toHaveAttribute('data-navigation-target','-1');
  await expect.poll(()=>page.locator('[data-editor-cover]').evaluate(el=>el.getBoundingClientRect().top)).toBeCloseTo(0,0);
});

test('Studio cover rises over stationary studio, arrives blank first and reverses after content exit', async ({ page }) => {
  test.setTimeout(30_000);
  await page.emulateMedia({reducedMotion:'no-preference'}); await page.goto('/editor');
  const view=stage(page), studio=page.locator('#motion-studio');
  await expect(view).toHaveAttribute('data-panel-state','waiting');
  await expect(view).toHaveAttribute('data-journey-owner', /.+/);
  await expect(page.locator('[data-editor-intro]')).toHaveAttribute('data-editor-intro','entered');
  expect(await studio.locator('[data-editor-intro] h1 span[style*="--delay"]').first().evaluate(el=>getComputedStyle(el).animationName)).not.toBe('none');
  // Short mobile studios may exceed a viewport. Start at their last full
  // screen, which is the measured beginning of the covering interval.
  await page.locator('#editing-journey').evaluate(el=>scrollTo({top:scrollY+el.getBoundingClientRect().top-innerHeight,behavior:'instant'}));
  const start=await studio.evaluate(el=>el.getBoundingClientRect().top);
  const size=page.viewportSize()!; await page.mouse.move(size.width*.15,size.height*.5);
  await page.mouse.wheel(0,Math.round(size.height*.2));
  await expect(view).toHaveAttribute('data-panel-state','covering');
  expect(Math.abs((await studio.evaluate(el=>el.getBoundingClientRect().top))-start)).toBeLessThan(3);
  await expect(view.getByText('映像 / MOTION WORK',{exact:true})).toBeHidden();
  await expect(view.locator('video')).toHaveCount(0);
  // Reverse before arrival, then enter again using one large burst.
  await page.mouse.wheel(0,-Math.round(size.height*.2));
  await expect(view).toHaveAttribute('data-navigation-target','-1');
  await expect.poll(()=>page.locator('[data-editor-cover]').evaluate(el=>el.getBoundingClientRect().top)).toBeCloseTo(0,0);
  await page.locator('#editing-journey').evaluate(el=>scrollTo({top:scrollY+el.getBoundingClientRect().top-innerHeight,behavior:'instant'}));
  await page.waitForTimeout(140);
  await view.evaluate(el=>{
    const frame=el as HTMLElement;
    const observer=new MutationObserver(()=>{
      if(frame.dataset.panelState!=='arriving') return;
      frame.dataset.testFirstArrival=JSON.stringify({progress:frame.dataset.panelProgress, chrome:Number(frame.style.getPropertyValue('--journey-chrome')), heading:Number(frame.dataset.headingProgress), title:Number(frame.dataset.titleProgress)});
      observer.disconnect();
    });
    observer.observe(frame,{attributes:true,attributeFilter:['data-panel-state']});
  });
  await page.mouse.wheel(0,size.height*3); await expect(view).toHaveAttribute('data-navigation-target','0');
  await expect(view).toHaveAttribute('data-panel-state','arriving');
  await expect(view).toHaveAttribute('data-panel-progress','1.00000');
  await expect(view).toHaveAttribute('data-test-first-arrival', /.+/);
  const first=JSON.parse((await view.getAttribute('data-test-first-arrival'))!);
  expect(first.progress).toBe('1.00000'); expect(first.chrome).toBeLessThan(.2);
  expect(first.heading).toBeLessThan(.2); expect(first.title).toBe(0);
  await arrived(page,0); await expectPosition(page,0);
  await wheel(page,-80); await expect(view).toHaveAttribute('data-panel-state','departing');
  await expect(view).toHaveAttribute('data-panel-progress','1.00000');
  await expect.poll(()=>page.locator('[data-editor-cover]').evaluate(el=>el.getBoundingClientRect().top)).toBeCloseTo(0,0);
  await expect(view).toHaveAttribute('data-panel-state','waiting');
});

test('Editor menu lands directly and cancels pending travel while preserving history routes', async ({ page }) => {
  test.setTimeout(35_000);
  await page.emulateMedia({reducedMotion:'no-preference'}); await page.goto('/editor');
  const view=stage(page);
  const menu=page.getByRole('navigation',{name:'Main navigation'});
  async function chapter(label:string,id:string) {
    await menu.getByRole('button',{name:'Open navigation'}).click();
    await menu.getByRole('link',{name:label,exact:true}).click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    const anchor=id==='motion-studio'?'[data-editor-cover]':`#${id}`;
    await expect.poll(()=>page.locator(anchor).evaluate(el=>el.getBoundingClientRect().top)).toBeCloseTo(0,0);
    await page.waitForTimeout(700);
    await expect.poll(()=>page.locator(anchor).evaluate(el=>el.getBoundingClientRect().top)).toBeCloseTo(0,0);
  }
  await chapter('Workflow','editing-process');
  await expect(view.locator('video')).toHaveCount(0);
  await chapter('Editing Journey','editing-journey'); await arrived(page,0);
  await progress(page,.5); await arrived(page,2); await wheel(page,100);
  await chapter('Workflow','editing-process'); await expect(view.locator('video')).toHaveCount(0);
  await chapter('Editing Journey','editing-journey'); await arrived(page,0);
  await progress(page,.9); await arrived(page,4); await chapter('Studio','motion-studio');
  await page.locator('#editor-contact').scrollIntoViewIfNeeded(); await chapter('Studio','motion-studio');
  await chapter('Workflow','editing-process'); await page.goBack();
  await expect(page).toHaveURL(/#motion-studio$/);
  await expect.poll(()=>page.locator('[data-editor-cover]').evaluate(el=>el.getBoundingClientRect().top)).toBeCloseTo(0,0);
});

test('legacy reload starts at Edit 01 after selection and survives history restoration', async ({ page }) => {
  test.setTimeout(45_000);
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    await page.emulateMedia({ reducedMotion });
    // Start with a real document navigation at the legacy URL in each motion
    // mode, rather than racing a same-document hash change against hydration.
    // The existing day5 test separately exercises entry from /editor.
    await page.goto('about:blank');
    await page.goto('/editor#showreel');
    await arrived(page,0);
    await expect(page).toHaveURL(/#showreel$/);
    const view = stage(page);
    // Next and the browser can choose their own restoration policy. The
    // contract is the actual Edit 01 composition and its document position.
    await expectPosition(page,0);
    const clip = view.getByRole('button', { name: 'Edit 3: Beyond the Frame' });
    await clip.focus();
    await page.keyboard.press('Enter');
    await arrived(page,2); await expectPosition(page,.5);
    await expect(page).toHaveURL(/#showreel$/);
    // Exercise the real reload even when automatic restoration is enabled.
    await page.evaluate(() => { history.scrollRestoration = 'auto'; });
    await page.reload();
    await arrived(page,0); await expectPosition(page,0);
    await expect(page).toHaveURL(/#showreel$/);
    // Exercise a history notification followed by a late native restoration,
    // rather than only a scroll event after the old restoration deadline.
    await page.evaluate(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
      const region = document.getElementById('editing-journey')!;
      const frame = region.querySelector<HTMLElement>('[data-edit-index]')!;
      window.scrollTo({ top: scrollY + region.getBoundingClientRect().top +
        .5 * (region.offsetHeight - frame.offsetHeight), behavior: 'instant' });
    });
    await arrived(page,0); await expectPosition(page,0);
    await clip.focus(); await page.keyboard.press('Enter');
    await arrived(page,2); await expectPosition(page,.5);
  }
});
