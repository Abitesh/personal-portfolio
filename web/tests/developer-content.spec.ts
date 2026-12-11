import { test, expect, type Page } from '@playwright/test';
import { exhibitions, interests } from '../src/components/developer/developer-content';
import { timeline } from '../src/components/developer/developer-motion';

test.skip(process.env.DEVELOPER_CONTENT_REVIEW !== '1' || process.env.NEXT_PUBLIC_DEVELOPER_CONTENT_REVIEW !== '1', 'Requires the installed private content pack and both review flags');

async function checkRail(page:Page, index:number, selector:string) {
  const rail=page.locator(selector).locator(`[data-project-media="${index}"]`);
  await expect(rail.locator('figure')).toHaveCount(4);
  const diagram=rail.locator('figure').first();
  await expect(diagram).toHaveAttribute('data-media-kind','image');
  const image=diagram.locator('img');
  await expect(image).toHaveAttribute('src',`/developer-media/project-0${index+1}.webp`);
  await expect.poll(()=>image.evaluate((el:HTMLImageElement)=>el.complete && el.naturalWidth>0)).toBe(true);
  const geometry=await image.evaluate((el:HTMLImageElement)=>({native:el.naturalWidth/el.naturalHeight,ratio:el.width/el.height,fit:getComputedStyle(el).objectFit}));
  expect(geometry.fit).toBe('contain');
  expect(Math.abs(geometry.ratio-geometry.native)/geometry.native).toBeLessThan(.02);
  await expect(diagram.getByRole('link',{name:/Enlarge/})).toHaveAttribute('target','_blank');
  for (const [i,entry] of exhibitions[index].entry!.architecture.entries()) {
    const rect=rail.locator('figure').nth(i+1);
    await expect(rect).toHaveAttribute('data-media-kind','text');
    await rect.scrollIntoViewIfNeeded();
    await expect(rect.getByText(entry.name,{exact:true})).toBeVisible();
    await expect(rect.getByText(entry.description,{exact:true})).toBeVisible();
  }
}

test('all four projects and all ten field studies map correctly in reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/developer#projects');
  const entries=page.locator('#projects > details');
  await expect(entries).toHaveCount(6);
  for(let i=0;i<4;i++) {
    const entry=entries.nth(i);
    if(await entry.getAttribute('open')===null) await entry.locator('summary').click();
    await checkRail(page,i,`#${exhibitions[i].id}`);
    if(i===0||i===3) await expect(entry.getByRole('link',{name:/public repository/})).toHaveCount(0);
    else await expect(entry.getByRole('link',{name:/public repository/})).toHaveAttribute('href',exhibitions[i].entry!.project.repo!);
  }
  for(let i=4;i<6;i++) {
    const entry=entries.nth(i);await entry.locator('summary').click();
    await expect(entry.locator('figure')).toHaveCount(1);
    await expect(entry.getByText('Exhibition reserved')).toBeVisible();
  }
  await page.goto('/developer#technical-interests');
  const gallery=page.locator('[data-interest-gallery]');
  await expect(gallery.locator('[data-interest-card]')).toHaveCount(10);
  for(const [i,interest] of interests.entries()) {
    const button=gallery.getByRole('button',{name:interest.title,exact:true});
    await button.scrollIntoViewIfNeeded();
    const image=button.locator('img');
    await expect(image).toHaveAttribute('src',`/developer-media/interest-${String(i+1).padStart(2,'0')}.webp`);
    await expect.poll(()=>image.evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth===el.naturalHeight&&el.naturalWidth>0)).toBe(true);
    await button.click();
    const copy=gallery.locator('[data-interest-copy]');
    await expect(copy.getByRole('heading',{name:interest.title,exact:true})).toBeVisible();
    await expect(copy.getByText(interest.description,{exact:true})).toBeVisible();
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});

test('private preview opens four complete project overlays and preserves all field study selections',async({page})=>{
  test.skip(!process.env.DAY3_CINEMATIC_URL,'Requires existing spatial pack and launcher');
  test.setTimeout(120_000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/developer#projects');
  const world=page.locator('[data-developer-world]');
  await expect(world).toHaveAttribute('data-developer-ready','true',{timeout:45_000});
  await world.evaluate((el,n)=>scrollTo({top:scrollY+el.getBoundingClientRect().top+el.querySelector('canvas')!.clientHeight*n/100,behavior:'instant'}),timeline.projects+25);
  const circles=page.locator('[data-project-circle]');
  await expect(circles).toHaveCount(6);
  for(let i=0;i<4;i++) {
    const button=circles.nth(i);
    await expect(button).toBeEnabled();
    const y=await page.evaluate(()=>scrollY);
    await button.evaluate(el=>el.focus({preventScroll:true}));await page.keyboard.press('Enter');
    const dialog=page.locator('dialog[open]');
    await expect(dialog).toHaveAttribute('data-side',i%2?'right':'left');
    await checkRail(page,i,'dialog[open]');
    await page.keyboard.press('Escape');await expect(dialog).toHaveCount(0);
    await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(y);
    await expect(button).toBeFocused();
  }
  await page.goto('/developer#technical-interests');
  await expect(world).toHaveAttribute('data-developer-ready','true',{timeout:45_000});
  await expect(page.locator('[data-technical-surface]')).not.toHaveAttribute('inert','');
  for(const [i,interest] of interests.entries()) {
    const card=page.locator('[data-interest-card]').nth(i);
    await expect(card.locator('img')).toHaveAttribute('src',`/developer-media/interest-${String(i+1).padStart(2,'0')}.webp`);
    await expect.poll(()=>card.locator('img').evaluate((el:HTMLImageElement)=>el.complete&&el.naturalWidth>0)).toBe(true);
    await card.evaluate(el=>el.focus({preventScroll:true}));await page.keyboard.press('Enter');
    await expect(page.locator('[data-interest-copy]').getByRole('heading',{name:interest.title,exact:true})).toBeVisible();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  }
});
