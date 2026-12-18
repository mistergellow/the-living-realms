/*
 * `pnpm icons` (request #177): every item, damage type and combat effect,
 * whether it already has a painted icon, and where to drop the PNG that
 * gives it one. `pnpm icons --missing` lists only those still drawn in code.
 * The rules are in docs/ICONS.md; the game itself reads the same file names
 * in apps/web/src/shared/art.ts.
 */
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ITEMS, PROFESSIONS, type ItemDef } from '../packages/game-core/src/index.js';
import { DAMAGE_ELEMENTS, ROOM_TYPES, STATUS_IDS } from '../packages/shared/src/index.js';

const content = fileURLToPath(new URL('../packages/game-core/src/content', import.meta.url));
const onlyMissing = process.argv.includes('--missing');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

/** File name → path inside content/, for every picture. */
const files = new Map(
  walk(content)
    .filter((f) => /\.(png|webp)$/.test(f))
    .map((f) => [f.slice(f.lastIndexOf('/') + 1), relative(content, f)]),
);

/** Where an item's own icon goes when it has no folder yet. */
function suggestedFolder(def: ItemDef): string {
  if (def.named) return 'named';
  if (def.teaches) return 'books';
  if (def.kind === 'material') return 'materials';
  if (def.kind === 'consumable') return 'consumables';
  if (def.kind === 'tool') return 'tools';
  if (def.kind === 'furniture') return 'furniture';
  return 'gear';
}

/** Gear slots that use a shared look (`items/_variants/`), as in ItemIcon.tsx. */
const SLOT_VARIANT: Record<string, string> = {
  head: 'helm',
  feet: 'boots',
  belt: 'belt',
  face: 'mask',
};

/** What the item shows today (same order as ItemIcon.tsx). */
function currentArt(def: ItemDef): string | null {
  const own = files.get(`_item_icon_${def.id}.png`);
  if (own) return own;
  if (def.weaponType) {
    const weapon = files.get(`_weapon_icon_${def.weaponType}.png`);
    if (weapon) return `${weapon} (its weapon type)`;
  }
  if (def.teaches) return 'items/_variants/book_<n>.webp (shared look)';
  const variant = def.slots[0] && SLOT_VARIANT[def.slots[0]];
  if (variant) return `items/_variants/${variant}_<n>.webp (shared look)`;
  return null;
}

interface Row {
  id: string;
  name: string;
  art: string | null;
  target: string;
}

function print(title: string, rows: Row[]) {
  const shown = onlyMissing ? rows.filter((r) => !r.art) : rows;
  const painted = rows.filter((r) => r.art).length;
  console.log(`\n## ${title} — ${painted}/${rows.length} painted\n`);
  for (const r of shown)
    console.log(
      r.art
        ? `  ✓ ${r.id.padEnd(28)} ${r.name.padEnd(30)} ${r.art}`
        : `  · ${r.id.padEnd(28)} ${r.name.padEnd(30)} → content/${r.target}`,
    );
}

const items = (Object.values(ITEMS) as ItemDef[]).sort(
  (a, b) => a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id),
);
print(
  'Items',
  items.map((d) => ({
    id: d.id,
    name: d.name,
    art: currentArt(d),
    target: `items/${suggestedFolder(d)}/${d.id}/_item_icon_${d.id}.png`,
  })),
);
print(
  'Damage types',
  DAMAGE_ELEMENTS.map((e) => ({
    id: e,
    name: e,
    art: files.get(`_damage_icon_${e}.png`) ?? null,
    target: `damage-types/${e}/_damage_icon_${e}.png`,
  })),
);
print(
  'Rift rooms',
  ROOM_TYPES.map((t) => ({
    id: t,
    name: t,
    art: files.get(`_room_icon_${t}.png`) ?? null,
    target: `rooms/${t}/_room_icon_${t}.png`,
  })),
);
print(
  'Professions',
  Object.values(PROFESSIONS).map((p) => ({
    id: p.id,
    name: p.name,
    art: files.get(`_profession_icon_${p.id}.png`) ?? null,
    target: `professions/${p.id}/_profession_icon_${p.id}.png`,
  })),
);
const intents = ['attack', 'ranged', 'magic', 'dodge', 'heal', 'summon', 'swap', 'buff', 'debuff'];
print(
  'Effects (statuses and intents)',
  [...STATUS_IDS, ...intents].map((e) => ({
    id: e,
    name: e,
    art: files.get(`_effect_icon_${e}.png`) ?? null,
    target: `effects/${e}/_effect_icon_${e}.png`,
  })),
);
