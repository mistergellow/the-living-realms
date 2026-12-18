/*
 * Every painted picture of the game is found by FILE NAME (requests #77, #78,
 * #79, #177): drop a PNG with the right name into the right folder of
 * packages/game-core/src/content/ and it shows; delete it and the drawn
 * placeholder comes back. docs/ICONS.md is the guide; `pnpm icons` lists what
 * has art and where the missing pictures go.
 *
 *   items/<group>/<item id>/_item_icon_<item id>.png      any item (wins)
 *   items/_variants/<helm|boots|belt|mask|book>_<n>.webp   shared looks
 *   weapons/<type>/_weapon_icon_<type>.png                 every item of a weapon type
 *   weapons/<type>/_weapon_hand_<type>.png                 the weapon in the hero's hand
 *   weapons/<type>/_ability_icon_<ability id>.png          weapon attacks and powers
 *   skills/<skill id>/_skill_icon_<skill id>.png           skills
 *   damage-types/<type>/_damage_icon_<type>.png            slash, fire… (request #177)
 *   rooms/<type>/_room_icon_<type>.png                      Rift map rooms (request #186)
 *   effects/<id>/_effect_icon_<id>.png                     statuses and intents (request #177)
 *   professions/<id>/_profession_icon_<id>.png             professions (request #192)
 *
 * `import.meta.glob` only takes literals (pattern AND options), hence one
 * call per kind.
 */

/** Maps each file to the id in its name: `…/_item_icon_iron_ore.png` → `iron_ore`. */
function byName(files: Record<string, string>, prefix: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [path, url] of Object.entries(files)) {
    const file = path.slice(path.lastIndexOf('/') + 1);
    out[file.slice(prefix.length, file.lastIndexOf('.'))] = url;
  }
  return out;
}

export const ITEM_ICON = byName(
  import.meta.glob<string>('../../../../packages/game-core/src/content/items/**/_item_icon_*.png', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
  '_item_icon_',
);

/** Shared looks for gear without its own icon, `<kind>_<n>` → url. */
export const ITEM_VARIANT = byName(
  import.meta.glob<string>('../../../../packages/game-core/src/content/items/_variants/*.webp', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
  '',
);

export const WEAPON_ICON = byName(
  import.meta.glob<string>(
    '../../../../packages/game-core/src/content/weapons/*/_weapon_icon_*.png',
    { eager: true, query: '?url', import: 'default' },
  ),
  '_weapon_icon_',
);

export const WEAPON_HAND = byName(
  import.meta.glob<string>(
    '../../../../packages/game-core/src/content/weapons/*/_weapon_hand_*.png',
    { eager: true, query: '?url', import: 'default' },
  ),
  '_weapon_hand_',
);

export const ABILITY_ICON: Record<string, string> = {
  ...byName(
    import.meta.glob<string>('../../../../packages/game-core/src/content/**/_ability_icon_*.png', {
      eager: true,
      query: '?url',
      import: 'default',
    }),
    '_ability_icon_',
  ),
  ...byName(
    import.meta.glob<string>(
      '../../../../packages/game-core/src/content/skills/*/_skill_icon_*.png',
      { eager: true, query: '?url', import: 'default' },
    ),
    '_skill_icon_',
  ),
};

export const DAMAGE_ICON = byName(
  import.meta.glob<string>(
    '../../../../packages/game-core/src/content/damage-types/*/_damage_icon_*.png',
    { eager: true, query: '?url', import: 'default' },
  ),
  '_damage_icon_',
);

export const EFFECT_ICON = byName(
  import.meta.glob<string>(
    '../../../../packages/game-core/src/content/effects/*/_effect_icon_*.png',
    { eager: true, query: '?url', import: 'default' },
  ),
  '_effect_icon_',
);

export const ROOM_ICON = byName(
  import.meta.glob<string>('../../../../packages/game-core/src/content/rooms/*/_room_icon_*.png', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
  '_room_icon_',
);

export const PROFESSION_ICON = byName(
  import.meta.glob<string>(
    '../../../../packages/game-core/src/content/professions/*/_profession_icon_*.png',
    { eager: true, query: '?url', import: 'default' },
  ),
  '_profession_icon_',
);
