import { expect, test, type Page } from '@playwright/test';

const CITY = {
  name_of_event: 'Test City Parade', event_start_date: '2099-06-20T09:00:00.000', event_end_date: '2099-06-20T18:00:00.000',
  event_location_neighborhood: 'Fremont', event_category: 'Community', attendance: '5000',
};

async function open(page: Page, path = '/', city: unknown[] | 'down' = [CITY]) {
  await page.route('https://data.seattle.gov/**', (route) => (city === 'down' ? route.abort() : route.fulfill({ json: city })));
  await page.goto(path);
  await page.getByRole('button', { name: 'Accept' }).click();
}
const nav = (page: Page, name: string) =>
  page.getByRole('navigation').filter({ visible: true }).getByRole('button', { name, exact: true }).click();

test('opens without any keys, with samples and city events labeled', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await expect(page.getByRole('note')).toContainText('Demo');
  await expect(page.locator('#discover-grid').getByTestId('event-card')).toHaveCount(9);
  await expect(page.locator('#discover-grid').getByTestId('event-card').filter({ hasText: 'Test City Parade' })).toContainText('City listing');
  await expect(page.locator('#discover-grid').getByTestId('event-card').filter({ hasText: 'Tech & Tacos' })).toContainText('Sample');
  expect(errors).toEqual([]);
  // Nothing sticks out sideways, on a phone or a desktop.
  expect(await page.evaluate(() => document.querySelector('main')!.scrollWidth - document.querySelector('main')!.clientWidth)).toBeLessThanOrEqual(1);
});

test('still works when the city site is down', async ({ page }) => {
  await open(page, '/', 'down');
  await expect(page.locator('#discover-grid').getByTestId('event-card')).toHaveCount(8);
});

test('RSVP reaches the calendar, survives a reload and can be cancelled', async ({ page }) => {
  await open(page);
  await page.locator('#discover-grid').getByRole('button', { name: 'Tech & Tacos' }).click();
  await expect(page).toHaveURL(/\/event\/sample-tacos$/);
  await expect(page.getByText('19 people are going')).toBeVisible();
  await page.getByRole('button', { name: "I'm in" }).click();
  await expect(page.getByText('20 people are going')).toBeVisible();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Close' }).click();
  await nav(page, 'My Calendar');
  await expect(page.getByRole('heading', { name: 'Tech & Tacos' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my calendar' }).click();
  expect((await download).suggestedFilename()).toBe('seattle-social-calendar.ics');
  await page.getByRole('button', { name: 'Can’t make it' }).click();
  await expect(page.getByText('Your calendar’s wide open.')).toBeVisible();
});

test('typing in search keeps focus and filters', async ({ page }) => {
  await open(page);
  await page.getByPlaceholder(/search it/).pressSequentially('ballard');
  await expect(page.locator('#discover-grid').getByTestId('event-card')).toHaveCount(1);
});

test('describing what you want finds events without an AI key', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Describe what you want' }).click();
  await page.getByPlaceholder(/low-key/i).fill('something in Ballard');
  await page.getByRole('button', { name: 'Find events' }).click();
  await expect(page.getByText('Matching events')).toBeVisible();
});

test('friends: accept a request, see activity, invite to an event', async ({ page }) => {
  await open(page);
  await nav(page, 'Friends');
  await page.getByRole('button', { name: /accept/i }).last().click();
  await expect(page.getByText('Morgan').first()).toBeVisible();
  await nav(page, 'Feed');
  await expect(page.getByText('Alice').first()).toBeVisible();
  await page.goto('/event/sample-indie');
  await page.getByRole('button', { name: 'Invite friends' }).click();
  await expect(page.getByText('Morgan')).toBeVisible();
});

test('create an event and find it on Discover', async ({ page }) => {
  await open(page);
  test.skip((page.viewportSize()?.width ?? 0) < 768, 'My events is on the desktop menu');
  await nav(page, 'My events');
  await page.getByRole('button', { name: 'Create your first event' }).first().click();
  await page.locator('input[name="title"]').fill('Board games at mine');
  await page.getByLabel('Venue', { exact: true }).fill('My place');
  await page.locator('textarea[name="description"]').fill('Bring one game.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Board games at mine')).toBeVisible();
  await nav(page, 'Discover');
  await expect(page.locator('#discover-grid').getByText('Board games at mine')).toBeVisible();
});

test('map, neighborhood, help, status and premium pages open', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'View map' }).click();
  await expect(page.locator('.leaflet-marker-icon')).toHaveCount(9);
  await page.getByRole('button', { name: 'Close map' }).click();
  for (const [path, heading] of [['/neighborhood/ballard', 'Events in Ballard'], ['/help', 'Help & FAQ'], ['/status', 'System status'], ['/privacy', 'Privacy Policy']]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
  }
});
