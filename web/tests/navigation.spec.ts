import { test, expect } from '@playwright/test';

test('reduced-motion home preserves direct world navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'ABITESH', exact: true })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.getByRole('link', { name: 'Skip intro' }).click();
  await page.locator('#worlds').getByRole('link', { name: /Developer/ }).click();
  await expect(page).toHaveURL(/\/developer$/);
  await expect(page.getByRole('heading', {level:1,name:'The Builder’s Lab'})).toBeVisible();
  await expect(page.locator('#projects details')).toHaveCount(6);
});

test('recruiter route and direct world URLs work without client JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(`${baseURL}/resume`);
    await expect(page.getByRole('heading', { name: 'Abitesh Pabbulate' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Sneak-Peek' })).toBeVisible();
    for (const route of ['editor','designer','developer','volleyball','about','contact']) {
      const response=await page.goto(`${baseURL}/${route}`); expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', {level:1})).toBeVisible();
    }
  } finally { await context.close(); }
});
