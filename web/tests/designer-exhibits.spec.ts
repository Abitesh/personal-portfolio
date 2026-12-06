import { test, expect } from '@playwright/test';

test('Designer book opens in place and reveals the existing hero', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer');
  const opener = page.getByRole('button', { name: 'Open the Designer book', exact: true });
  await expect(opener).toBeVisible();
  const intro = page.locator('[data-book-phase]');
  const viewport = page.viewportSize()!;
  await expect(intro).toHaveAttribute('data-book-phase', 'closed');
  expect(await intro.boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
  await page.mouse.move(viewport.width / 2, viewport.height / 2);
  await page.mouse.wheel(0, 1600);
  await page.keyboard.press('PageDown');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(intro).toHaveAttribute('data-book-phase', 'closed');
  await expect(page.getByRole('button', { name: /Skip opening/ })).toHaveCount(0);
  // The corner outside the book is also an activation target.
  await opener.click({ position: { x: 20, y: viewport.height - 30 } });
  await expect(page.locator('[data-book-phase]')).toHaveCount(0, { timeout: 5000 });
  await expect(page.getByRole('heading', { level: 1, name: 'Design is my language.' })).toBeVisible();
  await expect(page).toHaveURL(/\/designer$/);
});

test('Designer book supports keyboard activation and deep links bypass it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer');
  await expect(page.locator('[data-book-hydrated]')).toHaveAttribute('data-book-hydrated', 'true');
  const opener = page.getByRole('button', { name: 'Open the Designer book', exact: true });
  await expect(opener).toBeEnabled();
  await opener.focus();
  await expect(opener).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-book-phase]')).toHaveCount(0, { timeout: 5000 });
  await page.goto('/designer#interfaces');
  await expect(page.locator('[data-book-phase]')).toHaveCount(0);
  await expect(page.getByText('Sneak-Peek application', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'UI / UX design' })).toBeInViewport();
});

test('native scroll selects all five posters and reverses without trapping the page', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer#posters');
  const stage = page.locator('[data-poster-index]');
  await expect(stage).toHaveAttribute('data-poster-ready', 'true');
  await expect(page.locator('[data-book-anchor]')).toHaveAttribute('data-book-anchor', 'posters');
  const go = async (index: number) => {
    await stage.evaluate((el, i) => {
      const section = el.closest('section')!;
      const top = parseFloat(getComputedStyle(el).top) || 0;
      const start = window.scrollY + section.getBoundingClientRect().top - top;
      window.scrollTo({ top: start + (section.offsetHeight - (el as HTMLElement).offsetHeight) * (i + .5) / 5, behavior: 'instant' });
      // A late lifecycle notification must not restore the opening anchor.
      if (i === 1) window.dispatchEvent(new PageTransitionEvent('pageshow'));
    }, index);
    await expect(stage).toHaveAttribute('data-poster-index', String(index));
    await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
    await expect(stage).toHaveAttribute('data-poster-position', index.toFixed(3));
  };
  // A new native scroll must win even during the previous native settle.
  await stage.evaluate(el => new Promise<void>((resolve, reject) => {
    const section = el.closest('section')!;
    const start = scrollY + section.getBoundingClientRect().top - (parseFloat(getComputedStyle(el).top) || 0);
    const travel = section.offsetHeight - (el as HTMLElement).offsetHeight;
    const timeout = window.setTimeout(() => { observer.disconnect(); reject(new Error('No native settle')); }, 8000);
    const observer = new MutationObserver(() => {
      if ((el as HTMLElement).dataset.posterState !== 'settling') return;
      observer.disconnect(); window.clearTimeout(timeout);
      window.scrollTo({ top: start + travel * .5, behavior: 'instant' });
      resolve();
    });
    observer.observe(el, { attributes: true, attributeFilter: ['data-poster-state'] });
    window.scrollTo({ top: start + travel * .12, behavior: 'instant' });
  }));
  await expect(stage).toHaveAttribute('data-poster-index', '2');
  await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
  await expect(stage).toHaveAttribute('data-poster-position', '2.000');
  for (const i of [0, 1, 2, 3, 4, 3, 2, 1, 0]) await go(i);
  const bounds = (await stage.boundingBox())!;
  expect(bounds.y).toBeCloseTo(0, 0);
  expect(bounds.height).toBe(page.viewportSize()!.height);
  const left = (await stage.getByRole('button', { name: 'Previous poster' }).boundingBox())!;
  const right = (await stage.getByRole('button', { name: 'Next poster' }).boundingBox())!;
  expect(left.x).toBeLessThan(48);
  expect(right.x + right.width).toBeGreaterThan(bounds.width - 48);
  expect(Math.abs(left.y + left.height / 2 - bounds.height / 2)).toBeLessThan(3);
  await page.keyboard.press('ArrowRight');
  await expect(stage).toHaveAttribute('data-poster-index', '1');
  await stage.getByRole('button', { name: 'Next poster' }).click();
  await expect(stage).toHaveAttribute('data-poster-index', '2');
  await expect.poll(() => stage.evaluate(el => Number((el as HTMLElement).dataset.posterPosition))).toBeCloseTo(2, 1);
  if (!info.project.use.hasTouch) {
    const box = await stage.getByRole('button', { name: /^Select Poster 03:/ }).boundingBox();
    if (!box) throw new Error('Selected poster is missing');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - page.viewportSize()!.width / 5 * .8, box.y + box.height / 2, { steps: 8 });
    await page.waitForTimeout(130); // release after velocity decays to test nearest-card settling
    await page.mouse.up();
    await expect(stage).toHaveAttribute('data-poster-index', '3');
  }
  await go(4);
  await page.locator('#interfaces').scrollIntoViewIfNeeded();
  await expect(page.getByRole('heading', { name: 'UI / UX design' })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
});

test('reduced motion retains poster controls, all nine static shirts and existing content', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/designer');
  await expect(page.locator('[data-book-phase]')).toHaveCount(0);
  const stage = page.locator('[data-poster-index]');
  await stage.getByRole('button', { name: 'Next poster' }).click();
  await expect(stage).toHaveAttribute('data-poster-index', '1');
  await stage.getByRole('button', { name: 'Previous poster' }).click();
  await expect(stage).toHaveAttribute('data-poster-index', '0');
  await expect(page.locator('#identity [role=img]')).toHaveCount(9);
  await expect(page.locator('[data-shirt-slot]').first()).toHaveCSS('animation-name', 'none');
  await expect(page.getByRole('navigation', { name: 'Designer chapters' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Explore selected work/ })).toHaveAttribute('href', '#posters');
  await expect(page.getByRole('heading', { name: 'Building a visual rhythm.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width);
});

test('manual poster selection owns incidental scroll events in either motion mode', async ({ page }) => {
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/designer#posters');
    const stage = page.locator('[data-poster-index]');
    await expect(stage).toHaveAttribute('data-poster-position', '0.000');
    await stage.evaluate(el => {
      // Reproduce focus/reveal scrolling queued in the same turn as a click.
      el.querySelector<HTMLButtonElement>('[aria-label="Next poster"]')!.click();
      window.scrollTo({ top: window.scrollY + 16, behavior: 'instant' });
      window.dispatchEvent(new Event('scroll'));
    });
    await expect(stage).toHaveAttribute('data-poster-index', '1');
    await expect(stage).toHaveAttribute('data-poster-position', '1.000');
    await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
    if (reducedMotion === 'reduce') {
      await page.locator('#interfaces').scrollIntoViewIfNeeded();
      await stage.scrollIntoViewIfNeeded();
      await expect(stage).toHaveAttribute('data-poster-index', '1');
    } else {
      // Explicit wheel input still hands control back to native scrolling.
      const travel = await stage.evaluate(el => el.closest('section')!.offsetHeight - (el as HTMLElement).offsetHeight);
      const bounds = (await stage.boundingBox())!;
      await page.mouse.move(bounds.width / 2, bounds.y + bounds.height / 2);
      await page.mouse.wheel(0, travel / 4);
      await expect(stage).toHaveAttribute('data-poster-index', '2');
      await expect(stage).toHaveAttribute('data-poster-position', '2.000');
    }
  }
});

test('apparel keeps the central mockup fixed while eight side slots cycle automatically', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer#identity');
  const section = page.locator('#identity');
  const centre = section.locator('[data-shirt-centre]');
  const side = section.locator('[data-shirt-side=left]').first();
  await expect(section).toBeVisible();
  await expect(section.locator('[data-shirt-side=left]')).toHaveCount(4);
  await expect(section.locator('[data-shirt-side=right]')).toHaveCount(4);
  await expect(section.getByRole('button', { name: /Next T-shirt|Previous T-shirt/ })).toHaveCount(0);
  const fixed = await centre.evaluate(el => getComputedStyle(el).transform);
  const moving = await side.evaluate(el => getComputedStyle(el).transform);
  await expect.poll(() => side.evaluate(el => getComputedStyle(el).transform)).not.toBe(moving);
  expect(await centre.evaluate(el => getComputedStyle(el).transform)).toBe(fixed);
  await section.getByRole('button', { name: 'Pause motion' }).click();
  await expect(side).toHaveCSS('animation-play-state', 'paused');
  await section.getByRole('button', { name: 'Resume motion' }).click();
  await expect(side).toHaveCSS('animation-play-state', 'running');
});

test('one held drag crosses multiple posters, reverses, and settles without an accidental click', async ({ page }, info) => {
  test.skip(Boolean(info.project.use.hasTouch), 'Desktop pointer capture and drag; touch coverage is separate.');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer#posters');
  const stage = page.locator('[data-poster-index]');
  await expect(stage).toHaveAttribute('data-poster-index', '0');
  await expect(stage).toHaveAttribute('data-poster-position', '0.000');
  const bounds = (await stage.boundingBox())!;
  const x = bounds.width * .91;
  const y = bounds.y + bounds.height * .55;
  const position = () => stage.evaluate(el => Number((el as HTMLElement).dataset.posterPosition));
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(bounds.width * .47, y, { steps: 12 });
  await expect.poll(position).toBeGreaterThan(2);
  await expect.poll(position).toBeLessThan(2.6);
  await expect(stage).toHaveAttribute('data-poster-state', 'travelling');
  await expect(stage.locator('[data-poster-circle]')).toHaveCSS('visibility', 'hidden');
  await expect(stage.locator('[data-poster-gradient]')).toHaveCSS('visibility', 'hidden');
  await expect(stage).toHaveAttribute('data-travel-index', '3');
  await expect(stage).toHaveCSS('background-color', 'rgb(176, 170, 164)');
  await expect(stage.locator('h3')).toHaveCount(1);
  await expect(stage.locator('h3')).toHaveCSS('opacity', '0');
  await page.mouse.move(bounds.width * .08, y, { steps: 12 });
  await expect.poll(position).toBeGreaterThan(3.7);
  await page.mouse.move(bounds.width * .52, y, { steps: 12 });
  await expect.poll(position).toBeLessThan(2.4);
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect.poll(position).toBeCloseTo(2, 1);
  await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
  await expect(stage.getByRole('heading', { name: 'Ink Study' })).toBeVisible();
  await expect(stage.locator('h3')).toHaveCSS('opacity', '1');
  await expect(stage.getByText('Bold contrasts and a restrained visual language.', { exact: true })).toBeVisible();
  await stage.getByRole('button', { name: 'Previous poster' }).click();
  await expect.poll(position).toBeCloseTo(1, 1);
  await stage.getByRole('button', { name: 'Next poster' }).click();
  await expect.poll(position).toBeCloseTo(2, 1);
  const left = stage.locator('[data-poster-card="1"]');
  const centre = stage.locator('[data-poster-card="2"]');
  const before = await Promise.all([left, centre].map(el => el.evaluate(node => getComputedStyle(node).transform)));
  await page.mouse.move(bounds.width * .65, y - 60);
  await expect.poll(() => left.evaluate(node => getComputedStyle(node).transform)).not.toBe(before[0]);
  await expect.poll(() => centre.evaluate(node => getComputedStyle(node).transform)).not.toBe(before[1]);
  const after = await Promise.all([left, centre].map(el => el.evaluate(node => new DOMMatrix(getComputedStyle(node).transform).m41)));
  const prior = before.map(value => value);
  const priorX = await page.evaluate(values => values.map(value => new DOMMatrix(value).m41), prior);
  expect(Math.abs((after[0] - priorX[0]) - (after[1] - priorX[1]))).toBeGreaterThan(.2);
  await stage.getByRole('button', { name: /^Select Poster 04:/ }).click();
  await expect.poll(position).toBeCloseTo(3, 1);
  await expect(stage.getByRole('heading', { name: 'Negative Space' })).toBeVisible();
});

test('poster text, circular reveal and touch navigation stay synchronized', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer#posters');
  const stage = page.locator('[data-poster-index]');
  const names = ['Visual Rhythm', 'Form & Type', 'Ink Study', 'Negative Space', 'Print Study'];
  const descriptions = ['An exploration of movement, geometry and visual balance.', 'Where typography meets expressive graphic composition.', 'Bold contrasts and a restrained visual language.', 'Exploring balance through simplicity and absence.', 'An experiment in texture, print and graphic form.'];
  await expect(stage).toHaveAttribute('data-poster-ready', 'true');
  await expect(stage.getByRole('heading', { name: names[0], exact: true })).toBeVisible();
  if (info.project.use.hasTouch) {
    // A hydrated deck may still be waiting for native fragment placement.
    await expect.poll(() => stage.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
    const deck = stage.locator('[data-poster-deck]');
    const bounds = (await deck.boundingBox())!;
    const session = await page.context().newCDPSession(page);
    const card = (await deck.locator('[data-poster-card="0"]').boundingBox())!;
    const x = card.x + card.width * .78, y = card.y + card.height * .5;
    expect(await deck.evaluate((el, point) => Boolean(document.elementFromPoint(point.x, point.y)?.closest('[data-poster-card]') && el.contains(document.elementFromPoint(point.x, point.y))), { x, y })).toBe(true);
    try {
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      // Exercise actual implicit-child to explicit-deck pointer-capture transfer.
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - bounds.width * .16, y }] });
      await expect.poll(() => stage.evaluate(el => Number((el as HTMLElement).dataset.posterPosition))).toBeGreaterThan(.4);
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - bounds.width * .56, y }] });
      await expect.poll(() => stage.evaluate(el => Number((el as HTMLElement).dataset.posterPosition))).toBeGreaterThan(1.5);
    } finally {
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await session.detach();
    }
    // The swipe owns the position until it has settled. Do not mistake the
    // still-mounted outgoing title for completion and overwrite the gesture.
    await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
    const arrived = Number(await stage.getAttribute('data-poster-index'));
    expect(arrived).toBeGreaterThan(0);
    await expect(stage).toHaveAttribute('data-poster-position', arrived.toFixed(3));
  }
  for (const [i, name] of names.entries()) {
    await stage.evaluate((el, n) => {
      const section = el.closest('section')!;
      const start = scrollY + section.getBoundingClientRect().top;
      scrollTo(0, start + (section.offsetHeight - (el as HTMLElement).offsetHeight) * n / 4);
    }, i);
    await expect(stage).toHaveAttribute('data-poster-index', String(i));
    await expect(stage).toHaveAttribute('data-poster-position', i.toFixed(3));
    await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
    await expect(stage.getByRole('heading', { name, exact: true })).toHaveCSS('opacity', '1');
    await expect(stage.getByText(descriptions[i], { exact: true })).toHaveCSS('opacity', '1');
  }
  await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
  await expect(stage.locator('[data-poster-gradient]')).toHaveCSS('opacity', '1');
});

test('fast release advances with momentum; the last poster can drag back to the first', async ({ page }, info) => {
  test.skip(Boolean(info.project.use.hasTouch), 'Desktop pointer velocity and capture.');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer#posters');
  const stage = page.locator('[data-poster-index]');
  await expect(stage).toHaveAttribute('data-poster-position', '0.000');
  const bounds = (await stage.boundingBox())!;
  const y = bounds.y + bounds.height * .57;
  const position = () => stage.evaluate(el => Number((el as HTMLElement).dataset.posterPosition));
  // Real Chromium pointer events with deterministic timestamps: worker load must not
  // silently turn the intended fast flick into a slow drag or a held release.
  const session = await page.context().newCDPSession(page);
  const t = Date.now() / 1000;
  await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: bounds.width * .78, y, timestamp: t });
  await session.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: bounds.width * .78, y, button: 'left', buttons: 1, clickCount: 1, timestamp: t + .01 });
  await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: bounds.width * .52, y, button: 'left', buttons: 1, timestamp: t + .035 });
  await session.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: bounds.width * .52, y, button: 'left', buttons: 0, clickCount: 1, timestamp: t + .045 });
  await session.detach();
  await expect.poll(position).toBeGreaterThan(1.7);
  await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
  await expect.poll(position).toBe(3);
  await stage.evaluate(el => {
    const section = el.closest('section')!;
    scrollTo(0, scrollY + section.getBoundingClientRect().bottom - (el as HTMLElement).offsetHeight);
  });
  await expect.poll(position).toBeCloseTo(4, 1);
  await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
  await page.mouse.move(bounds.width * .08, y);
  await page.mouse.down();
  await page.mouse.move(bounds.width * .91, y, { steps: 12 });
  await expect.poll(position).toBeLessThan(.3);
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect.poll(position).toBeCloseTo(0, 1);
});

test('travel has only the right interval colour; arrival commits exact centre and one title', async ({ page }, info) => {
  test.skip(Boolean(info.project.use.hasTouch), 'Held desktop pointer; mobile swipe coverage is separate.');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/designer#posters');
  const stage = page.locator('[data-poster-index]');
  await expect(stage).toHaveAttribute('data-poster-position', '0.000');
  const bounds = (await stage.boundingBox())!;
  const y = bounds.y + bounds.height * .55;
  const colors = ['rgb(247, 243, 234)', 'rgb(23, 23, 23)', 'rgb(176, 170, 164)', 'rgb(133, 31, 44)'];
  const x = bounds.width * .95;
  const heading = stage.locator('h3');
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (const i of [0, 1, 2, 3, 2, 1, 0]) {
    await page.mouse.move(x - (i + .5) * bounds.width / 5, y, { steps: 5 });
    await expect(stage).toHaveAttribute('data-poster-state', 'travelling');
    await expect(stage).toHaveAttribute('data-travel-index', String(i + 1));
    await expect(stage).toHaveCSS('background-color', colors[i]);
    await expect(stage.locator('[data-poster-circle]')).toHaveCSS('visibility', 'hidden');
    await expect(stage.locator('[data-poster-gradient]')).toHaveCSS('visibility', 'hidden');
    await expect(stage).toHaveAttribute('data-poster-index', '0');
    await expect(heading).toHaveCount(1);
  }
  await expect(heading).toHaveCSS('opacity', '0');
  await page.mouse.move(x - .3 * bounds.width / 5, y);
  await page.waitForTimeout(170);
  await page.mouse.up();
  await expect(stage).toHaveAttribute('data-poster-state', 'settling');
  await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
  await expect(stage).toHaveAttribute('data-poster-position', '0.000');
  await expect(stage.locator('[data-poster-gradient]')).toHaveCSS('opacity', '1');
  await expect(heading).toHaveCSS('opacity', '1');
  // Scroll to a non-integer position and let the scroll-idle settle complete.
  await stage.evaluate(el => {
    const section = el.closest('section')!;
    scrollTo(0, scrollY + section.getBoundingClientRect().top + (section.offsetHeight - (el as HTMLElement).offsetHeight) * 1.7 / 4);
  });
  await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
  await expect(stage).toHaveAttribute('data-poster-position', '2.000');
  await expect(stage).toHaveAttribute('data-poster-index', '2');
  await expect(heading).toHaveText('Ink Study');
  await expect(heading).toHaveCSS('opacity', '1');
});

test('spaced posters retain their central size and per-poster complementary accents', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/designer#posters');
  const stage = page.locator('[data-poster-index]');
  await expect(stage).toHaveAttribute('data-poster-ready', 'true');
  const accents = ['#f7f3ea', '#d62937', '#d62937', '#f7f3ea', '#f7f3ea'];
  for (let i = 0; i < 5; i++) {
    if (i) await stage.getByRole('button', { name: 'Next poster' }).click();
    await expect(stage).toHaveAttribute('data-poster-index', String(i));
    await expect(stage).toHaveAttribute('data-poster-position', i.toFixed(3));
    await expect(stage).toHaveAttribute('data-poster-state', 'arrived');
    const geometry = await stage.evaluate((el, index) => {
      const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-poster-card]'));
      const centre = cards[index];
      const neighbour = cards[index === 4 ? 3 : index + 1];
      const x = (card: HTMLElement) => new DOMMatrix(getComputedStyle(card).transform).m41 + card.offsetWidth / 2;
      return { centre: x(centre), step: Math.abs(x(neighbour) - x(centre)), old: el.querySelector<HTMLElement>('[data-poster-step]')!.offsetWidth,
        accent: getComputedStyle(el).getPropertyValue('--arrival-accent').trim(), width: document.documentElement.scrollWidth, viewport: innerWidth };
    }, i);
    expect(geometry.centre).toBeCloseTo(0, 0);
    expect(Math.abs(geometry.step - geometry.old * 1.30)).toBeLessThan(1);
    expect(geometry.accent).toBe(accents[i]);
    expect(geometry.width).toBe(geometry.viewport);
    await expect(stage.locator('[data-poster-gradient]')).toHaveCSS('visibility', 'visible');
  }
});


test('initial Designer chapter landing survives late layout without reclaiming user scrolling', async ({ page }) => {
  await page.goto('/designer#process');
  await expect(page.locator('[data-book-anchor]')).toHaveAttribute('data-book-anchor', 'process');
  await expect(page).toHaveURL(/#process$/);
  await expect(page.locator('[data-book-phase]')).toHaveCount(0);
  const process = page.locator('#process');
  await expect.poll(() => process.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  // Disable native scroll anchoring to exercise a real late-layout displacement.
  await page.evaluate(() => {
    document.documentElement.style.overflowAnchor = 'none';
    document.getElementById('the-designer')!.style.marginBottom = `${innerHeight * 1.5}px`;
  });
  await expect.poll(() => process.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  await page.keyboard.press('Shift'); // Real input releases initial arrival ownership.
  const scroll = await page.evaluate(() => scrollY);
  await page.evaluate(() => { document.getElementById('the-designer')!.style.marginBottom = `${innerHeight * 3}px`; });
  await expect.poll(() => process.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThan(100);
  expect(Math.abs(await page.evaluate(() => scrollY) - scroll)).toBeLessThan(2);
});
