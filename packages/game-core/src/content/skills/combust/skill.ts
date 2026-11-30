import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Combust (Intellect) — request #139, a payoff: it uses up the Burn that
 * Ignite and Wildfire leave on the target.
 * Icon: drop `_skill_icon_combust.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'combust',
  name: 'Combust',
  description:
    'Make the flames explode: magic damage, and the target’s Burn goes off at once — +2 damage per point of Burn, per round it had left. Gives back 1 Focus if it burned.',
  focusCost: 2,
  manaCost: 3,
  targeting: ANY_ENEMY,
  effects: [
    {
      kind: 'damage',
      damageType: 'magic',
      min: 8,
      max: 10,
      consume: { status: 'burn', perPoint: 2, refundFocus: 1 },
    },
  ],
  scaling: { intellect: 1 },
  requirements: { intellect: 8 },
});
