import { defineSkill, ALL_ALLIES } from '../define.js';

/*
 * Battle Cry (free) — everything about this skill in one place (request #79).
 * Icon: drop `_skill_icon_battle_cry.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'battle_cry',
  name: 'Battle Cry',
  description: 'A war cry that lasts the whole fight: every ally gets +3 Strength until it ends.',
  focusCost: 3,
  manaCost: 0,
  targeting: ALL_ALLIES,
  effects: [{ kind: 'status', status: 'strength', turns: 99, value: 3 }],
  scaling: {},
});
