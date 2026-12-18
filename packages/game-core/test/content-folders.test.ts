import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DAMAGE_ELEMENTS, ROOM_TYPES, STATUS_IDS } from '@realms/shared';
import {
  getAbility,
  getItemDef,
  getSkill,
  getWeaponType,
  PROFESSIONS,
  RETIRED_SKILLS,
  SKILLS,
} from '../src/index.js';

/* Request #79: icons are found by file name, so the names must be real ids. */
const content = fileURLToPath(new URL('../src/content', import.meta.url));

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

describe('content folders (request #79)', () => {
  it('every skill has a folder named after it', () => {
    const folders = readdirSync(join(content, 'skills')).filter(
      (f) => !f.endsWith('.ts') && f !== 'retired',
    );
    expect(folders.sort()).toEqual(Object.keys(SKILLS).sort());
    for (const id of folders) expect(getSkill(id)?.id).toBe(id);
    // Request #184: retired skills keep their folders under skills/retired/.
    const retired = readdirSync(join(content, 'skills', 'retired')).filter(
      (f) => !f.endsWith('.ts'),
    );
    expect(retired.sort()).toEqual(Object.keys(RETIRED_SKILLS).sort());
  });

  it('every ability and skill icon is named after a real ability', () => {
    for (const file of walk(content)) {
      const name = file.slice(file.lastIndexOf('/') + 1);
      const ability = name.match(/^_ability_icon_(.+)\.png$/)?.[1];
      const skill = name.match(/^_skill_icon_(.+)\.png$/)?.[1];
      if (ability) expect(getAbility(ability), name).toBeDefined();
      if (skill) expect(getSkill(skill), name).toBeDefined();
    }
  });

  // Request #177: every picture is found by its file name (docs/ICONS.md).
  const folders = (dir: string) =>
    readdirSync(join(content, dir), { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name);
  const INTENTS = [
    'attack',
    'ranged',
    'magic',
    'dodge',
    'heal',
    'summon',
    'swap',
    'buff',
    'debuff',
  ];

  it('every item and weapon icon is named after a real item or weapon type', () => {
    for (const file of walk(content)) {
      const name = file.slice(file.lastIndexOf('/') + 1);
      const item = name.match(/^_item_icon_(.+)\.png$/)?.[1];
      const weapon = name.match(/^_weapon_(?:icon|hand)_(.+)\.png$/)?.[1];
      if (item) expect(getItemDef(item), name).toBeDefined();
      if (weapon && weapon !== 'shield') expect(getWeaponType(weapon), name).toBeDefined();
    }
  });

  it('every damage type and effect has its folder, and only those', () => {
    expect(folders('damage-types').sort()).toEqual([...DAMAGE_ELEMENTS].sort());
    expect(folders('effects').sort()).toEqual([...STATUS_IDS, ...INTENTS].sort());
    for (const file of walk(join(content, 'damage-types')).concat(walk(join(content, 'effects')))) {
      const [dir, name] = file.split('/').slice(-2);
      if (name!.endsWith('.png'))
        expect(name, file).toMatch(new RegExp(`^_(damage|effect)_icon_${dir}\\.png$`));
    }
  });

  it('every Rift room type has its folder, and only those (request #186)', () => {
    expect(folders('rooms').sort()).toEqual([...ROOM_TYPES].sort());
    for (const file of walk(join(content, 'rooms'))) {
      const [dir, name] = file.split('/').slice(-2);
      if (name!.endsWith('.png'))
        expect(name, file).toMatch(new RegExp(`^_room_icon_${dir}\\.png$`));
    }
  });

  it('every profession has its folder, and only those (request #192)', () => {
    expect(folders('professions').sort()).toEqual(Object.keys(PROFESSIONS).sort());
    for (const file of walk(join(content, 'professions'))) {
      const [dir, name] = file.split('/').slice(-2);
      if (name!.endsWith('.png'))
        expect(name, file).toMatch(new RegExp(`^_profession_icon_${dir}\\.png$`));
    }
  });
});
