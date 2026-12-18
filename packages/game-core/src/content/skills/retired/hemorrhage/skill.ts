import { defineSkill, NEAREST } from '../../define.js';

/*
 * Hemorrhage (Agility) — request #139, a payoff: it uses up the Bleed that
 * Quick Jab, Flurry and bleeding weapons stack on the target.
 * Icon: drop `_skill_icon_hemorrhage.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'hemorrhage',
  name: 'Hemorrhage',
  description:
    "Tear the wounds open: 60% of your weapon's damage, and the target's Bleed bursts at once — +3 damage per point of Bleed, per round it had left. Gives back 1 Focus if it bled.",
  focusCost: 2,
  manaCost: 0,
  targeting: NEAREST,
  effects: [
    {
      kind: 'damage',
      damageType: 'physical',
      min: 1,
      max: 1,
      weaponPct: 60,
      consume: { status: 'bleed', perPoint: 3, refundFocus: 1 },
    },
  ],
  scaling: { agility: 1 },
  requirements: { agility: 8 },
});
