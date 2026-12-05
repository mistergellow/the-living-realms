import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_NPCS, setNpcs } from '@realms/game-core';
import { GATHERER_ROLES } from '@realms/shared';
import { afterEach, describe, expect, it } from 'vitest';
import {
  NPC_PLACEHOLDER,
  npcPortrait,
  npcPortraitOf,
  npcSlug,
} from '../src/features/people/npc-art';

const NPC_DIR = join(__dirname, '../../../packages/game-core/src/content/npcs');
/** The folders inside content/npcs/ (one per person or role). */
const folders = readdirSync(NPC_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

afterEach(() => setNpcs(DEFAULT_NPCS));

describe('NPC portraits (requests #173–#180)', () => {
  it('turns names and roles into folder names', () => {
    expect(npcSlug('Brannoc the Stout')).toBe('brannoc_the_stout');
    expect(npcSlug('The Salt Road Caravan')).toBe('the_salt_road_caravan');
    expect(npcSlug('Wandering merchant')).toBe('wandering_merchant');
  });

  it('repository folders: the name, then the role, then nothing', () => {
    const art = { brannoc_the_stout: 'brannoc.png', shopkeeper: 'any-shopkeeper.png' };
    expect(npcPortraitOf('Brannoc the Stout', 'shopkeeper', art)).toBe('brannoc.png');
    expect(npcPortraitOf('Hilde Varn', 'shopkeeper', art)).toBe('any-shopkeeper.png');
    expect(npcPortraitOf('Zarek the Wanderer', 'wandering merchant', art)).toBeNull();
  });

  it('the portrait uploaded in the admin page wins', () => {
    setNpcs(DEFAULT_NPCS.map((n) => (n.id === 'zarek' ? { ...n, portrait: '/api/x.png' } : n)));
    expect(npcPortrait('zarek', 'Zarek the Wanderer', 'wandering merchant')).toBe('/api/x.png');
    expect(npcPortrait('nobody', 'Nobody', 'nothing')).toBe(NPC_PLACEHOLDER);
  });

  it('has a folder for every role (portrait shared by everyone with it)', () => {
    const roles = [
      'shopkeeper',
      'caravan',
      'wandering merchant',
      ...GATHERER_ROLES,
      ...DEFAULT_NPCS.flatMap((n) => (n.professionId ? [n.professionId] : [])),
    ];
    expect(folders).toEqual(expect.arrayContaining(roles.map(npcSlug)));
  });
});
