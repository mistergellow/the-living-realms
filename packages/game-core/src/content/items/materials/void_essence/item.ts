import { defineItem } from '../../define.js';

/*
 * Void Essence — themed Rift material (request #97, D140). Drops from the monsters of
 * one Rift theme. Picture: drop `_item_icon_void_essence.png` (100×100) in this folder;
 * until then the game draws a placeholder glyph.
 */
export default defineItem({
  id: 'void_essence',
  name: 'Void Essence',
  description: 'Unstable essence of the Rift Heart. Needed for the highest weapon upgrades.',
  kind: 'material',
  slots: [],
});
