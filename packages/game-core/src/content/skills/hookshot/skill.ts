import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Hookshot — control, from the drowned realm (request #184).
 * Icon: drop `_skill_icon_hookshot.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'hookshot',
  name: 'Hookshot',
  description: 'Hook an enemy and pull it two places forward.',
  group: 'control',
  origin: 'drowned',
  focusCost: 2,
  manaCost: 0,
  cooldown: 2,
  targeting: ANY_ENEMY,
  effects: [
    { kind: 'damage', damageType: 'ranged', min: 15, max: 15 },
    { kind: 'move', who: 'target', by: -2 },
  ],
  shines: {
    when: { kind: 'targetIsCaster' },
    text: 'A caster → it also loses its next attack.',
    effects: [{ kind: 'status', status: 'staggered', turns: 2 }],
  },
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
