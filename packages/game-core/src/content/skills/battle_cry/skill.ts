import { defineSkill, ALL_ALLIES } from '../define.js';

/*
 * Battle Cry — support, from trainers (request #184).
 * Icon: drop `_skill_icon_battle_cry.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'battle_cry',
  name: 'Battle Cry',
  description: 'Once per fight: every ally gets +5 Strength until the fight ends.',
  group: 'support',
  origin: 'trainer',
  focusCost: 3,
  manaCost: 0,
  oncePerFight: true,
  targeting: ALL_ALLIES,
  effects: [{ kind: 'status', status: 'strength', turns: 99, value: 5 }],
  shines: {
    when: { kind: 'firstRound' },
    text: 'In the first round → +7 instead.',
    multiplier: 1.4,
  },
  scaling: {},
});
