import { devices, expect, test } from '@playwright/test';
import { hexDistance, REGIONS, riftSites } from '../packages/game-core/src/index.js';

/*
 * Request #101: a Rift fight on a phone (touch, small screen) never stalls,
 * throws or keeps the controls locked for long, and the result card is not
 * covered by the enemies' intents.
 */
test.use({ ...devices['Pixel 7'] });

const PASSWORD = 'correct horse battery';
const randomName = () =>
  'Phone' +
  Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join(
    '',
  );

test('a Rift fight on a phone keeps going (request #101)', async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('Combat animation error')) errors.push(m.text());
  });
  await page.goto('/register');
  await page.getByLabel('Email').fill(`e2e-phone-${Date.now()}@example.com`);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  const name = randomName();
  await page.getByLabel('Name').fill(name);
  await page
    .getByTestId('nations')
    .getByRole('button', { name: /Kingdom of the West/ })
    .click();
  await page
    .getByTestId('starter-kits')
    .getByRole('button', { name: /^Sword/ })
    .click();
  await page.getByRole('button', { name: /^Suggested for/ }).click();
  await page.getByRole('button', { name: 'Create and enter the world' }).click();
  await expect(page).toHaveURL(/\/home$/);
  const { characters } = (await (await page.request.get('/api/characters')).json()) as {
    characters: Array<{ id: string; name: string }>;
  };
  const id = characters.find((c) => c.name === name)!.id;
  const west = REGIONS.west.capital!.hex;
  const dest = riftSites()
    .filter((s) => s.rift!.tier === 1 && !s.dungeon)
    .sort((a, b) => hexDistance(west, a) - hexDistance(west, b))[0]!;
  const moved = await page.request.post(`/api/characters/${id}/move`, {
    data: { to: { q: dest.q, r: dest.r } },
  });
  expect(moved.status(), await moved.text()).toBe(200);
  const enter = page.getByRole('button', { name: /Enter the Rift/ });
  // The hex screen follows the move through the world connection; if it lags, look again.
  for (let i = 0; i < 3; i++) {
    if (
      await enter.waitFor({ timeout: 8_000 }).then(
        () => true,
        () => false,
      )
    )
      break;
    await page.goto('/home');
  }
  await enter.click();
  await page.getByRole('button', { name: 'Enter solo' }).click();
  await expect(page).toHaveURL(/\/rifts\/runs\//);
  await page.getByTestId('map-room').first().tap();
  const end = page.getByRole('button', { name: 'End turn' });
  await expect(end).toBeEnabled({ timeout: 15_000 });

  const over = async () =>
    (await page.getByTestId('run-result').isVisible()) ||
    (await page.getByRole('heading', { name: 'Room cleared' }).isVisible());
  for (let round = 0; round < 4; round++) {
    if (await over()) break;
    const slash = page.getByRole('button', { name: /^Slash/ });
    if (await slash.isEnabled()) await slash.tap();
    // The hit plays out first; it may have cleared the room.
    await expect
      .poll(async () => (await over()) || (await end.isEnabled()), { timeout: 12_000 })
      .toBe(true);
    await page.waitForTimeout(1500);
    if (await over()) break;
    await end.tap();
    // The enemies' turn plays out and the controls come back quickly.
    await expect(end).toHaveAttribute('data-ready', 'true');
    await expect
      .poll(async () => (await over()) || (await end.isEnabled()), { timeout: 12_000 })
      .toBe(true);
  }
  if (await page.getByRole('heading', { name: 'Room cleared' }).isVisible()) {
    await page.getByRole('button', { name: 'Back to the map' }).tap();
    await expect(page.getByTestId('rift-map')).toBeVisible();
  } else if (await page.getByTestId('run-result').isVisible()) {
    // Nothing covers the result card's buttons.
    await page.getByRole('link', { name: 'Return home' }).tap();
    await expect(page).toHaveURL(/\/home$/);
  }
  expect(errors).toEqual([]);
});
