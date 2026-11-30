import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Glacial Spike (Intellect) — request #104: a unique power built on the C2/C4/C3
 * mechanics, with its own level bonuses at M1 and P (`perks`).
 * Icon: drop `_skill_icon_glacial_spike.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'glacial_spike',
  name: 'Glacial Spike',
  description: 'A spike of ice at any enemy: 2 Chill at once (3 Chill freeze it solid).',
  focusCost: 2,
  manaCost: 4,
  targeting: ANY_ENEMY,
  effects: [
    { kind: 'damage', damageType: 'magic', min: 12, max: 17 },
    { kind: 'status', status: 'chill', turns: 3, value: 2 },
  ],
  scaling: { intellect: 1 },
  requirements: { intellect: 7 },
  perks: [
    {
      at: 11,
      text: 'M1: one more Chill (it freezes at once).',
      effects: [{ kind: 'status', status: 'chill', turns: 3, value: 1 }],
    },
    {
      at: 21,
      text: 'P: the target is Shocked too.',
      effects: [{ kind: 'status', status: 'shock', turns: 2 }],
    },
  ],
});
