import { defineSkill, SELF } from '../define.js';

/*
 * Second Wind — defense, from trainers (request #184).
 * Icon: drop `_skill_icon_second_wind.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'second_wind',
  name: 'Second Wind',
  description: 'Catch your breath and heal yourself.',
  group: 'defense',
  origin: 'trainer',
  focusCost: 1,
  manaCost: 0,
  cooldown: 4,
  targeting: SELF,
  effects: [{ kind: 'heal', min: 8, max: 10 }],
  shines: { when: { kind: 'selfHpBelow', pct: 35 }, text: 'Below 35% health → ×2.', multiplier: 2 },
  scaling: { endurance: 1 },
});
