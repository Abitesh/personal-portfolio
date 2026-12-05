import { test, expect, type Page } from '@playwright/test';
const court = (page: Page) => page.getByRole('group', { name:'Twelve selectable court positions' });
const stage = (page: Page) => page.locator('[data-story-stage]');
async function openCourt(page: Page) {
  await page.goto('/volleyball#positions');
  await page.getByRole('button',{name:'Choose your player'}).click();
  await expect(page.locator('#positions')).toHaveAttribute('data-positions-phase','instructions');
  await expect(page.getByRole('heading',{name:'CHOOSE YOUR PLAYER.'})).toBeVisible();
  await page.getByRole('button',{name:'Explore the court'}).click();
  await expect(court(page).getByRole('button')).toHaveCount(12);
}
async function chapter(page: Page, label: string) {
  const nav=page.getByRole('navigation',{name:'Main navigation'});
  await nav.getByRole('button',{name:'Open navigation'}).click();
  await nav.getByRole('link',{name:label,exact:true}).click();
}
test('poster, introduction and twelve configurable zones stay usable in reduced motion',async({page})=>{
  await page.goto('/volleyball');
  await expect(page.getByRole('heading',{level:1,name:'VOLLEYBALL'})).toBeVisible();
  await expect(page.getByText('バレーボール',{exact:true})).toBeVisible();
  await expect(page.locator('#volleyball-intro').getByRole('link',{name:/All worlds/})).toHaveCount(0);
  await expect(page.locator('main [data-volleyball-world] section')).toHaveCount(4);
  await openCourt(page);
  await expect(court(page).locator('[aria-pressed=true]')).toHaveAttribute('data-zone','A1');
  await expect(court(page).locator('[data-ball-team]')).toHaveAttribute('data-ball-team','A');
  await court(page).getByRole('button',{name:'Team B, position 4'}).click();
  await expect(court(page).locator('[aria-pressed=true]')).toHaveCount(1);
  await expect(court(page).locator('[data-ball-team]')).toHaveAttribute('data-ball-team','B');
  await expect(page.locator('[data-player-profile]')).toHaveAttribute('data-player-profile','B4');
  await expect(page.locator('[data-stats-for]')).toHaveAttribute('data-stats-for','B4');
  await expect(page.getByText('Official stat reference pending',{exact:true})).toBeVisible();
  await chapter(page,'Jersey');
  await expect(page).toHaveURL(/#jersey$/);
  await expect(page.locator('#jersey')).toBeInViewport();
  await chapter(page,'My Journey');
  await expect(page).toHaveURL(/#volleyball-journey$/);
  await expect(page.getByRole('heading',{name:'ANATOMY OF MY GAME'})).toBeInViewport();
  for(const title of ['SERVE','RECEIVE','SET','ATTACK','BLOCK','DIG','POINT','RISE ABOVE']) await expect(page.getByRole('heading',{name:title,exact:true})).toHaveCount(1);
  await page.goto('/volleyball#highlights');
  await expect(page.getByRole('heading',{name:'ANATOMY OF MY GAME'})).toBeInViewport();
  await page.goto('/volleyball#outside-hitter');
  await expect(page.locator('#jersey')).toBeInViewport();
  await chapter(page,'Positions');
  // The same visit retains the chosen player; a newly loaded visit starts A1.
  await expect(page.locator('#positions')).toBeInViewport();
});

test('normal-motion selection is immediate and latest player wins without scroll selection',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await openCourt(page);
  const profile=page.locator('[data-player-profile]');
  await expect(profile).toHaveAttribute('data-player-phase','rest');
  const capture=await page.evaluate(()=>{
    const trace:{id:string;phase:string;x:number;opacity:number}[]=[];
    const start=performance.now();
    const win=window as unknown as { __playerTrace: typeof trace };
    win.__playerTrace=trace;
    function sample(){const el=document.querySelector<HTMLElement>('[data-player-profile]');if(el){const css=getComputedStyle(el);trace.push({id:el.dataset.playerProfile!,phase:el.dataset.playerPhase!,x:new DOMMatrixReadOnly(css.transform).m41,opacity:Number(css.opacity)});}if(performance.now()-start<1800)requestAnimationFrame(sample);}
    requestAnimationFrame(sample);return true;
  }); expect(capture).toBe(true);
  await court(page).locator('[data-zone=A3]').click();
  await expect(court(page).locator('[aria-pressed=true]')).toHaveAttribute('data-zone','A3');
  await court(page).locator('[data-zone=B4]').evaluate((el:HTMLElement)=>el.click());
  await court(page).locator('[data-zone=B2]').evaluate((el:HTMLElement)=>el.click());
  await expect(court(page).locator('[aria-pressed=true]')).toHaveAttribute('data-zone','B2');
  await expect(court(page).locator('[data-ball-team]')).toHaveAttribute('data-ball-team','B');
  await expect(profile).toHaveAttribute('data-player-profile','B2');
  await expect(profile).toHaveAttribute('data-player-phase','rest');
  const trace=await page.evaluate(()=>(window as unknown as {__playerTrace:{id:string;phase:string;x:number;opacity:number}[]}).__playerTrace);
  expect(trace.some(f=>f.id==='A1'&&f.phase==='exit'&&f.x>0&&f.opacity<1)).toBe(true);
  expect(trace.some(f=>f.id==='B2'&&f.phase==='enter'&&f.x>0)).toBe(true);
  await page.locator('#jersey').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  await page.locator('#positions').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
  await expect(court(page).locator('[aria-pressed=true]')).toHaveAttribute('data-zone','B2');
  await expect(profile).toHaveAttribute('data-player-profile','B2');
});

test('native scroll covers stationary Jersey and progresses through every desktop story phase',async({page})=>{
  await page.setViewportSize({width:1280,height:720});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/volleyball#jersey');
  const wrapper=page.locator('[data-volleyball-story]');
  await expect(wrapper).toHaveAttribute('data-story-pinned','true');
  const geometry=await page.locator('#volleyball-journey').evaluate(el=>{const frame=el.querySelector<HTMLElement>('[data-story-stage]')!;return {start:scrollY+el.getBoundingClientRect().top,h:frame.clientHeight,w:frame.clientWidth,total:el.getBoundingClientRect().height-frame.clientHeight};});
  expect(geometry.total).toBeGreaterThan(geometry.w*7);
  const seek=async(d:number)=>{await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),geometry.start+d);};
  const cover=async(p:number)=>{await expect.poll(()=>stage(page).evaluate(el=>Number((el as HTMLElement).dataset.coverProgress))).toBeCloseTo(p,2);};
  await seek(-geometry.h*.5);await cover(.5);
  await expect.poll(()=>page.locator('#jersey').evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
  await seek(-geometry.h*.8);await cover(.2);
  await seek(0);await cover(1);
  for(const [distance,phase] of [[geometry.w*3,'rally'],[geometry.w*7+geometry.h*1.1,'technical'],[geometry.w*7+geometry.h*3.1,'archive'],[geometry.total,'finale']] as const){await seek(distance);await expect(stage(page)).toHaveAttribute('data-story-phase',phase);}
  await expect.poll(()=>stage(page).evaluate(el=>Number((el as HTMLElement).dataset.storyProgress))).toBeCloseTo(1,2);
  await seek(geometry.w*2);await expect(stage(page)).toHaveAttribute('data-story-phase','rally');
  await chapter(page,'Jersey');await expect.poll(()=>wrapper.evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);await cover(0);
  await chapter(page,'My Journey');await cover(1);await expect(stage(page)).toHaveAttribute('data-story-phase','rally');
  await chapter(page,'Volleyball');await expect(page.locator('#volleyball-intro')).toBeInViewport();
});

test('court geometry and all four chapter anchors fit at eight responsive sizes',async({page},info)=>{
  test.setTimeout(90_000);
  await page.goto('/volleyball#positions');await page.getByRole('button',{name:'Skip to court'}).click();
  const sizes=info.project.use.hasTouch?[[390,844],[320,568],[844,390]]:[[1440,900],[1280,720],[1280,600],[1024,768],[768,1024]];
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    const bounds=await court(page).boundingBox(); expect(bounds).not.toBeNull();expect(bounds!.height/bounds!.width).toBeCloseTo(2,1);
    const markers=await court(page).locator('[data-zone]').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
    for(const marker of markers){expect(marker.x).toBeGreaterThanOrEqual(bounds!.x-1);expect(marker.x+marker.width).toBeLessThanOrEqual(bounds!.x+bounds!.width+1);}
    if(width>820&&height>519){const split=await page.locator('[data-court-layout]').evaluate(el=>el.firstElementChild!.getBoundingClientRect().width/el.getBoundingClientRect().width);expect(split).toBeCloseTo(.7,2);}
    await court(page).locator('[data-zone=B6]').click();await expect(page.locator('[data-player-profile]')).toHaveAttribute('data-player-profile','B6');
    await expect(page.locator('[data-stats-for]')).toHaveAttribute('data-stats-for','B6');
    await court(page).locator('[data-zone=A1]').click();
  }
});
