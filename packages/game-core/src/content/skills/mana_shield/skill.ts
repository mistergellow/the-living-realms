import { defineSkill, SELF } from '../define.js';

/*
 * Mana Shield — support, from the heart realm (request #184).
 * Icon: drop `_skill_icon_mana_shield.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'mana_shield',
  name: 'Mana Shield',
  description: 'Turn Mana into a shield: Dodge.',
  group: 'support',
  origin: 'heart',
  focusCost: 1,
  manaCost: 3,
  cooldown: 2,
  targeting: SELF,
  effects: [{ kind: 'block', min: 12, max: 12 }],
  shines: {
    when: { kind: 'manaAbove', pct: 50 },
    text: 'Over half your Mana → Dodge ×1.5.',
    multiplier: 1.5,
  },
  scaling: {},
  requirements: { intellect: 7 },
});
