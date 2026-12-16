import { defineSkill, SELF } from '../define.js';

/*
 * Riposte Stance — defense, from the crystal realm (request #184).
 * Icon: drop `_skill_icon_riposte_stance.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'riposte_stance',
  name: 'Riposte Stance',
  description:
    'Wait for the blow: for 2 rounds every melee attacker takes damage back. A little Dodge.',
  group: 'defense',
  origin: 'crystal',
  focusCost: 2,
  manaCost: 0,
  cooldown: 2,
  targeting: SELF,
  effects: [
    { kind: 'block', min: 4, max: 5 },
    { kind: 'status', status: 'counter', turns: 2, value: 8 },
  ],
  shines: {
    when: { kind: 'heavyIntent', on: 'self' },
    text: 'A heavy hit is coming at you → the riposte is ×1.5.',
    multiplier: 1.5,
  },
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
