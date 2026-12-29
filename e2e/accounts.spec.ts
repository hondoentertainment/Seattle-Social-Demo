/** Real accounts against the Firebase emulators. Run with `npm run test:accounts` (needs Java 21). */
import { expect, test, type Page } from '@playwright/test';

async function signUp(page: Page, name: string) {
  await page.route('https://data.seattle.gov/**', (route) => route.fulfill({ json: [] }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await page.getByPlaceholder('Your name').fill(name);
  await page.getByPlaceholder('you@example.com').fill(`${name.toLowerCase()}-${Date.now()}@example.com`);
  await page.locator('input[type="password"]').fill('correct-horse');
  await page.getByRole('button', { name: 'Create my account' }).click();
  for (const interest of ['Music', 'Networking', 'Nightlife']) await page.getByRole('button', { name: interest }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByRole('button', { name: 'Accept' }).click();
}
const nav = (page: Page, name: string) => page.getByRole('navigation').filter({ visible: true }).getByRole('button', { name, exact: true }).click();

test('two people sign up, become friends and see each other’s plans', async ({ browser }) => {
  const [ana, ben] = await Promise.all([browser.newPage(), browser.newPage()]);
  await signUp(ana, 'Ana');
  await signUp(ben, 'Ben');
  await expect(ana.getByRole('button', { name: 'Profile for Ana' })).toBeVisible();

  await nav(ana, 'Friends');
  await ana.getByPlaceholder(/email/i).fill('ben');
  await ana.getByRole('button', { name: /^search$/i }).click();
  await ana.getByRole('button', { name: 'Add', exact: true }).first().click();

  await nav(ben, 'Friends');
  await expect(ben.getByText('Ana').first()).toBeVisible();
  await ben.getByRole('button', { name: /^accept$/i }).click();

  await nav(ben, 'Discover');
  await ben.locator('#discover-grid').getByRole('button', { name: 'Tech & Tacos' }).click();
  await ben.getByRole('button', { name: "I'm in" }).click();
  await expect(ben.getByText('person is going').or(ben.getByText('people are going'))).toBeVisible();

  await ana.reload();
  await nav(ana, 'Feed');
  await expect(ana.getByText('Tech & Tacos')).toBeVisible();
  await expect(ana.getByText('Ben').first()).toBeVisible();
});
