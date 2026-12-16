import { defineSkill, ALL_ALLIES } from '../define.js';

/*
 * Inspire — support, from the cult realm (request #184).
 * Icon: drop `_skill_icon_inspire.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'inspire',
  name: 'Inspire',
  description:
    'Inspire the party: removes Weaken, Chill and Blind from every ally; Steadfast (no Stun) for a round.',
  group: 'support',
  origin: 'cult',
  focusCost: 2,
  manaCost: 0,
  cooldown: 3,
  targeting: ALL_ALLIES,
  effects: [
    { kind: 'cleanse', statuses: ['weaken', 'chill', 'blind'] },
    { kind: 'status', status: 'stun_immune', turns: 2 },
  ],
  shines: {
    when: { kind: 'alliesHarmedAtLeast', count: 2 },
    text: '2 or more allies suffer harmful statuses → also 1 Focus each.',
    effects: [{ kind: 'focus', amount: 1 }],
  },
  scaling: {},
  requirements: { will: 6 },
});
