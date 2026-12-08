import {test,expect} from '@playwright/test';

const enabled=process.env.NEXT_PUBLIC_BRANDING_REVIEW==='1'&&process.env.BRANDING_PRIVATE_REVIEW==='1';
test.skip(!enabled,'Explicit private branding review only');

test('official favicon, global navigation and scoped route marks remain usable',async({page,request})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const route of ['/','/designer','/developer','/editor','/volleyball','/about','/resume','/contact']){
    await page.goto(route);
    await expect(page.locator('link[rel="icon"][href="/branding/favicon.svg"]')).toHaveCount(1);
    const mark=page.locator('[data-brand-nav]');await expect(mark).toHaveCount(1);
    await expect(mark).toHaveAttribute('href','/');
    await expect(page.locator('[data-brand-placement="footer"]')).toHaveCount(1);
    await expect(page.locator('[data-brand-placement="footer"]')).toHaveAttribute('data-brand-phase','static');
    await expect(page.locator('[data-brand-placement="footer"] img[src*="motion"]')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth));
  }
  for(const [file,type] of [['favicon.svg','image/svg+xml'],['favicon.ico','image/x-icon'],['favicon-32.png','image/png'],['favicon-180.png','image/png']]){
    const r=await request.get('/branding/'+file);expect(r.ok()).toBeTruthy();expect(r.headers()['content-type']).toContain(type);
  }
  await expect(page.locator('[data-brand-placement="contact"]')).toHaveCount(1);
  await page.locator('[data-brand-nav]').click();await expect(page).toHaveURL(/\/$/);
});

test('footer animation loads only on encounter, settles once and fails open',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/developer');
  const footer=page.locator('[data-brand-placement="footer"]');
  await expect(footer.locator('img[src*="motion"]')).toHaveCount(0);
  await footer.scrollIntoViewIfNeeded();
  await expect(footer).toHaveAttribute('data-brand-phase',/fetching|playing|done/);
  await expect(footer).toHaveAttribute('data-brand-phase','done',{timeout:12000});
  await page.evaluate(()=>scrollTo(0,0));await footer.scrollIntoViewIfNeeded();
  await expect(footer.locator('img[src*="motion"]')).toHaveCount(0);
  await page.route('**/branding/signature-motion.webp',r=>r.abort());
  await page.goto('/contact');await footer.scrollIntoViewIfNeeded();
  await expect(footer).toHaveAttribute('data-brand-phase','done',{timeout:12000});
  await expect(footer.locator('img[src*="signature-white.svg"]')).toBeVisible();
});

test('320px menu and branding do not compete, resume mark remains printable',async({page})=>{
  await page.setViewportSize({width:320,height:568});await page.goto('/resume');
  const nav=page.getByRole('navigation',{name:'Main navigation'}),mark=page.locator('[data-brand-nav]');
  await expect(mark).toBeVisible();await nav.getByRole('button',{name:'Open navigation'}).click();
  await expect(mark).toBeHidden();await page.keyboard.press('Escape');await expect(mark).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.emulateMedia({media:'print'});
  await expect(mark).toBeHidden();await expect(page.locator('[data-brand-placement="resume"]')).toBeVisible();
});

test('no-script static branding does not require the animation lifecycle',async({browser,baseURL})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:1280,height:720},reducedMotion:'reduce'});
  try{
    const page=await context.newPage();await page.goto(new URL('/contact',baseURL).href);
    await expect(page.locator('[data-brand-nav] img[data-brand-variant="black"]')).toBeVisible();
    const footer=page.locator('[data-brand-placement="footer"]');await footer.scrollIntoViewIfNeeded();
    await expect(footer.locator('img[src*="signature-white.svg"]')).toBeVisible();
    await expect(footer.locator('img[src*="motion"]')).toHaveCount(0);
  }finally{await context.close();}
});
