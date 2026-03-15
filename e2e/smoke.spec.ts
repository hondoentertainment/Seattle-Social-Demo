import { test, expect } from '@playwright/test';

test.describe('Seattle Social', () => {
  test('home page loads and shows app shell', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /seattle|discover|loading/i }).first()).toBeVisible({ timeout: 15000 });
  });

  test('discover view shows event-related content when loaded', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const body = page.locator('body');
    await expect(body).toContainText(/discover|happening|events|weekend|seattle/i, { timeout: 10000 });
  });
});
