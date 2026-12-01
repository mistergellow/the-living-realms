import placeholderPortrait from './npc/placeholder.png';

/*
 * Request #173: one portrait per NPC, like the item icons (request #78) — one
 * folder per NPC with the picture inside, found by file name:
 *
 *   apps/web/src/features/city/npc/<slug>/_npc_portrait_<slug>.png
 *
 * `<slug>` is the NPC's id in lower case, with every character other than a
 * letter, a digit or "-" turned into "_" (see `npcSlug`). Lookup order:
 *   1. the person      e.g. shop_west_capital, caravan_west-east, west_blacksmith
 *   2. their role      e.g. shopkeeper, woodcutter, blacksmith
 *   3. the placeholder (npc/placeholder.png)
 * Dropping the file into its folder is enough for it to show.
 */

const byFolder = (files: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(files).map(([path, url]) => {
      const file = path.slice(path.lastIndexOf('/') + 1);
      return [file.slice('_npc_portrait_'.length, -'.png'.length), url];
    }),
  ) as Record<string, string>;

export const NPC_PORTRAIT = byFolder(
  import.meta.glob<string>('./npc/**/_npc_portrait_*.png', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
);

/** File-safe name of an NPC id or role: "shop:West Capital" → "shop_west_capital". */
export const npcSlug = (id: string) =>
  id
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '_')
    .replace(/^_+|_+$/g, '');

/** The NPC's own portrait, else their role's, else null. */
export function npcPortraitOf(
  id: string | null,
  role: string | null,
  portraits: Record<string, string> = NPC_PORTRAIT,
): string | null {
  for (const key of [id, role])
    if (key) {
      const url = portraits[npcSlug(key)];
      if (url) return url;
    }
  return null;
}

/** Same, falling back to the placeholder portrait. */
export const npcPortrait = (id: string | null, role: string | null) =>
  npcPortraitOf(id, role) ?? placeholderPortrait;
