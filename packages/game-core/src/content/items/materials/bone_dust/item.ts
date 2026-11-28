import { defineItem } from '../../define.js';

/*
 * Bone Dust — themed Rift material (request #97, D140). Drops from the monsters of
 * one Rift theme. Picture: drop `_item_icon_bone_dust.png` (100×100) in this folder;
 * until then the game draws a placeholder glyph.
 */
export default defineItem({
  id: 'bone_dust',
  name: 'Bone Dust',
  description: 'Fine grey dust from Hollow husks. Used in alchemy and dark scroll ink.',
  kind: 'material',
  slots: [],
});
