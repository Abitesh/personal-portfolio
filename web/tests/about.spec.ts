import { test, expect, type Page } from '@playwright/test';

const world = (page: Page) => page.locator('[data-about-world]');
async function at(page: Page, distance: number) {
  await page.evaluate(d => {
    const root = document.querySelector<HTMLElement>('[data-about-world]')!;
    const stage = root.querySelector<HTMLElement>('[data-about-stage]')!;
    window.scrollTo({top: scrollY + root.getBoundingClientRect().top + d * stage.clientHeight, behavior:'instant'});
  }, distance);
  await expect.poll(async () => Math.abs(Number(await world(page).getAttribute('data-about-distance'))-distance)).toBeLessThan(.025);
}
test('About chapter sequence, three spreads, portrait synchronization and collections', async ({page}) => {
  test.setTimeout(90_000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:1280,height:720});
  await page.goto('/about');
  await expect(world(page)).toHaveAttribute('data-about-enhanced','true');
  await at(page,2.5); await expect(page.locator('[data-spread]')).toHaveAttribute('data-spread','1');
  await at(page,3.7); await expect(page.locator('[data-spread]')).toHaveAttribute('data-spread','2');
  await at(page,4.95); await expect(page.locator('[data-spread]')).toHaveAttribute('data-spread','3');
  await at(page,3.7); await expect(page.locator('[data-spread]')).toHaveAttribute('data-spread','2');
  await at(page,9.3);
  const tree=page.getByRole('button',{name:'View Class 2 photograph'});
  const treeY=await page.evaluate(()=>scrollY);
  await tree.click(); await expect(page.locator('dialog[open]')).toBeVisible();
  await page.keyboard.press('Escape'); await expect(page.locator('dialog')).toHaveCount(0); await expect(tree).toBeFocused();
  expect(await page.evaluate(()=>scrollY)).toBe(treeY);
  for(let i=0;i<6;i++){await at(page,11.6+i*1.05); await expect(world(page)).toHaveAttribute('data-about-active-portrait',String(i+1));}
  await at(page,18.2); await expect(world(page)).toHaveAttribute('data-about-phase','secondary');
  await at(page,26.5); await expect(world(page)).toHaveAttribute('data-about-phase','intermediate');
  for(let i=0;i<9;i++){await at(page,30.55+i*.95); await expect(world(page)).toHaveAttribute('data-about-active-depth',String(i+1));}
  const cover=page.getByRole('button',{name:'Open Semester 05 collection',exact:true});
  await cover.click(); const viewer=page.getByRole('dialog'); await expect(viewer).toBeVisible();
  await viewer.getByRole('button',{name:'Previous photograph'}).click(); await expect(viewer.locator('[data-index="14"]')).toHaveAttribute('data-scale','1.200');
  await viewer.getByRole('button',{name:'Next photograph'}).click(); await expect(viewer.locator('[data-index="0"]')).toHaveAttribute('data-scale','1.200');
  // A real pointer drag uses the same event clock for down and move.
  const rail = viewer.locator('[data-index="0"]').locator('..');
  const bounds = await rail.boundingBox(); expect(bounds).not.toBeNull();
  const {x,y,width,height} = bounds!;
  await page.mouse.move(x+width*.65,y+height*.5); await page.mouse.down();
  await page.mouse.move(x+width*.35,y+height*.5,{steps:8}); await page.mouse.up();
  await expect(viewer.locator('[data-index="1"]')).toHaveAttribute('data-scale','1.200');
  await viewer.getByRole('button',{name:'Previous photograph'}).click();
  await expect(viewer.locator('[data-index="0"]')).toHaveAttribute('data-scale','1.200');
  await page.keyboard.press('Escape'); await expect(viewer).toHaveCount(0); await expect(cover).toBeFocused();
  await at(page,42.2); await expect(world(page)).toHaveAttribute('data-about-phase','finale');
  for(const slug of ['editor','designer','developer','volleyball']) await expect(page.locator(`[data-identity-poster][href="/${slug}"]`)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(1280);
});
test('About direct anchors and reduced-motion content remain usable',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'}); await page.setViewportSize({width:320,height:620});
  await page.goto('/about#btech'); await expect(world(page)).toHaveAttribute('data-about-enhanced','false');
  await expect(page.getByRole('heading',{name:'Semester 05',exact:true}).last()).toBeVisible();
  await expect(page.locator('#childhood')).toHaveCount(1);
  // Assert actual content geometry, not simply a clipped document.
  for (const [width,height] of [[320,568],[390,844],[320,620]]) {
    await page.setViewportSize({width,height});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    const bounds=await page.locator('[data-memory-tree]').evaluate(el=>{
      const tree=el.getBoundingClientRect();
      const card=el.querySelector('button')!.parentElement!.getBoundingClientRect();
      return {left:card.left-tree.left,right:tree.right-card.right};
    });
    expect(bounds.left).toBeGreaterThanOrEqual(-.5);
    expect(bounds.right).toBeGreaterThanOrEqual(-.5);
  }
  await page.locator('#btech').getByRole('button',{name:/Open collection/}).first().click();
  await expect(page.getByRole('dialog')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});
