import { defineSkill, SELF } from '../define.js';

/*
 * Riposte Stance (Agility) — request #104: a unique power built on the C2/C4/C3
 * mechanics, with its own level bonuses at M1 and P (`perks`).
 * Icon: drop `_skill_icon_riposte_stance.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'riposte_stance',
  name: 'Riposte Stance',
  description:
    'A duelling stance until the fight ends: Riposte 3 (strike back at every melee attacker); Dodge now.',
  focusCost: 2,
  manaCost: 0,
  targeting: SELF,
  effects: [
    { kind: 'block', min: 4, max: 5 },
    { kind: 'status', status: 'counter', turns: 99, value: 3 },
  ],
  scaling: { agility: 1 },
  requirements: { agility: 8 },
  perks: [
    {
      at: 11,
      text: 'M1: you also Taunt (foes must attack you) for a round.',
      effects: [{ kind: 'status', status: 'taunt', turns: 1 }],
    },
    {
      at: 21,
      text: 'P: +3 Strength for 2 rounds.',
      effects: [{ kind: 'status', status: 'strength', turns: 2, value: 3 }],
    },
  ],
});
