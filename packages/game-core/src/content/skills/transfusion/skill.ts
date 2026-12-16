import { defineSkill, ALLY } from '../define.js';

/*
 * Transfusion — healing, from the hollow realm (request #184).
 * Icon: drop `_skill_icon_transfusion.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'transfusion',
  name: 'Transfusion',
  description: 'Give 5 of your own health: the ally heals 9. No Mana needed.',
  group: 'healing',
  origin: 'hollow',
  focusCost: 1,
  manaCost: 0,
  cooldown: 2,
  targeting: ALLY,
  effects: [
    { kind: 'selfDamage', amount: 5 },
    { kind: 'heal', min: 9, max: 9 },
  ],
  shines: {
    when: { kind: 'selfHas', status: 'regen' },
    text: 'You are Regenerating → the heal is ×1.5.',
    multiplier: 1.5,
  },
  scaling: { will: 1 },
  requirements: { will: 6 },
});
