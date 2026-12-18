import { defineSkill, ALLY } from '../../define.js';

/*
 * Oathkeeper (Endurance) — request #104: a unique power built on the C2/C4/C3
 * mechanics, with its own level bonuses at M1 and P (`perks`).
 * Icon: drop `_skill_icon_oathkeeper.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'oathkeeper',
  name: 'Oathkeeper',
  description:
    'Swear to protect an ally: you take the hits meant for them for 2 rounds, and you both gain Dodge.',
  focusCost: 2,
  manaCost: 0,
  targeting: ALLY,
  effects: [
    { kind: 'block', min: 8, max: 13 },
    { kind: 'status', status: 'guard', turns: 2 },
  ],
  scaling: { endurance: 1 },
  requirements: { endurance: 8 },
  perks: [
    {
      at: 11,
      text: 'M1: the ally Regenerates 3 per round.',
      effects: [{ kind: 'status', status: 'regen', turns: 2, value: 3 }],
    },
    {
      at: 21,
      text: 'P: the ally cannot be stunned (Steadfast).',
      effects: [{ kind: 'status', status: 'stun_immune', turns: 2 }],
    },
  ],
});
