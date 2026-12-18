import { expect, test, type Page } from '@playwright/test';
import { hexDistance, REGIONS, riftSites, worldMapHexes } from '../packages/game-core/src/index.js';
import { createDb } from '../packages/db/src/client.js';

const unique = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const PASSWORD = 'correct horse battery';

/** Letters-only random name (names cannot contain digits). */
const randomName = (prefix: string) =>
  prefix +
  Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join(
    '',
  );

const WEST_CAPITAL = REGIONS.west.capital!.hex;

/**
 * Travel (request #43) through the API to the nearest tier-1 Rift entrance or
 * river from the West capital. The page follows through the world connection.
 */
async function travel(page: Page, name: string, to: 'rift' | 'river') {
  const { characters } = (await (await page.request.get('/api/characters')).json()) as {
    characters: Array<{ id: string; name: string }>;
  };
  const id = characters.find((c) => c.name === name)!.id;
  const candidates =
    to === 'rift'
      ? riftSites().filter((s) => s.rift!.tier === 1 && !s.dungeon)
      : worldMapHexes().filter((h) => h.terrain === 'river');
  const dest = [...candidates].sort(
    (a, b) => hexDistance(WEST_CAPITAL, a) - hexDistance(WEST_CAPITAL, b),
  )[0]!;
  const res = await page.request.post(`/api/characters/${id}/move`, {
    data: { to: { q: dest.q, r: dest.r } },
  });
  expect(res.status()).toBe(200);
  return { q: dest.q, r: dest.r };
}

async function register(page: Page, email: string) {
  await page.goto('/register');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/characters\/new$/);
}

async function createCharacter(
  page: Page,
  name: string,
  kit = 'Sword',
  spend?: (board: ReturnType<Page['getByTestId']>) => Promise<void>,
) {
  await page.getByLabel('Name').fill(name);
  // Request #43: nation of origin (start in its capital) and a starting kit.
  await page
    .getByTestId('nations')
    .getByRole('button', { name: /Kingdom of the West/ })
    .click();
  await page
    .getByTestId('starter-kits')
    .getByRole('button', { name: new RegExp(`^${kit}`) })
    .click();
  // Request #169: every attribute point is spent at creation.
  const board = page.getByTestId('create-attributes');
  if (spend) await spend(board);
  else await board.getByRole('button', { name: /^Suggested for/ }).click();
  await expect(page.getByTestId('points-remaining')).toContainText('0 / 12');
  await page.getByRole('button', { name: 'Create and enter the world' }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByTestId('self-name')).toHaveText(name);
}

test('register → create character → enter the world → log out → log in', async ({ page }) => {
  const email = `e2e-${unique()}@example.com`;
  const name = randomName('Hero');

  await register(page, email);
  await page.screenshot({ path: 'test-results/screens/01-create.png' });
  await createCharacter(page, name);

  // The hex you stand on: the capital of your nation (request #43), its actions and the hex chat.
  await expect(page.getByTestId('connection-status')).toContainText('Online');
  await expect(page.getByTestId('place-name')).toHaveText(REGIONS.west.capital!.name);
  await expect(page.getByTestId('top-ap')).toHaveText('120/120');
  await page.screenshot({ path: 'test-results/screens/02-home.png' });
  // Request #143: travelling is the World button (no Travel station on the hex).
  await expect(page.getByRole('button', { name: 'Travel', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'World', exact: true }).click();
  await expect(page).toHaveURL(/\/world$/);
  await expect(page.getByTestId('player-list')).toContainText(name);
  await expect(page.getByTestId('world-tick')).toBeAttached();
  // The continent: you stand in the West capital (centre of the view).
  const canvas = page.locator('.world-map canvas');
  await expect(async () => {
    await canvas.click(); // the scene may still be loading
    await expect(page.getByTestId('hex-info')).toContainText('West Capital', { timeout: 500 });
  }).toPass();
  await page.screenshot({ path: 'test-results/screens/02-world.png' });
  // Travel (request #43): select a hex to the right and pay AP to go there.
  const box = (await canvas.boundingBox())!;
  await canvas.click({ position: { x: box.width / 2 + 140, y: box.height / 2 } });
  await expect(page.getByTestId('travel')).toContainText('AP');
  await page.getByTestId('travel').click();
  await expect(page.getByTestId('hex-info')).toContainText('0 away');
  await expect(page.getByTestId('top-ap')).not.toHaveText('120/120');
  for (let i = 0; i < 8; i++) await page.keyboard.press('-');
  await page.screenshot({ path: 'test-results/screens/02-world-continent.png' });

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  // Straight back in with the last character played, on the hex where it stopped.
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByTestId('self-name')).toHaveText(name);
  // Switching character is a small corner button.
  await page.getByRole('button', { name: 'Switch character' }).click();
  await expect(page).toHaveURL(/\/characters$/);
  await expect(page.getByTestId('character-card')).toContainText(name);
  await expect(page.getByTestId('locked-slot')).toBeVisible();
  await page.screenshot({ path: 'test-results/screens/03-select.png' });
});

test('shows validation errors', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Email').fill('nope');
  await page.getByLabel('Password', { exact: true }).fill('short');
  await page.getByLabel('Confirm password').fill('different');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await expect(page.getByText('Passwords do not match.')).toBeVisible();
});

test('players see each other in real time', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  const nameA = randomName('Alda');
  const nameB = randomName('Brann');

  await register(a, `e2e-a-${unique()}@example.com`);
  await createCharacter(a, nameA);
  await register(b, `e2e-b-${unique()}@example.com`);
  await createCharacter(b, nameB);

  // Hex chat: both stand in the starting town and hear each other.
  // Request #185: the chat is folded into a button until you open it.
  await a.getByRole('button', { name: 'Chat', exact: true }).click();
  await b.getByRole('button', { name: 'Chat', exact: true }).click();
  await a.getByLabel('Message').fill('Well met!');
  await a.getByRole('button', { name: 'Send' }).click();
  await expect(b.getByTestId('hex-chat-log')).toContainText(`${nameA}Well met!`);
  await expect(a.getByTestId('hex-here')).toContainText(nameB);

  await a.getByRole('link', { name: 'World', exact: true }).click();
  await b.getByRole('link', { name: 'World', exact: true }).click();

  // Request #125: the world map shows only you and your friends.
  await expect(a.getByTestId('player-list')).toContainText(nameA);
  await expect(a.getByTestId('player-list')).not.toContainText(nameB);
  await expect(b.getByTestId('player-list')).not.toContainText(nameA);

  await b.close();
  // Close it: an open world page keeps its canvas map rendering during later tests.
  await a.context().close();
  await b.context().close();
});

test('face-to-face trade on the same hex (request #127)', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  const nameA = randomName('Tora');
  const nameB = randomName('Ulric');
  await register(a, `e2e-ta-${unique()}@example.com`);
  await createCharacter(a, nameA);
  await register(b, `e2e-tb-${unique()}@example.com`);
  await createCharacter(b, nameB);
  await a.getByRole('button', { name: 'Chat', exact: true }).click();
  await expect(a.getByTestId('hex-here')).toContainText(nameB);
  await a.getByTestId(`trade-${nameB}`).click();
  await expect(b.getByTestId('exchange-invite')).toContainText(nameA);
  await b
    .getByTestId('exchange-invite')
    .getByRole('button', { name: 'Trade', exact: true })
    .click();
  await expect(a.getByTestId('exchange-window')).toBeVisible();
  await expect(b.getByTestId('exchange-window')).toBeVisible();
  // A gives the first item of the bag; both accept.
  await a.getByTestId('exchange-window').locator('.xc-bag-grid .xc-item').first().click();
  await expect(b.getByTestId('exchange-side').nth(1).locator('.xc-item')).toHaveCount(1);
  await b.screenshot({ path: 'test-results/screens/trade-window.png' });
  await a.getByTestId('exchange-ready').click();
  await b.getByTestId('exchange-ready').click();
  await expect(a.getByTestId('exchange-window')).toHaveCount(0);
  await expect(b.getByTestId('exchange-window')).toHaveCount(0);
  await a.context().close();
  await b.context().close();
});

test('a house: buy a finished one, buy furniture, place it (requests #128, #129)', async ({
  page,
}) => {
  await register(page, `e2e-house-${unique()}@example.com`);
  const name = randomName('Homer');
  await createCharacter(page, name);
  const { sql, close } = createDb(
    process.env.TEST_DATABASE_URL ?? 'postgres://realms:realms@localhost:5432/living_realms_test',
  );
  await sql`update characters set gold = 2000 where name = ${name}`;
  await close();
  await page.goto('/house');
  await expect(page.getByTestId('buy-lot')).toBeVisible();
  await page.screenshot({ path: 'test-results/screens/house-district.png' });
  await page.getByTestId('buy-ready-house').click();
  await page.getByRole('tab', { name: 'Buy' }).click();
  await page.locator('.house-offer').filter({ hasText: 'Plain Table' }).getByRole('button').click();
  await page.getByRole('tab', { name: /Your furniture/ }).click();
  await page.getByRole('button', { name: 'Place Plain Table' }).click();
  await page.getByTestId('tile-2-2').hover({ force: true });
  await page.getByTestId('tile-2-2').click({ force: true });
  await expect(page.getByTestId('piece-plain_table')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/screens/house-room.png' });
});

test('one active character per account: a second tab takes over', async ({ browser }) => {
  const context = await browser.newContext();
  const first = await context.newPage();
  await register(first, `e2e-solo-${unique()}@example.com`);
  await createCharacter(first, randomName('Solo'));

  const second = await context.newPage();
  await second.goto('/characters');
  await second.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(second.getByTestId('connection-status')).toContainText('Online');

  await expect(first.getByRole('heading', { name: 'Playing elsewhere' })).toBeVisible();
  await first.screenshot({ path: 'test-results/screens/04-replaced.png' });
  await context.close(); // stop the canvas map rendering in these pages
});

test('character system: attributes, starting weapon, sheet and equipment', async ({ page }) => {
  await register(page, `e2e-sheet-${unique()}@example.com`);
  const name = randomName('Archer');
  // Request #169: the point buy is at creation, and says what each point gives.
  await createCharacter(page, name, 'Bow', async (board) => {
    await expect(board).toContainText('12 / 12 points left');
    await expect(page.getByRole('button', { name: 'Create and enter the world' })).toBeDisabled();
    for (let i = 0; i < 5; i++)
      await board.getByRole('button', { name: 'Increase Agility' }).click();
    for (let i = 0; i < 4; i++)
      await board.getByRole('button', { name: 'Increase Endurance' }).click();
    await board.getByRole('button', { name: 'Increase Precision' }).click();
    for (let i = 0; i < 2; i++) await board.getByRole('button', { name: 'Increase Will' }).click();
    await expect(page.getByTestId('preview-hp')).toHaveText(String(40 + 6 * 9));
    await page.getByTestId('attr-help-endurance').hover();
    await expect(page.getByTestId('attr-tip')).toContainText('maximum HP');
    await page.screenshot({ path: 'test-results/screens/05-create.png' });
  });

  await page.getByRole('link', { name: 'Character', exact: true }).click();
  await expect(page.getByTestId('sheet-name')).toHaveText(name);
  await expect(page.getByTestId('sheet-attr-agility')).toHaveText('10');
  await expect(page.getByTestId('sheet-attr-precision')).toHaveText('6');
  await expect(page.getByTestId('stat-hp')).toHaveText(String(40 + 6 * 9));
  await page.getByTestId('stat-hp').hover();
  await expect(page.getByTestId('stat-tip')).toContainText('per Endurance');
  await page.screenshot({ path: 'test-results/screens/06-sheet.png', fullPage: true });
  // Request #169: one free full reset for characters made before the point buy
  // moved to creation; new ones have none.
  await expect(page.getByTestId('reset-attributes')).toHaveCount(0);
  {
    const { sql, close } = createDb(
      process.env.TEST_DATABASE_URL ?? 'postgres://realms:realms@localhost:5432/living_realms_test',
    );
    await sql`update characters set attribute_resets = 0 where name = ${name}`;
    await close();
  }
  await page.reload();
  await page.getByTestId('reset-attributes').click();
  await page.getByTestId('reset-confirm').click();
  const allocate = page.getByTestId('allocate');
  await expect(allocate).toContainText('12 / 12 points left');
  for (let i = 0; i < 5; i++)
    await allocate.getByRole('button', { name: 'Increase Endurance' }).click();
  await page.getByRole('button', { name: 'Confirm attributes' }).click();
  await expect(allocate).toContainText('7 / 7 points left');
  for (let i = 0; i < 5; i++)
    await allocate.getByRole('button', { name: 'Increase Agility' }).click();
  for (let i = 0; i < 2; i++) await allocate.getByRole('button', { name: 'Increase Will' }).click();
  await page.getByRole('button', { name: 'Confirm attributes' }).click();
  await expect(page.getByTestId('sheet-attr-endurance')).toHaveText('10');
  await expect(page.getByTestId('reset-attributes')).toHaveCount(0);

  // Abilities tab: weapon abilities and basic actions are always there; no skills learned yet.
  await page.getByRole('tab', { name: /Abilities/ }).click();
  await expect(page.getByTestId('abilities')).toContainText('Marking Shot');
  await expect(page.getByTestId('basic-actions')).toContainText('Swap Position');
  await expect(page.getByTestId('loadout')).toContainText('Empty');
  await expect(page.getByTestId('library-empty')).toBeVisible();
  await page.screenshot({ path: 'test-results/screens/06b-abilities.png', fullPage: true });
  await page.getByRole('tab', { name: /Professions/ }).click();
  // Request #81: survival-game style list with rank squares.
  await expect(page.getByTestId('skills-panel')).toBeVisible();
  await expect(page.getByTestId('profession-fishing')).toContainText('Novice');
  await page.screenshot({ path: 'test-results/screens/06c-skills.png', fullPage: true });
  await page.getByRole('tab', { name: /Equipment/ }).click();

  // Drag and drop: the bow goes to the bag and back to the main hand.
  await page
    .getByRole('button', { name: 'Main hand: Hunting Bow' })
    .dragTo(page.getByTestId('inventory'));
  await expect(page.getByLabel('Main hand: empty')).toBeVisible();
  const bow = page.getByTestId('bag-item-hunting_bow');
  await bow.hover();
  await expect(page.getByTestId('item-tooltip')).toContainText('Aimed Shot');
  // Item card parts (request #37): rarity and BASE-attribute requirements.
  await expect(page.getByTestId('item-tooltip')).toHaveAttribute('data-rarity', 'common');
  await expect(page.getByTestId('item-tooltip')).toContainText('Common');
  await expect(page.getByTestId('item-tooltip')).toContainText('Requires');
  await expect(page.getByTestId('item-tooltip')).toContainText('Precision');
  await page.screenshot({ path: 'test-results/screens/06c-tooltip.png' });
  await bow.dragTo(page.getByTestId('slot-mainHand'));
  await expect(page.getByRole('button', { name: 'Main hand: Hunting Bow' })).toBeVisible();
  await page.getByRole('tab', { name: /Abilities/ }).click();
  await expect(page.getByTestId('abilities')).toContainText('Aimed Shot');

  // Request #68: right click on a bag item → Drop → confirm; it is gone.
  await page.getByRole('tab', { name: /Equipment/ }).click();
  await page
    .getByRole('button', { name: 'Main hand: Hunting Bow' })
    .dragTo(page.getByTestId('inventory'));
  await page.getByTestId('bag-item-hunting_bow').click({ button: 'right' });
  await expect(page.getByTestId('item-menu')).toBeVisible();
  await page.getByTestId('item-menu-drop').click();
  await expect(page.getByTestId('drop-dialog')).toContainText('Drop Hunting Bow?');
  await page.getByTestId('drop-confirm').click();
  await expect(page.getByTestId('bag-item-hunting_bow')).toHaveCount(0);
});

test('Rift: map, live actions, block, end turn, enemy phase, abandon', async ({ page }) => {
  // Request #97: the battlefield froze when an animation threw (PixiJS stops its ticker).
  const animationErrors: string[] = [];
  page.on('pageerror', (e) => animationErrors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('Combat animation error'))
      animationErrors.push(m.text());
  });
  await register(page, `e2e-rift-${unique()}@example.com`);
  const raider = randomName('Raider');
  await createCharacter(page, raider);
  // Rifts open on certain hexes (request #43) and there is no Rifts tab
  // (request #50): you go there and enter from the hex.
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Rifts' }),
  ).toHaveCount(0);
  await travel(page, raider, 'rift');
  await page.getByRole('button', { name: /Enter the Rift/ }).click();
  await expect(page.getByTestId('rift-card')).toContainText('Tier 1');
  await expect(page.getByTestId('top-ap')).toHaveText(/^1\d\d\/120$/);
  await page.getByRole('button', { name: 'Enter solo' }).click();
  await expect(page).toHaveURL(/\/rifts\/runs\//);
  // The Rift map (request #186): branching paths; the first row is always a fight.
  await expect(page.getByTestId('rift-map')).toBeVisible();
  // Request #186: the whole map is visible — every room shows its type.
  await expect(page.locator('.map-room[data-type="boss"]')).toBeVisible();
  await expect(page.getByTestId('map-room').first()).toHaveAttribute('data-type', 'combat');
  await page.screenshot({ path: 'test-results/screens/06-rift-map.png' });
  await page.getByTestId('map-room').first().click();

  // PvE turn (Slay the Spire): actions happen at once, then the enemies act.
  await expect(page.getByText('Your turn')).toBeVisible();
  await expect(page.getByTestId('round')).toHaveText('Round 1');
  await expect(page.getByTestId('my-focus')).toHaveText('3');
  // Slay-the-Spire style intents: enemies show what they will do.
  await expect(page.getByTestId('intent').first()).toBeVisible();

  // Only the nearest column is in melee reach, so Slash happens at once.
  await page.getByRole('button', { name: /^Slash/ }).click();
  await expect(page.getByTestId('combat-log')).toContainText('uses Slash');
  // A sword's basic attack costs 2 Focus (heavy weapons 3, daggers 1).
  await expect(page.getByTestId('my-focus')).toHaveText('1');
  await page.getByRole('button', { name: /^Dodge/ }).click();
  await expect(page.getByTestId('my-focus')).toHaveText('0');
  await page.waitForTimeout(700);
  await page.screenshot({ path: 'test-results/screens/07-combat.png' });

  await page.getByRole('button', { name: 'End turn' }).click();
  // The enemy phase plays out on the canvas first (the text log keeps pace with it).
  await expect(page.getByTestId('combat-log')).toContainText('Round 2', { timeout: 20_000 });
  expect(animationErrors).toEqual([]);

  // Request #184: a weapon's second power has a cooldown — after Riposte its
  // tile shows the rounds left, centred, and cannot be used again.
  await expect(page.getByText('Your turn')).toBeVisible({ timeout: 20_000 });
  const riposte = page.getByRole('button', { name: /^Riposte/ });
  // A Chill from the enemies (random encounter) can leave too little Focus:
  // wait for a round with enough of it.
  for (let i = 0; i < 4 && !(await riposte.isEnabled()); i++) {
    const round = await page.getByTestId('round').textContent();
    await page.getByRole('button', { name: 'End turn' }).click();
    await expect(page.getByTestId('round')).not.toHaveText(round ?? '', { timeout: 20_000 });
    await expect(page.getByText('Your turn')).toBeVisible({ timeout: 20_000 });
  }
  await riposte.click();
  await expect(page.getByTestId('combat-log')).toContainText('uses Riposte');
  await expect(riposte.getByTestId('slot-cooldown')).toHaveText('2');
  await expect(riposte).toBeDisabled();
  await page.screenshot({ path: 'test-results/screens/07b-cooldown.png' });

  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Abandon' }).click();
  await expect(page.getByTestId('run-result')).toContainText('You fled the Rift');
  // Request #43: a lost Rift costs every equipped item 1–3% durability.
  // Request #159: the damaged gear as a line with a quality bar.
  await expect(page.getByTestId('run-result')).toContainText(/Training Sword9[789]\/100/);
});

test('rooms without a fight never lock the run, on a phone too (request #70)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await register(page, `e2e-room-${unique()}@example.com`);
  const name = randomName('Looter');
  await createCharacter(page, name);
  await travel(page, name, 'rift');
  await page.goto('/rifts');
  await page.getByRole('button', { name: 'Enter solo' }).click();
  await expect(page.getByTestId('rift-map')).toBeVisible();
  // Make every first room a treasure room.
  const runId = page.url().split('/').pop()!;
  const { sql, close } = createDb(
    process.env.TEST_DATABASE_URL ?? 'postgres://realms:realms@localhost:5432/living_realms_test',
  );
  const [row] = await sql`select state from rift_runs where id = ${runId}`;
  const state = row!.state as { map: { nodes: Array<{ row: number; type: string }> } };
  for (const n of state.map.nodes) if (n.row === 0) n.type = 'loot';
  await sql`update rift_runs set state = ${JSON.stringify(state)}::jsonb where id = ${runId}`;
  await close();
  await page.reload();
  await page.getByTestId('map-room').first().click();
  const outcome = page.getByTestId('room-outcome');
  await expect(outcome).toBeVisible();
  // The window and its button sit inside the screen (they once rendered off it).
  const box = (await page.getByRole('button', { name: 'Continue' }).boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(844);
  expect(box.y).toBeGreaterThanOrEqual(0);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByTestId('rift-map')).toBeVisible();
  await expect(outcome).toHaveCount(0);
});

test('friends + private lobby + group Rift with two players', async ({ browser }) => {
  test.setTimeout(90_000); // two players, a lobby and a replayed enemy phase on a software-rendered canvas
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  const nameA = randomName('Lead');
  const nameB = randomName('Mate');
  await register(a, `e2e-la-${unique()}@example.com`);
  await createCharacter(a, nameA);
  await register(b, `e2e-lb-${unique()}@example.com`);
  await createCharacter(b, nameB);
  // Both travel to the same Rift entrance (request #43).
  await travel(a, nameA, 'rift');
  await travel(b, nameB, 'rift');

  // A sends a friend request; B accepts.
  // Request #145: friends live in the Allies menu, top right.
  await a.getByTestId('friends-link').click();
  await a.getByLabel('Add a friend by character name').fill(nameB);
  await a.getByRole('button', { name: 'Send request' }).click();
  await expect(a.getByText('Sent requests')).toBeVisible();
  await expect(b.getByTestId('friends-link')).toHaveAccessibleName(/1 requests/, {
    timeout: 20_000,
  });
  await b.getByTestId('friends-link').click();
  await b.getByRole('button', { name: 'Accept' }).click();
  await expect(b.getByTestId('friends')).toContainText(nameA);
  await b.screenshot({ path: 'test-results/screens/08a-allies.png' });
  await b.keyboard.press('Escape');

  // A creates a private lobby and invites B.
  await a.goto('/rifts');
  await a.getByLabel('Private (invite only)').check();
  await a.getByRole('button', { name: 'Create lobby' }).click();
  await expect(a).toHaveURL(/\/rifts\/lobbies\//);
  await a.getByRole('button', { name: 'Invite' }).click();

  // B accepts the invitation, then gets ready.
  await b.goto('/rifts');
  await expect(b.getByTestId('invites')).toContainText(nameA);
  await b.getByTestId('invites').getByRole('button', { name: 'Join' }).click();
  await expect(b).toHaveURL(/\/rifts\/lobbies\//);
  await expect(a.getByTestId('lobby-member')).toHaveCount(2);
  await b.getByRole('button', { name: "I'm ready" }).click();
  await a.screenshot({ path: 'test-results/screens/08-lobby.png', fullPage: true });

  // A starts: both land on the Rift map and vote for the same first room.
  await a.getByRole('button', { name: 'Enter the Rift' }).click();
  await expect(a).toHaveURL(/\/rifts\/runs\//);
  await expect(b).toHaveURL(/\/rifts\/runs\//);
  await a.getByTestId('map-room').first().click();
  await expect(a.getByText('Waiting for the others to vote')).toBeVisible();
  await b.getByTestId('map-room').first().click();
  await expect(a.getByTestId('unit-party')).toHaveCount(2, { timeout: 10_000 });
  await expect(b.getByTestId('unit-party')).toHaveCount(2, { timeout: 10_000 });

  // Both act at the same time; the enemies act once both end their turn.
  await a.getByRole('button', { name: 'End turn' }).click();
  await expect(a.getByTestId('waiting')).toContainText(`Waiting for ${nameB}`);
  await b.getByRole('button', { name: 'End turn' }).click();
  await expect(b.getByTestId('round')).toHaveText('Round 2', { timeout: 20_000 });
  await b.screenshot({ path: 'test-results/screens/09-group-combat.png' });

  // B leaves; A keeps fighting and sees it in the log.
  b.once('dialog', (d) => d.accept());
  await b.getByRole('button', { name: 'Abandon' }).click();
  await expect(b.getByTestId('run-result')).toContainText('You fled the Rift');
  await expect(a.getByTestId('unit-party').filter({ hasText: nameB })).toContainText('(left)', {
    timeout: 10_000,
  });
  // The text log waits for the canvas to finish replaying the enemy phase, and
  // a page in the background barely animates: bring A to the front first.
  await a.bringToFront();
  await expect(a.getByTestId('combat-log')).toContainText(`${nameB} left the Rift.`, {
    timeout: 20_000,
  });
});

test('professions: Mastery sections, fishing with a rod, inspect a profile', async ({ page }) => {
  await register(page, `e2e-prof-${unique()}@example.com`);
  const angler = randomName('Angler');
  await createCharacter(page, angler);
  // Fishing needs a river (request #43).
  await travel(page, angler, 'river');
  await expect(page.getByTestId('place-name')).toContainText('River');
  await page.reload();
  // Request #81: gathering happens on the hex — one action, its drops with %.
  const fishing = page.getByTestId('gather-fishing');
  await expect(fishing.getByTestId('drop-raw_fish')).toContainText('%');
  await expect(fishing.getByTestId('profession-node')).toContainText('left');
  // Request #142: only real time (no AP); you can cancel; the reward comes at the end.
  await fishing.getByLabel('Attempts of Fish').fill('3');
  await fishing.getByTestId('gather-time-fishing').click();
  await expect(page.getByTestId('profession-job')).toHaveAttribute('data-status', 'running');
  await expect(page.getByTestId('cancel-job')).toBeVisible();
  {
    const { sql, close } = createDb(
      process.env.TEST_DATABASE_URL ?? 'postgres://realms:realms@localhost:5432/living_realms_test',
    );
    await sql`update profession_jobs set finishes_at = now() - interval '1 second' where character_id = (select id from characters where name = ${angler})`;
    await close();
  }
  await page.reload();
  await expect(page.getByTestId('profession-job')).toHaveAttribute('data-status', 'done');
  await expect(page.getByTestId('profession-job')).toContainText('Mastery');
  await page.screenshot({ path: 'test-results/screens/10-gathering.png' });
  // Requests #147/#162: the People of the hex, on their own screen.
  await page.getByRole('button', { name: 'People', exact: true }).click();
  await expect(page).toHaveURL(/\/people$/);
  await expect(page.getByTestId('locals')).toBeVisible();
  await page.screenshot({ path: 'test-results/screens/10a-people.png' });
  // Request #148: no more rumours.
  await page.getByTestId('back-button').click();
  await expect(page.getByRole('button', { name: 'Rumours', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Crafts', exact: true }).click();
  // Request #51: two sections, Novice ranks, the starter rod in the bag.
  await expect(page.getByTestId('section-gathering')).toContainText('Gathering Mastery');
  await expect(page.getByTestId('section-crafting')).toContainText('Crafting Mastery');
  await expect(page.getByTestId('profession-scribing')).toContainText('Novice');
  await expect(page.getByTestId('profession-fishing')).toContainText('Novice');
  await page.getByTestId('profession-fishing').click();
  await expect(page.getByTestId('profession-tool')).toContainText('Fishing Rod');
  await expect(page.getByTestId('profession-stats')).toContainText('3 attempts');
  await page.screenshot({ path: 'test-results/screens/10-professions.png' });
  // Crafting: higher recipes are listed as not unlocked yet.
  await page.getByTestId('profession-carpentry').click();
  await expect(page.getByTestId('locked-recipes')).toContainText('unlocks at Apprentice');
  // Inspect a professional profile (here: your own, by name).
  await page.getByLabel('Character to inspect').fill(angler);
  await page.getByRole('button', { name: 'Inspect' }).click();
  await expect(page.getByTestId('profession-profile')).toContainText(angler);
  await expect(page.getByTestId('profile-fishing')).toContainText('3 attempts');
  await page.screenshot({ path: 'test-results/screens/10b-profession-profile.png' });
});

test('city storage: grids, drag and drop, search, sort (requests #52, #59)', async ({ page }) => {
  await register(page, `e2e-store-${unique()}@example.com`);
  await createCharacter(page, randomName('Keeper'));
  // New characters start in their capital, with the four basic tools in the bag.
  await page.goto('/city/storage');
  const bag = page.getByTestId('bag');
  const storage = page.getByTestId('storage');
  await expect(bag.getByTestId('bag-item-fishing_rod')).toBeVisible();
  // Drag the rod onto storage slot 7: it stays there.
  await bag.getByTestId('bag-item-fishing_rod').dragTo(storage.getByTestId('storage-cell-7'));
  await expect(storage.getByTestId('storage-item-fishing_rod')).toHaveAttribute('data-slot', '7');
  await expect(bag.getByTestId('bag-item-fishing_rod')).toHaveCount(0);
  // Search dims what does not match (nothing moves).
  await page.getByLabel('Search the bag and storage').fill('pick');
  await expect(bag.getByTestId('bag-item-felling_axe')).toHaveAttribute('data-dim', 'true');
  await expect(bag.getByTestId('bag-item-pickaxe')).not.toHaveAttribute('data-dim', 'true');
  await page.getByLabel('Search the bag and storage').fill('');
  // Back into the bag, at slot 12; then Sort packs the bag again.
  await storage.getByTestId('storage-item-fishing_rod').dragTo(bag.getByTestId('bag-cell-12'));
  await expect(bag.getByTestId('bag-item-fishing_rod')).toHaveAttribute('data-slot', '12');
  await page.getByRole('button', { name: 'Sort the bag' }).click();
  await expect(bag.getByTestId('bag-cell-12')).toBeVisible();
  await page.screenshot({ path: 'test-results/screens/12-storage.png' });
  // Request #166: the general store is the capital's shopkeeper, in People.
  await page.goto('/people');
  await expect(page.getByTestId('shop')).toBeVisible();
  // Request #177: one search over everyone's wares; nobody sells nonsense.
  await page.getByLabel('Search what they offer').fill('draught');
  await expect(page.getByTestId('shop')).toContainText('Healing Draught');
  await expect(page.getByTestId('shop')).not.toContainText('Mana Tonic');
  await page.screenshot({ path: 'test-results/screens/12b-shop.png' });
  await page.getByLabel('Search what they offer').fill('zzzz');
  await expect(page.getByTestId('people-no-match')).toBeVisible();
  await page.getByLabel('Search what they offer').fill('');
  await expect(page.getByTestId('shop')).toBeVisible();
  // Request #182: the capital's artisans are people too — pick one, pick a recipe.
  await page
    .getByRole('button', { name: /Carpentry/ })
    .first()
    .click();
  await expect(page.getByTestId('npc-artisan')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Order / }).first()).toBeVisible();
  // The one search finds what artisans make too.
  await page.getByLabel('Search what they offer').fill('plank');
  await expect(page.getByTestId('npc-artisan')).toContainText('Plank');
  await page.getByLabel('Search what they offer').fill('');
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'test-results/screens/12d-artisan.png' });
  // Request #63: the player market — on its own page (request #166).
  await page.goto('/market');
  // Request #189: tabs Buy / Wanted / Sell; sell from the bag at a price per unit.
  await page.getByTestId('tab-sell').click();
  await page.getByTestId('market-bag').getByTestId('bag-item-fishing_rod').click();
  await page.getByLabel('Price in gold').fill('15');
  await page.getByRole('button', { name: 'Put up for sale' }).click();
  await expect(page.getByTestId('my-listings')).toContainText('Fishing Rod');
  // It shows in Buy, found by search and category.
  await page.getByTestId('tab-buy').click();
  await page.getByLabel('Search the market').fill('rod');
  await expect(
    page.getByTestId('market-offer').filter({ has: page.getByText('You', { exact: true }) }),
  ).toContainText('Fishing Rod');
  await page.getByRole('radio', { name: 'Materials' }).click();
  await expect(page.getByTestId('market-offer')).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByTestId('market-offer').first()).toBeVisible();
  await page.screenshot({ path: 'test-results/screens/12c-market.png' });
  // A buy order ("Wanted") holds the gold until someone fills it.
  {
    const { characters } = (await (await page.request.get('/api/characters')).json()) as {
      characters: Array<{ id: string }>;
    };
    const { sql, close } = createDb(
      process.env.TEST_DATABASE_URL ?? 'postgres://realms:realms@localhost:5432/living_realms_test',
    );
    await sql`update characters set gold = 50 where id = ${characters[0]!.id}`;
    await close();
    await page.reload();
  }
  await page.getByTestId('tab-wanted').click();
  await page.getByRole('button', { name: 'Post a buy order' }).click();
  await page.getByLabel('Find an item to ask for').fill('moss');
  await page.getByRole('option', { name: /Rift Moss/ }).click();
  const gold = Number((await page.getByTestId('market-gold').textContent())!.split(' ')[0]);
  await page.getByLabel('Gold each').fill('1');
  await page.getByRole('button', { name: 'Hold 1 gold and post' }).click();
  await expect(
    page.getByTestId('market-order').filter({ has: page.getByText('You', { exact: true }) }),
  ).toContainText('Rift Moss');
  await expect(page.getByTestId('market-gold')).toHaveText(`${gold - 1} gold`);
  await page.screenshot({ path: 'test-results/screens/12e-market-wanted.png' });
  await page.getByRole('button', { name: 'Cancel the order for Rift Moss' }).click();
  await expect(page.getByTestId('market-gold')).toHaveText(`${gold} gold`);
  await page.getByTestId('tab-sell').click();
  await page.getByRole('button', { name: 'Take back Fishing Rod' }).click();
  await expect(page.getByTestId('my-listings')).toHaveCount(0);
  // Request #54: the blacksmith shows what an upgrade changes (request #182: its own place).
  await page.goto('/city/storage');
  await page.getByRole('tab', { name: 'Blacksmith' }).click();
  // Request #152: pick an item on the left; the right shows costs as item cards and the comparison.
  await page.getByTestId('blacksmith').getByTestId('smith-item-training_sword').first().click();
  await expect(page.getByTestId('smith-detail')).toContainText('→ +1');
  // Request #153: what changes, with the gain in green.
  await expect(page.getByTestId('upgrade-compare')).toContainText('Base damage');
  await page.screenshot({ path: 'test-results/screens/13-blacksmith-compare.png' });
});

test('guild: the Guild tab offers to found one with an emblem (request #57)', async ({ page }) => {
  await register(page, `e2e-guild-${unique()}@example.com`);
  await createCharacter(page, randomName('Founder'));
  // Request #144: the Guild has its own entry in the bottom bar.
  await page.getByTestId('guild-link').click();
  await expect(page.getByTestId('guild-found')).toContainText('Found a guild');
  await page.getByLabel('Guild name').fill('Silver Hawks');
  await page.getByRole('radio', { name: 'eagle' }).click();
  await page.getByRole('radio', { name: '#1565c0' }).click();
  await expect(page.getByRole('radio', { name: 'eagle' })).toHaveAttribute('aria-checked', 'true');
  // A new character has no gold yet: founding (500 gold) is not possible.
  await expect(page.getByRole('button', { name: /Found · 500 gold/ })).toBeDisabled();
  await page.screenshot({ path: 'test-results/screens/14-guild.png' });
});

/** From a phone to a 4K monitor, including ultrawide and a short laptop screen. */
const ALL_VIEWPORTS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'laptop', width: 1366, height: 768 },
  { name: 'fullhd', width: 1920, height: 1080 },
  { name: 'ultrawide', width: 3440, height: 1440 },
  { name: '4k', width: 3840, height: 2160 },
];
/** SIZES=laptop,fullhd limits the screen-size test (quicker screenshots while designing). */
const VIEWPORTS = ALL_VIEWPORTS.filter(
  (v) => !process.env.SIZES || process.env.SIZES.split(',').includes(v.name),
);

/** The page itself must never scroll or overflow: screens fit the viewport. */
async function expectFitsViewport(page: Page, label = '') {
  const box = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    sh: document.documentElement.scrollHeight,
    w: window.innerWidth,
    h: window.innerHeight,
  }));
  expect(box.sw).toBeLessThanOrEqual(box.w);
  expect(box.sh).toBeLessThanOrEqual(box.h);
  // Request #59: the screen area never scrolls either — only boxes inside it.
  const bodies = await page.evaluate(() =>
    [...document.querySelectorAll('.screen-body')].map((el) => ({
      sh: el.scrollHeight,
      ch: el.clientHeight,
    })),
  );
  for (const b of bodies)
    expect
      .soft(b.sh, `${label} at ${box.w}×${box.h}: the screen area scrolls`)
      .toBeLessThanOrEqual(b.ch + 1);
}

test('screens fit every screen size', async ({ page }) => {
  // 42+ screenshots up to 4K, canvas rendered in software on CI (took ~5 min there
  // with the heavier gothic backdrops of request #69).
  test.setTimeout(600_000);
  await register(page, `e2e-sizes-${unique()}@example.com`);
  const name = randomName('Vista');
  await createCharacter(page, name);
  await expect(page.getByTestId('connection-status')).toContainText('Online');
  const characterUrl = await page
    .getByRole('link', { name: 'Character', exact: true })
    .getAttribute('href');

  const screens: Array<[string, () => Promise<unknown>]> = [
    ['home', () => expect(page.getByTestId('self-name')).toHaveText(name)],
    ['world', () => expect(page.getByTestId('self-name')).toHaveText(name)],
    ['select', () => expect(page.getByTestId('character-card')).toContainText(name)],
    ['create', () => expect(page.getByLabel('Name')).toBeVisible()],
    ['sheet', () => expect(page.getByTestId('sheet-name')).toHaveText(name)],
    ['rifts', () => expect(page.getByTestId('no-rift-here')).toBeVisible()],
    ['worldboss', () => expect(page.getByTestId('world-boss')).toBeVisible()],
    ['professions', () => expect(page.getByTestId('profession-detail')).toBeVisible()],
    ['storage', () => expect(page.getByTestId('storage')).toBeVisible()],
    ['shop', () => expect(page.getByTestId('shop')).toBeVisible()],
    ['market', () => expect(page.getByTestId('market')).toBeVisible()],
    ['guild', () => expect(page.getByTestId('guild-found')).toBeVisible()],
  ];
  const paths: Record<string, string> = {
    home: '/home',
    world: '/world',
    select: '/characters',
    create: '/characters/new',
    worldboss: '/world-boss',
    sheet: characterUrl!,
    rifts: '/rifts',
    professions: '/professions',
    storage: '/city/storage',
    shop: '/people',
    market: '/market',
    guild: '/guild',
  };

  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const [screen, ready] of screens) {
      await page.goto(paths[screen]!);
      await ready();
      await expectFitsViewport(page, screen);
      await page.screenshot({ path: `test-results/screens/sizes/${vp.name}-${screen}.png` });
    }
  }

  // Combat screen at every size (one run, re-rendered per viewport).
  await travel(page, name, 'rift');
  await page.goto('/rifts');
  await page.getByRole('button', { name: 'Enter solo' }).click();
  await expect(page.getByTestId('rift-map')).toBeVisible();
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await expect(page.getByTestId('rift-map')).toBeVisible();
    await expectFitsViewport(page);
    await page.screenshot({ path: `test-results/screens/sizes/${vp.name}-rift-map.png` });
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.getByTestId('map-room').first().click();
  await expect(page.getByText('Your turn')).toBeVisible();
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await expect(page.getByTestId('unit-enemies').first()).toBeVisible();
    await expectFitsViewport(page);
    // The canvas redraws after a resize; let it settle and the room banner fade.
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `test-results/screens/sizes/${vp.name}-combat.png` });
  }
});
