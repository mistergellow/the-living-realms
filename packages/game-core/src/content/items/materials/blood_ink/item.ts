import { defineItem } from '../../define.js';

/*
 * Blood Ink — themed Rift material (request #97, D140). Drops from the monsters of
 * one Rift theme. Picture: drop `_item_icon_blood_ink.png` (100×100) in this folder;
 * until then the game draws a placeholder glyph.
 */
export default defineItem({
  id: 'blood_ink',
  name: 'Blood Ink',
  description: 'Ink thickened with cultist blood. Scribes write skill scrolls with it.',
  kind: 'material',
  slots: [],
});
