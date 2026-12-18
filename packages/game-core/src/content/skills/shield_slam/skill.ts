import { defineSkill, NEAREST } from '../define.js';

/*
 * Shield Slam — defense, from the crystal realm (request #184).
 * Icon: drop `_skill_icon_shield_slam.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'shield_slam',
  name: 'Shield Slam',
  description: 'Turn your guard into a blow: deal damage equal to your Dodge, which is spent.',
  group: 'defense',
  origin: 'crystal',
  focusCost: 1,
  manaCost: 0,
  cooldown: 0,
  targeting: NEAREST,
  effects: [{ kind: 'damage', damageType: 'physical', min: 0, max: 0, fromBlock: true }],
  shines: {
    when: { kind: 'blockAtLeast', amount: 10 },
    text: 'Dodge 10 or more → also Stuns.',
    effects: [{ kind: 'status', status: 'stun', turns: 1 }],
  },
  scaling: { endurance: 1 },
  requirements: { endurance: 7 },
});
