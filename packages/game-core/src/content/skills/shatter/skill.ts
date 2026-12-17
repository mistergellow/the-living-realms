import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Shatter — damage, from the crystal realm (request #184).
 * Icon: drop `_skill_icon_shatter.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'shatter',
  name: 'Shatter',
  description: 'Strike any enemy; a Frozen one shatters for triple damage.',
  group: 'damage',
  origin: 'crystal',
  focusCost: 2,
  manaCost: 0,
  cooldown: 0,
  targeting: ANY_ENEMY,
  effects: [
    {
      kind: 'damage',
      damageType: 'physical',
      min: 7,
      max: 10,
      consume: { status: 'frozen', multiplier: 3 },
    },
  ],
  shines: {
    when: { kind: 'targetHas', status: 'frozen' },
    text: 'Breaks a Frozen target for ×3 (COMBO if another hero froze it).',
    multiplier: 1,
  },
  scaling: { might: 1 },
  requirements: { might: 8 },
});
