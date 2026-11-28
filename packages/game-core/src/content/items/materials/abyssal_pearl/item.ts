import { defineItem } from '../../define.js';

/*
 * Abyssal Pearl — themed Rift material (request #97, D140). Drops from the monsters of
 * one Rift theme. Picture: drop `_item_icon_abyssal_pearl.png` (100×100) in this folder;
 * until then the game draws a placeholder glyph.
 */
export default defineItem({
  id: 'abyssal_pearl',
  name: 'Abyssal Pearl',
  description: 'A cold black pearl from the Drowned depths. Jewellery and rare fishing bait.',
  kind: 'material',
  slots: [],
});
