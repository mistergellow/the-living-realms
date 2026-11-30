import type { ItemDef } from './items.js';

/*
 * Request #128 (D155): furniture to decorate houses, Habbo style. Basic
 * pieces are sold by the furniture seller in the capitals; better ones are
 * made by the crafting professions; trophies drop from Rift bosses.
 * Names, sizes and colours are PLACEHOLDERS (A177); the art is drawn by the
 * room renderer from `furniture.art` until real pictures exist.
 */
const f = (
  id: string,
  name: string,
  description: string,
  furniture: NonNullable<ItemDef['furniture']>,
): ItemDef => ({ id, name, description, kind: 'furniture', slots: [], furniture });

const WOOD = 0x8b5a2b;
const OAK = 0xa8743f;
const DARK = 0x5a3a22;
const IRON = 0x6f7378;

export const FURNITURE = {
  // ---- sold by the furniture seller (basic) ----
  stool: f('stool', 'Stool', 'Three legs and a seat. It wobbles.', {
    w: 1,
    d: 1,
    h: 0.5,
    art: 'chair',
    color: WOOD,
  }),
  plain_table: f('plain_table', 'Plain Table', 'Rough boards on four legs.', {
    w: 1,
    d: 1,
    h: 0.7,
    art: 'table',
    color: WOOD,
  }),
  straw_bed: f('straw_bed', 'Straw Bed', 'A sack of straw. Better than the floor.', {
    w: 1,
    d: 2,
    h: 0.35,
    art: 'bed',
    color: 0xc9a85c,
    accent: 0xd9cfb6,
  }),
  wooden_crate: f('wooden_crate', 'Wooden Crate', 'Holds nothing in particular.', {
    w: 1,
    d: 1,
    h: 0.7,
    art: 'box',
    color: WOOD,
  }),
  potted_plant: f('potted_plant', 'Potted Plant', 'A little green in a clay pot.', {
    w: 1,
    d: 1,
    h: 1,
    art: 'plant',
    color: 0xa0522d,
    accent: 0x4f8a3a,
  }),
  candle_stand: f('candle_stand', 'Candle Stand', 'A tall candle on an iron stand.', {
    w: 1,
    d: 1,
    h: 1.3,
    art: 'lamp',
    color: IRON,
    accent: 0xffc56b,
  }),
  rag_rug: f('rag_rug', 'Rag Rug', 'Woven from old clothes.', {
    w: 2,
    d: 2,
    h: 0.02,
    art: 'rug',
    color: 0x8a6d5a,
    accent: 0x6b4f3f,
    flat: true,
  }),
  // ---- carpentry ----
  oak_chair: f('oak_chair', 'Oak Chair', 'A sturdy chair with a carved back.', {
    w: 1,
    d: 1,
    h: 1,
    art: 'chair',
    color: OAK,
  }),
  oak_table: f('oak_table', 'Oak Table', 'A long table for feasts and maps.', {
    w: 2,
    d: 1,
    h: 0.75,
    art: 'table',
    color: OAK,
  }),
  oak_bed: f('oak_bed', 'Oak Bed', 'A real bed with a linen cover.', {
    w: 2,
    d: 2,
    h: 0.5,
    art: 'bed',
    color: OAK,
    accent: 0xe8dcc0,
  }),
  bookshelf: f('bookshelf', 'Bookshelf', 'Shelves for books you may even read.', {
    w: 2,
    d: 1,
    h: 2,
    art: 'shelf',
    color: DARK,
    accent: 0x8e3b3b,
  }),
  iron_bound_chest: f('iron_bound_chest', 'Iron-bound Chest', 'Locked tight. Probably empty.', {
    w: 1,
    d: 1,
    h: 0.7,
    art: 'box',
    color: DARK,
    accent: IRON,
  }),
  // ---- tailoring ----
  woven_rug: f('woven_rug', 'Woven Rug', 'A linen rug with a red border.', {
    w: 3,
    d: 2,
    h: 0.02,
    art: 'rug',
    color: 0xb03a2e,
    accent: 0xe8dcc0,
    flat: true,
  }),
  wall_banner: f('wall_banner', 'Banner', 'A cloth banner on a pole.', {
    w: 1,
    d: 1,
    h: 2,
    art: 'banner',
    color: 0x7a1f2b,
    accent: 0xd9a441,
  }),
  // ---- leatherworking ----
  leather_armchair: f('leather_armchair', 'Leather Armchair', 'Deep, soft and smells of saddle.', {
    w: 1,
    d: 1,
    h: 1.1,
    art: 'chair',
    color: 0x6b3f22,
    accent: 0x8b5a2b,
  }),
  // ---- blacksmithing ----
  iron_brazier: f('iron_brazier', 'Iron Brazier', 'Coals glow in an iron bowl.', {
    w: 1,
    d: 1,
    h: 0.9,
    art: 'fire',
    color: IRON,
    accent: 0xff7b2e,
  }),
  armor_stand: f('armor_stand', 'Armor Stand', 'Shows off a suit of armor.', {
    w: 1,
    d: 1,
    h: 1.9,
    art: 'trophy',
    color: IRON,
    accent: 0xb8bcc2,
  }),
  // ---- jewelcrafting ----
  crystal_lamp: f('crystal_lamp', 'Crystal Lamp', 'A cut gem that holds the light.', {
    w: 1,
    d: 1,
    h: 1.4,
    art: 'lamp',
    color: 0xd9a441,
    accent: 0x9fd6ff,
  }),
  // ---- Request #158: crafting stations (made by players or bought; A191) ----
  workbench: f('workbench', 'Workbench', 'Station: Crafting. A heavy bench with vices.', {
    w: 2,
    d: 1,
    h: 1,
    art: 'table',
    color: DARK,
    accent: IRON,
    station: 'crafter',
  }),
  forge: f('forge', 'Forge', 'Station: Blacksmithing. Bellows, coals and an anvil.', {
    w: 2,
    d: 1,
    h: 1.3,
    art: 'fire',
    color: 0x4a4a4f,
    accent: 0xff7b2e,
    station: 'blacksmith',
  }),
  rune_altar: f('rune_altar', 'Rune Altar', 'Station: Runecrafting. A carved stone slab.', {
    w: 1,
    d: 1,
    h: 1,
    art: 'lamp',
    color: 0x6c6a73,
    accent: 0x9b7bff,
    station: 'runecrafter',
  }),
  carpenters_bench: f(
    'carpenters_bench',
    "Carpenter's Bench",
    'Station: Carpentry. Saws and planes.',
    {
      w: 2,
      d: 1,
      h: 1,
      art: 'table',
      color: OAK,
      accent: WOOD,
      station: 'carpentry',
    },
  ),
  tanning_rack: f(
    'tanning_rack',
    'Tanning Rack',
    'Station: Leatherworking. Hides stretched to dry.',
    {
      w: 1,
      d: 1,
      h: 1.6,
      art: 'banner',
      color: WOOD,
      accent: 0xa0703a,
      station: 'leatherworking',
    },
  ),
  loom: f('loom', 'Loom', 'Station: Tailoring. Threads waiting for a pattern.', {
    w: 2,
    d: 1,
    h: 1.6,
    art: 'shelf',
    color: OAK,
    accent: 0xe8dcc0,
    station: 'tailoring',
  }),
  jewelers_bench: f(
    'jewelers_bench',
    "Jeweler's Bench",
    'Station: Jewelcrafting. Lenses and tiny files.',
    {
      w: 1,
      d: 1,
      h: 1,
      art: 'table',
      color: DARK,
      accent: 0x9fd6ff,
      station: 'jewelcrafting',
    },
  ),
  alchemy_table: f('alchemy_table', 'Alchemy Table', 'Station: Alchemy. Flasks bubble on it.', {
    w: 2,
    d: 1,
    h: 1.1,
    art: 'table',
    color: DARK,
    accent: 0x6fd17a,
    station: 'alchemy',
  }),
  cooking_hearth: f(
    'cooking_hearth',
    'Cooking Hearth',
    'Station: Cooking. A stone hearth with a pot.',
    {
      w: 1,
      d: 1,
      h: 1.2,
      art: 'fire',
      color: 0x8c8880,
      accent: 0xffa040,
      station: 'cooking',
    },
  ),
  writing_desk: f(
    'writing_desk',
    'Writing Desk',
    'Station: Scribing. Ink, quills and good light.',
    {
      w: 1,
      d: 1,
      h: 1.1,
      art: 'table',
      color: OAK,
      accent: 0x2f4a7a,
      station: 'scribing',
    },
  ),
  // ---- Rift boss trophies ----
  trophy_hollow: f('trophy_hollow', 'Hollow Trophy', 'The mask of a Hollow lord, mounted.', {
    w: 1,
    d: 1,
    h: 1.5,
    art: 'trophy',
    color: DARK,
    accent: 0xd9cfb6,
  }),
  trophy_crystal: f(
    'trophy_crystal',
    'Crystal Trophy',
    'A shard of the Matriarch, still humming.',
    {
      w: 1,
      d: 1,
      h: 1.5,
      art: 'trophy',
      color: DARK,
      accent: 0xb48cff,
    },
  ),
  trophy_cult: f('trophy_cult', 'Cult Trophy', 'A bloodstained cult idol.', {
    w: 1,
    d: 1,
    h: 1.5,
    art: 'trophy',
    color: DARK,
    accent: 0xb03a2e,
  }),
  trophy_drowned: f('trophy_drowned', 'Drowned Trophy', 'A pearl from the deep, in a shell.', {
    w: 1,
    d: 1,
    h: 1.5,
    art: 'trophy',
    color: DARK,
    accent: 0x5fb3c9,
  }),
  trophy_heart: f('trophy_heart', 'Heart Trophy', 'A sliver of the Rift Heart. Do not touch.', {
    w: 1,
    d: 1,
    h: 1.5,
    art: 'trophy',
    color: DARK,
    accent: 0xff5c8a,
  }),
} satisfies Record<string, ItemDef>;

export type FurnitureId = keyof typeof FURNITURE;
