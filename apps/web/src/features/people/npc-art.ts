import placeholderPortrait from '../../../../../packages/game-core/src/content/npcs/placeholder.png';

/*
 * Requests #173–#175: one portrait per NPC, found by NAME. They live with the
 * game's other pictures (request #178), in packages/game-core/src/content/npcs/,
 * with a folder per person (or role):
 *
 *   npcs/brannoc_the_stout/portrait.png
 *   npcs/the_salt_road_caravan/portrait.png
 *   npcs/aldo_the_crafter/portrait.png
 *   npcs/woodcutter/portrait.png      (a role: everyone with it)
 *
 * The folder name is the NPC's name (or role) in lower case, with every
 * character other than a letter, a digit or "-" turned into "_" (`npcSlug`).
 * Lookup order: the person's name → their
 * role → npcs/placeholder.png. Dropping `portrait.png` into the folder is
 * enough for it to show. apps/web/test/npc-art.test.ts checks that every NPC
 * has its folder.
 */

const byFolder = (files: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(files).map(([path, url]) => {
      const dir = path.slice(0, path.lastIndexOf('/'));
      return [dir.slice(dir.lastIndexOf('/') + 1), url];
    }),
  ) as Record<string, string>;

export const NPC_PORTRAIT = byFolder(
  import.meta.glob<string>('../../../../../packages/game-core/src/content/npcs/**/portrait.png', {
    eager: true,
    query: '?url',
    import: 'default',
  }),
);

/** Folder name of an NPC name or role: "Brannoc the Stout" → "brannoc_the_stout". */
export const npcSlug = (id: string) =>
  id
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '_')
    .replace(/^_+|_+$/g, '');

/** The NPC's own portrait, else their role's, else null. */
export function npcPortraitOf(
  name: string | null,
  role: string | null,
  portraits: Record<string, string> = NPC_PORTRAIT,
): string | null {
  for (const key of [name, role])
    if (key) {
      const url = portraits[npcSlug(key)];
      if (url) return url;
    }
  return null;
}

export const NPC_PLACEHOLDER = placeholderPortrait;

/** Same, falling back to the placeholder portrait. */
export const npcPortrait = (name: string | null, role: string | null) =>
  npcPortraitOf(name, role) ?? placeholderPortrait;
