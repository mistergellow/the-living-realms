import { defineSkill, SELF } from '../define.js';

/*
 * War Banner — support, from the hollow realm (request #184).
 * Icon: drop `_skill_icon_war_banner.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'war_banner',
  name: 'War Banner',
  description: 'Plant a banner: you and the ally beside you deal 20% more damage for 2 rounds.',
  group: 'support',
  origin: 'hollow',
  focusCost: 2,
  manaCost: 0,
  cooldown: 4,
  targeting: SELF,
  effects: [{ kind: 'status', status: 'empowered', turns: 2, value: 20, neighbour: true }],
  shines: {
    when: { kind: 'firstAction' },
    text: 'Raised as your first action → +30% instead.',
    multiplier: 1.5,
  },
  scaling: { might: 1 },
  requirements: { might: 6 },
});
