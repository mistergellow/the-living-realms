import { defineSkill, ALL_ENEMIES } from '../define.js';

/*
 * Plague Cloud (Will) — request #104: a unique power built on the C2/C4/C3
 * mechanics, with its own level bonuses at M1 and P (`perks`).
 * Icon: drop `_skill_icon_plague_cloud.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'plague_cloud',
  name: 'Plague Cloud',
  description: 'A sickly cloud over every enemy: Poison 2 (stacks; halves their healing).',
  focusCost: 3,
  manaCost: 5,
  targeting: ALL_ENEMIES,
  effects: [{ kind: 'status', status: 'poison', turns: 3, value: 2 }],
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
