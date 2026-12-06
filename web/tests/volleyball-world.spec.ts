import { test, expect, type Page } from '@playwright/test';
const court = (page: Page) => page.getByRole('group', { name:'Twelve selectable court positions' });
const stage = (page: Page) => page.locator('[data-story-stage]');
async function openCourt(page: Page) {
  await page.goto('/volleyball#positions');
  await expect(page.locator('[data-positions-section]')).toHaveAttribute('data-positions-phase','instructions');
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
  await expect(page.locator('[data-opening-track]')).toHaveAttribute('data-poster-ready','true');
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
    const composition=await page.locator('[data-positions-section]').boundingBox();
    expect(composition!.height).toBeGreaterThanOrEqual(height-1);expect(composition!.width).toBeLessThanOrEqual(width+1);
    const bounds=await court(page).boundingBox(); expect(bounds).not.toBeNull();expect(bounds!.height/bounds!.width).toBeCloseTo(2,1);
    const markers=await court(page).locator('[data-zone]').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()));
    for(const marker of markers){expect(marker.x).toBeGreaterThanOrEqual(bounds!.x-1);expect(marker.x+marker.width).toBeLessThanOrEqual(bounds!.x+bounds!.width+1);}
    if(width>820&&height>519){const split=await page.locator('[data-court-layout]').evaluate(el=>el.firstElementChild!.getBoundingClientRect().width/el.getBoundingClientRect().width);expect(split).toBeCloseTo(.6,2);}
    await court(page).locator('[data-zone=B6]').click();await expect(page.locator('[data-player-profile]')).toHaveAttribute('data-player-profile','B6');
    await expect(page.locator('[data-stats-for]')).toHaveAttribute('data-stats-for','B6');
    await court(page).locator('[data-zone=A1]').click();
  }
});


test('browse all twelve without playback, confirm latest identity and keep it in the court',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/volleyball#positions');
  const selector=page.locator('[data-browsed-player]');
  const next=page.getByRole('button',{name:'Next character'}),prev=page.getByRole('button',{name:'Previous character'});
  await expect(selector).toHaveAttribute('data-browsed-player','A1');
  await prev.click();await expect(selector).toHaveAttribute('data-browsed-player','B6');
  await next.click();await expect(selector).toHaveAttribute('data-browsed-player','A1');
  for(const id of ['A2','A3','A4','A5','A6','B1','B2','B3','B4','B5','B6']){
    await next.click();await expect(selector).toHaveAttribute('data-browsed-player',id);
    await expect(page.locator('[data-character-cinematic]')).toHaveCount(0);
    await expect(page.locator('[data-volleyball-film] video')).toHaveCount(0);
  }
  await page.getByRole('button',{name:'Explore the court'}).click();
  await expect(page.locator('[data-character-cinematic]')).toHaveAttribute('data-confirmed-player','B6');
  await expect(page.locator('[data-player-circle]')).toBeVisible();
  await expect(court(page).locator('[aria-pressed=true]')).toHaveAttribute('data-zone','B6');
  await expect(court(page).locator('[data-ball-team]')).toHaveAttribute('data-ball-team','B');
  await expect(page.locator('[data-player-profile]')).toHaveAttribute('data-player-profile','B6');
  await expect(page.getByRole('heading',{name:'SEE THE PLAYER'})).toBeVisible();
  await expect(page.getByText('6 × 2 / ROTATIONAL ZONES')).toHaveCount(0);
  await expect(page.locator('[data-character-cinematic]')).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.style.overflow)).not.toBe('hidden');
  await court(page).locator('[data-zone=A2]').click();
  await expect(page.locator('[data-player-profile]')).toHaveAttribute('data-player-profile','A2');
  await expect(page.locator('[data-character-cinematic]')).toHaveCount(0);
});

test('native right cover reverses, holds Positions and independent rally reveals finish without scrolling',async({page})=>{
  test.setTimeout(60_000);
  await page.setViewportSize({width:1280,height:720});await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/volleyball');
  const opening=page.locator('[data-opening-track]');
  await expect(opening).toHaveAttribute('data-poster-ready','true');
  const start=await page.locator('#positions').evaluate(el=>scrollY+el.getBoundingClientRect().top);
  const height=await page.locator('#volleyball-intro').evaluate(el=>el.getBoundingClientRect().height);
  const seek=async(p:number)=>page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),Math.ceil(start-height*(1-p)));
  const cover=async(p:number)=>expect.poll(()=>opening.evaluate(el=>Number((el as HTMLElement).dataset.positionsCover))).toBeCloseTo(p,2);
  const surface=page.locator('[data-positions-surface]');
  const pose=()=>surface.evaluate(el=>{const r=el.getBoundingClientRect(),m=new DOMMatrixReadOnly(getComputedStyle(el).transform);return {x:m.m41,y:m.m42,top:r.top,curve:parseFloat(getComputedStyle(el).borderTopLeftRadius)};});
  const forward=new Map<number,Awaited<ReturnType<typeof pose>>>();
  for(const p of [0,.1,.25,.5,.75,.9,.92,.95,1]){
    await seek(p);await cover(Math.min(1,p/.92));
    await expect.poll(async()=>Math.abs((await pose()).x-(1-Math.min(1,p/.92))*1280)).toBeLessThan(1);
    const q=await pose();expect(Math.abs(q.y)).toBeLessThan(.1);expect(Math.abs(q.top)).toBeLessThan(2);
    forward.set(p,q);
    await expect.poll(()=>page.locator('#volleyball-intro').evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(1280);
  }
  for(const p of [1,.95,.92,.9,.75,.5,.25,.1,0]){
    await seek(p);await cover(Math.min(1,p/.92));
    await expect.poll(async()=>Math.abs((await pose()).x-forward.get(p)!.x)).toBeLessThan(1.5);
    const q=await pose();expect(Math.abs(q.top-forward.get(p)!.top)).toBeLessThan(2);expect(Math.abs(q.y)).toBeLessThan(.1);expect(Math.abs(q.curve-forward.get(p)!.curve)).toBeLessThan(.05);
  }
  await seek(.92);await expect(opening).toHaveAttribute('data-positions-ready','true');
  expect(Math.abs(await page.evaluate(()=>scrollY)-(start-height*.08))).toBeLessThan(2);
  const hold=await opening.evaluate(el=>el.getBoundingClientRect().height-2*(el.querySelector<HTMLElement>('[data-opening-stage]')!.offsetHeight));
  expect(hold/height).toBeCloseTo(1.2,2);
  for(const fraction of [0,.5,1]){
    await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),start+hold*fraction);
    await expect(opening).toHaveAttribute('data-positions-ready','true');
    await expect.poll(async()=>Math.abs((await pose()).top)).toBeLessThan(2);
    expect(Math.abs((await pose()).x)).toBeLessThan(.1);expect((await pose()).curve).toBe(0);
  }
  await page.getByRole('button',{name:'Previous character'}).click();
  await page.getByRole('button',{name:'Explore the court'}).click();
  await expect(court(page).locator('[aria-pressed=true]')).toHaveAttribute('data-zone','B6');
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeLessThanOrEqual(start+hold/2+2);
  await court(page).locator('[data-zone=B4]').click();
  await chapter(page,'Jersey');await chapter(page,'Positions');
  await expect(opening).toHaveAttribute('data-positions-ready','true');
  await expect(court(page).locator('[aria-pressed=true]')).toHaveAttribute('data-zone','B4');
  await chapter(page,'My Journey');
  const g=await page.locator('#volleyball-journey').evaluate(el=>({start:scrollY+el.getBoundingClientRect().top,w:el.querySelector<HTMLElement>('[data-story-stage]')!.clientWidth}));
  for(const [i,id,kind] of [[1,'serve','pop'],[2,'receive','horizontal'],[3,'set','pop'],[4,'attack','horizontal'],[5,'block','pop'],[6,'dig','character-rise']] as const){
    await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),g.start+i*g.w);
    const panel=page.locator(`[data-rally-id=${id}]`);
    await expect(panel).toHaveAttribute('data-reveal-kind',kind);
    await expect(panel).toHaveAttribute('data-reveal-state','shown');
    await expect.poll(()=>panel.locator('h3').evaluate(el=>el.getAnimations({subtree:true}).every(a=>a.playState==='finished'))).toBe(true);
    await expect(panel.getByRole('heading',{name:id.toUpperCase(),exact:true})).toBeVisible();
  }
  await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),g.start+g.w);
  await expect(page.locator('[data-rally-id=serve]')).toHaveAttribute('data-reveal-state','shown');
});

test('confirmation circle covers the viewport and direct chapter navigation cancels it',async({page})=>{
  await page.setViewportSize({width:1280,height:720});await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/volleyball#positions');
  await page.getByRole('button',{name:'Previous character'}).click();
  await page.getByRole('button',{name:'Explore the court'}).click();
  const overlay=page.locator('[data-character-cinematic]');
  await expect(overlay).toHaveAttribute('data-confirmed-player','B6');
  const bounds=await overlay.evaluate(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height,r:parseFloat(getComputedStyle(el).getPropertyValue('--circle-radius'))}));
  expect(bounds.r).toBeGreaterThanOrEqual(Math.hypot(bounds.w/2,bounds.h/2));
  await chapter(page,'Jersey');
  await expect(overlay).toHaveCount(0);
  await expect(page).toHaveURL(/#jersey$/);
  await expect(page.locator('#jersey')).toBeInViewport();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.style.overflow)).not.toBe('hidden');
  await chapter(page,'Positions');
  await expect(court(page).locator('[aria-pressed=true]')).toHaveAttribute('data-zone','B6');
});

test('hamburger retains focus across opening and character cinematic handovers',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/volleyball');
  const nav=page.getByRole('navigation',{name:'Main navigation'});
  const toggle=nav.getByRole('button');
  const menu=nav.locator('#site-menu');
  await toggle.click();
  await expect(menu).toBeVisible();
  await expect(page.locator('[data-opening-track]')).toHaveAttribute('data-poster-ready','true');
  await expect(page.locator('[data-volleyball-film="Opening court film"]')).toHaveCount(0);
  await expect(menu).toBeVisible();
  await nav.getByRole('link',{name:'Positions',exact:true}).click();
  await expect(page).toHaveURL(/#positions$/);
  await page.getByRole('button',{name:'Explore the court'}).click();
  await expect(page.locator('[data-character-cinematic]')).toHaveAttribute('data-confirmed-player','A1');
  await toggle.focus();
  await toggle.click();
  await expect(menu).toBeVisible();
  await expect(court(page).locator('[aria-pressed=true]')).toHaveAttribute('data-zone','A1');
  await expect(page.locator('[data-character-cinematic]')).toHaveCount(0);
  await expect(menu).toBeVisible();
  await expect(toggle).toBeFocused();
  await nav.getByRole('link',{name:'Jersey',exact:true}).click();
  await expect(page).toHaveURL(/#jersey$/);
  await expect(page.locator('#jersey')).toBeInViewport();
});
