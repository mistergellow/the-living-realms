import { getNpc } from '@realms/game-core';
import placeholderPortrait from '../../../../../packages/game-core/src/content/npcs/placeholder.png';

/*
 * NPC portraits. Request #180: the portrait uploaded in the admin page
 * (NPC registry, database) comes first. Then, from the repository (requests
 * #173–#175), a folder per name or role in packages/game-core/src/content/npcs/
 * (with the game's other pictures, request #179):
 *
 *   npcs/brannoc_the_stout/portrait.png
 *   npcs/woodcutter/portrait.png      (a role: everyone with it, e.g. the
 *                                      anonymous gatherers of the wilds)
 *
 * The folder name is the name or role in lower case, with every character
 * other than a letter, a digit or "-" turned into "_" (`npcSlug`). Last, the
 * placeholder. apps/web/test/npc-art.test.ts checks every role has a folder.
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

/** A portrait from the repository folders: the name's, else the role's, else null. */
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

/** An NPC's portrait: uploaded (admin) → name folder → role folder → placeholder. */
export function npcPortrait(id: string | null, name: string | null, role: string | null): string {
  const uploaded = id ? getNpc(id)?.portrait : null;
  return uploaded ?? npcPortraitOf(name, role) ?? placeholderPortrait;
}
