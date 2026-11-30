import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Hookshot (Agility) — request #104: a unique power built on the C2/C4/C3
 * mechanics, with its own level bonuses at M1 and P (`perks`).
 * Icon: drop `_skill_icon_hookshot.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'hookshot',
  name: 'Hookshot',
  description:
    'Throw a hooked chain at any enemy and drag it 2 positions forward. Moving makes Bleed double.',
  focusCost: 2,
  manaCost: 0,
  targeting: ANY_ENEMY,
  effects: [
    { kind: 'damage', damageType: 'ranged', min: 11, max: 12 },
    { kind: 'move', who: 'target', by: -2 },
  ],
  scaling: { agility: 1 },
  requirements: { agility: 7 },
  perks: [
    {
      at: 11,
      text: 'M1: the hook also makes it Bleed 2.',
      effects: [{ kind: 'status', status: 'bleed', turns: 3, value: 2 }],
    },
    {
      at: 21,
      text: 'P: the target is Marked (its next hit is a critical).',
      effects: [{ kind: 'status', status: 'mark', turns: 2 }],
    },
  ],
});
