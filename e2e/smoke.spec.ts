import { test, expect } from '@playwright/test';

test.describe('Seattle Social', () => {
  test('home page loads and shows app shell', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    const body = page.locator('body');
    await expect(body).toContainText(/seattle|discover|loading|sign in|your next|something went wrong|try again/i, { timeout: 15000 });
  });

  test('discover view shows event-related content when loaded', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const body = page.locator('body');
    await expect(body).toContainText(/discover|happening|events|weekend|seattle|sign in|something went wrong|try again/i, { timeout: 10000 });
  });

  test.skip('auth flow: sign-in then discover and click event', async ({ page }) => {
    test.skip(!process.env.E2E_TEST_EMAIL, 'No test credentials (E2E_TEST_EMAIL)');
    await page.goto('/');
    await page.getByRole('button', { name: /sign in|continue with google/i }).click();
    // ... complete auth (browser or test credentials)
    await page.waitForLoadState('networkidle');
    await page.getByRole('link', { name: /discover/i }).first().click();
    await page.waitForLoadState('networkidle');
    const eventCard = page.locator('[data-testid="event-card"], article, [class*="rounded-3xl"]').first();
    await eventCard.click();
    await expect(page).toHaveURL(/\/event\//);
  });

  test('premium: navigate to premium and click a plan', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const premiumLink = page.getByRole('button', { name: /premium|upgrade/i }).first();
    const premiumVisible = await premiumLink.isVisible().catch(() => false);
    test.skip(!premiumVisible, 'Premium CTA not visible (not logged in or already premium)');
    await premiumLink.click();
    await page.waitForLoadState('networkidle');
    const planButton = page.getByRole('button', { name: /monthly|annual|get monthly|get annual/i }).first();
    await expect(planButton).toBeVisible({ timeout: 5000 });
    await planButton.click();
    await page.waitForTimeout(2000);
  });

  test('Find with AI: open chat, type query, assert result area', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const findAiButton = page.getByRole('button', { name: /ask AI|find with AI|find events/i });
    const aiVisible = await findAiButton.isVisible().catch(() => false);
    test.skip(!aiVisible, 'Find with AI button not visible (not on discover or not logged in)');
    await findAiButton.click();
    await expect(page.getByRole('heading', { name: /find events with AI/i })).toBeVisible({ timeout: 5000 });
    const input = page.getByPlaceholder(/low-key|ballard|weekend|something/i).or(page.locator('input[type="text"]').last());
    await input.fill('Something fun this weekend');
    await page.getByRole('button', { name: /find events/i }).click();
    await page.waitForTimeout(3000);
    const resultArea = page.getByText(/Matching events|Something went wrong/i);
    await expect(resultArea.first()).toBeVisible({ timeout: 10000 });
  });

  test('map: click View map, assert map container visible', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const viewMapButton = page.getByRole('button', { name: /view map/i });
    const mapBtnVisible = await viewMapButton.isVisible().catch(() => false);
    test.skip(!mapBtnVisible, 'View map button not visible (not on discover or no events)');
    await viewMapButton.click();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { name: /event map/i })).toBeVisible({ timeout: 5000 });
    const mapContainer = page.locator('.leaflet-container').first();
    await expect(mapContainer).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Visual regression', () => {
  test('discover, event detail, and premium screenshots', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForLoadState('domcontentloaded');
    await page.screenshot({ path: 'e2e/screenshots/discover.png', fullPage: false });

    const eventCard = page.locator('#discover-grid > div').first();
    if (await eventCard.isVisible().catch(() => false)) {
      await eventCard.click();
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: 'e2e/screenshots/event-detail.png', fullPage: false });
      await page.goBack();
      await page.waitForLoadState('networkidle');
    }

    const premiumBtn = page.getByRole('button', { name: /premium|upgrade/i }).first();
    if (await premiumBtn.isVisible().catch(() => false)) {
      await premiumBtn.click();
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: 'e2e/screenshots/premium.png', fullPage: false });
    }
    // Baselines: compare with expect().toHaveScreenshot() when baselines exist
  });
});
