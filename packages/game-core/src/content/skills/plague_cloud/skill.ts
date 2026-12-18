import { defineSkill, ALL_ENEMIES } from '../define.js';

/*
 * Plague Cloud — control, from the hollow realm (request #184).
 * Icon: drop `_skill_icon_plague_cloud.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'plague_cloud',
  name: 'Plague Cloud',
  description: 'A sickly cloud: every enemy is Poisoned (heals on it work half as well).',
  group: 'control',
  origin: 'hollow',
  focusCost: 3,
  manaCost: 5,
  cooldown: 4,
  targeting: ALL_ENEMIES,
  effects: [{ kind: 'status', status: 'poison', turns: 3, value: 2 }],
  shines: {
    when: { kind: 'targetCanHeal' },
    text: 'An enemy that heals → Poison ×2 on it.',
    multiplier: 2,
  },
  scaling: { will: 1 },
  requirements: { will: 8 },
  perks: [
    {
      at: 11,
      text: 'M1: every enemy is Weakened.',
      effects: [{ kind: 'status', status: 'weaken', turns: 2 }],
    },
    {
      at: 21,
      text: 'P: every enemy is Blinded (25% to miss).',
      effects: [{ kind: 'status', status: 'blind', turns: 2, value: 25 }],
    },
  ],
});
