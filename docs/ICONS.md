# Icons and pictures — how to change and add them

Every painted picture is found by **file name** (requests #77–#79, #173–#177).
Drop a PNG with the right name into the right folder and it shows the next
time the web app builds; delete it and the drawn placeholder comes back. No
code to touch.

Run `pnpm icons` to see every item, damage type and effect, whether it has a
painted icon, and the exact path where its PNG goes (`pnpm icons --missing`
lists only the ones still drawn in code). `pnpm test` fails if a file name
does not match a real id (a typo would otherwise never show).

All paths below are inside `packages/game-core/src/content/`.

## Items

The icon of an item is the first of these that exists:

| #   | File                                                       | Used for                                                                                                                                                                  |
| --- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `items/<group>/<item id>/_item_icon_<item id>.png`         | that one item — **any** item: material, tool, weapon, armour, ring, named item, book, furniture                                                                           |
| 2   | `weapons/<type>/_weapon_icon_<type>.png`                   | every weapon (and off-hand) of that type without an icon of its own                                                                                                       |
| 3   | `items/_variants/<helm\|boots\|belt\|mask\|book>_<n>.webp` | helmets, boots, belts, masks and skill books without an icon of their own (one of 7 looks, always the same for the same item; helmets and boots follow the armour weight) |
| 4   | —                                                          | furniture: a small drawing of the piece                                                                                                                                   |
| 5   | —                                                          | everything else: a simple line drawing by kind                                                                                                                            |

`<group>` is only for order — any folder under `items/` works. Use
`materials`, `consumables`, `tools` (they already have one folder per item,
with its `item.ts`), and `gear`, `named`, `books`, `furniture` for the rest.
`pnpm icons` prints the suggested folder for each item.

- **Size:** 100×100 PNG, transparent background, drawn to sit inside the
  shared frame (`items/_item_frame.png`) over the tile (`items/_item_tile.png`),
  which is tinted by the item's rarity (for materials, by their quality).
- **Change an icon:** replace the PNG, same name.
- **New item:** its icon follows from its kind (rows 2–5) until you add row 1.

## Weapons

`weapons/<type>/` (request #77):

- `_weapon_icon_<type>.png` — the item icon (row 2 above)
- `_weapon_hand_<type>.png` — the weapon in the hero's hand
- `_ability_icon_<ability id>.png` — its basic attack and power (the two ids
  are in `weapon.ts`)

## Skills

`skills/<skill id>/_skill_icon_<skill id>.png` (request #79). Its background
takes the colour of the skill's level.

## Damage types

`damage-types/<type>/_damage_icon_<type>.png` for `slash`, `pierce`, `impact`,
`fire`, `ice`, `lightning`, `holy`, `shadow` (request #177). Square PNG,
transparent background, 64×64 or larger. Shown next to the type's name on
weapon and ability tooltips, ability cards, the combat readout, enemy
weaknesses/resistances and armour that resists a type.

## Rift rooms

`rooms/<type>/_room_icon_<type>.png` for `combat`, `elite`, `campsite`,
`event`, `loot`, `secret`, `boss` (request #186). Square PNG, transparent
background, 128×128 or larger. Shown in the round room markers of the Rift
map; until it exists, a drawn glyph in the room's colour.

## Professions

`professions/<id>/_profession_icon_<id>.png` for the 15 professions (`hunting`,
`fishing`, `herbalism`, `woodcutting`, `mining`, `crafter`, `blacksmith`,
`runecrafter`, `carpentry`, `leatherworking`, `tailoring`, `jewelcrafting`,
`alchemy`, `cooking`, `scribing`; request #192). Square PNG, transparent
background, 128×128 or larger. Shown in the round badge of the professions list,
the profession's page and other players' profiles; until it exists, a drawn
glyph (green for gathering, gold for crafting).

## Combat effects

`effects/<id>/_effect_icon_<id>.png` (request #177) for every status (`bleed`,
`burn`, `stun`, `poison`…) and intent (`attack`, `ranged`, `magic`, `dodge`,
`heal`, `summon`, `swap`, `buff`, `debuff`). Square PNG, transparent
background, 64×64 or larger; it fills the round effect frame (the frame keeps
its buff/debuff colour and shape).

## NPC portraits

`npcs/<name>/portrait.png` (requests #173–#176, #178). `<name>` is the NPC's name in lower case with `_`
(`brannoc_the_stout`), or a role for everyone with it (`woodcutter`,
`shopkeeper`, `blacksmith`…). 512×512 PNG, transparent background, a bust
with the face in the upper middle.

## Where the code reads them

`apps/web/src/shared/art.ts` (all the file-name patterns) →
`features/items/ItemIcon.tsx` (items), `shared/ui/DamageType.tsx` (damage
types), `shared/ui/EffectIcon.tsx` (effects), `shared/ui/AbilityIcon.tsx`
(abilities), `features/avatar/CharacterAvatar.tsx` (weapon in hand),
`features/people/npc-art.ts` (portraits),
`features/professions/ProfessionIcon.tsx` (professions).
