import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  CARAVANS,
  NPC_ARTISANS,
  REGIONS,
  SHOPKEEPERS,
  suppliersAt,
  wanderingMerchant,
} from '@realms/game-core';
import { describe, expect, it } from 'vitest';
import { npcPortraitOf, npcSlug } from '../src/features/people/npc-art';

const NPC_DIR = join(__dirname, '../../../packages/game-core/src/content/npcs');
/** The folders inside content/npcs/ (one per person or role). */
const folders = readdirSync(NPC_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);
const has = (names: Iterable<string>) =>
  expect(folders).toEqual(expect.arrayContaining([...names].map(npcSlug)));

describe('NPC portraits (requests #173–#175)', () => {
  it('turns names and roles into folder names', () => {
    expect(npcSlug('Brannoc the Stout')).toBe('brannoc_the_stout');
    expect(npcSlug('The Salt Road Caravan')).toBe('the_salt_road_caravan');
    expect(npcSlug('Wandering merchant')).toBe('wandering_merchant');
  });

  it('prefers the person, then the role, then nothing', () => {
    const art = { brannoc_the_stout: 'brannoc.png', shopkeeper: 'any-shopkeeper.png' };
    expect(npcPortraitOf('Brannoc the Stout', 'shopkeeper', art)).toBe('brannoc.png');
    expect(npcPortraitOf('Hilde Varn', 'shopkeeper', art)).toBe('any-shopkeeper.png');
    expect(npcPortraitOf('Zarek the Wanderer', 'wandering merchant', art)).toBeNull();
  });

  it('has a folder for every NPC and role', () => {
    has(Object.values(SHOPKEEPERS));
    has(CARAVANS.map((c) => c.name));
    has([wanderingMerchant().name]);
    has(NPC_ARTISANS.map((a) => a.name));
    const capital = Object.values(REGIONS).find((r) => r.capital)!.capital!.hex;
    has([
      'shopkeeper',
      'caravan',
      'wandering merchant',
      ...suppliersAt(capital).map((s) => s.role),
      ...NPC_ARTISANS.map((a) => a.professionId),
    ]);
  });
});
