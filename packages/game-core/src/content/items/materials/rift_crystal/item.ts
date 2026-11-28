import { defineItem } from '../../define.js';

/*
 * Rift Crystal — themed Rift material (request #97, D140). Drops from the monsters of
 * one Rift theme. Picture: drop `_item_icon_rift_crystal.png` (100×100) in this folder;
 * until then the game draws a placeholder glyph.
 */
export default defineItem({
  id: 'rift_crystal',
  name: 'Rift Crystal',
  description: 'A humming shard from a Crystal Rift. Set into gear and runes.',
  kind: 'material',
  slots: [],
});
