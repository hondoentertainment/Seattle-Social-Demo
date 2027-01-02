import { expect, test, type Page } from '@playwright/test';

const answer = async (page: Page, name: string, choices: string[]) => {
  for (const [i, choice] of choices.entries()) await page.getByRole('group').nth(i).getByText(choice, { exact: true }).click();
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Save my answer' }).click();
};
const noSideways = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

test('a group picks a night by passing links, with no accounts', async ({ page, browser }) => {
  await page.goto('/event/sample-synth');
  await page.getByRole('link', { name: 'Ask the group which night' }).click();
  await expect(page.getByRole('list', { name: 'Chosen options' }).getByText('Rooftop Synth Night')).toBeVisible();
  await page.getByLabel('Find an event').fill('ballard');
  await page.getByRole('button', { name: 'Add Ballard Brewery Walk' }).click();
  await page.getByLabel('What', { exact: true }).fill('Dinner at ours');
  await page.getByLabel('Day').fill('2099-05-01');
  await page.getByRole('button', { name: 'Add this idea' }).click();
  await page.getByLabel("What's it for?").fill('Birthday 🎂');
  await page.getByLabel('Your name').fill('Zoë');
  await page.getByRole('button', { name: 'Create the vote' }).click();
  await expect(page.getByRole('heading', { name: 'Birthday 🎂' })).toBeVisible();
  await noSideways(page);
  const invite = page.url();

  // Two friends answer from the same first link, on their own devices.
  const links: string[] = [];
  for (const [name, choices] of [['Ana', ['No', 'Yes', 'Maybe']], ['Ben', ['Yes', 'Yes', 'No']]] as const) {
    const friend = await (await browser.newContext()).newPage();
    await friend.goto(invite);
    await answer(friend, name, [...choices]);
    await expect(friend.getByRole('heading', { name: 'Send your answer to Zoë' })).toBeVisible();
    await expect(friend.getByRole('button', { name: /^Settle on/ })).toHaveCount(0);
    links.push(friend.url());
  }
  for (const link of links) await page.goto(link);
  await expect(page.getByText('3 people answered so far.')).toBeVisible();
  await expect(page.getByText('Ballard Brewery Walk works for everyone so far.')).toBeVisible();

  await page.getByRole('button', { name: 'Settle on Ballard Brewery Walk' }).click();
  const settled = page.url();
  const late = await (await browser.newContext()).newPage();
  await late.goto(settled);
  await expect(late.getByText("It's settled")).toBeVisible();
  const download = late.waitForEvent('download');
  await late.getByRole('button', { name: 'Add to my calendar' }).click();
  expect((await download).suggestedFilename()).toBe('Ballard_Brewery_Walk.ics');

  // The same name from someone else is questioned, not silently replaced.
  await answer(late, 'ana', ['Yes', 'Yes', 'Yes']);
  await expect(late.getByRole('alert')).toContainText('Someone already answered as ana');

  // The host's browser remembers the vote.
  await page.goto('/pick');
  await page.getByRole('link', { name: 'Birthday 🎂' }).click();
  await expect(page.getByText("It's settled")).toBeVisible();
});

test('a broken link says so', async ({ page }) => {
  await page.goto('/pick#abc');
  await expect(page.getByRole('heading', { name: 'This link is incomplete' })).toBeVisible();
});
