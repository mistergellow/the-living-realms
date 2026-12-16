import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Radiant Strike — healing, from trainers (request #184).
 * Icon: drop `_skill_icon_radiant_strike.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'radiant_strike',
  name: 'Radiant Strike',
  description: 'Holy light strikes an enemy; the most hurt ally heals half the damage.',
  group: 'healing',
  origin: 'trainer',
  focusCost: 2,
  manaCost: 2,
  cooldown: 0,
  targeting: ANY_ENEMY,
  effects: [{ kind: 'damage', damageType: 'magic', min: 8, max: 10, healLowestAllyPct: 50 }],
  shines: {
    when: { kind: 'alliesBelow', count: 1, pct: 35 },
    text: 'An ally is below 35% health → ×1.5.',
    multiplier: 1.5,
  },
  scaling: { will: 1 },
});
