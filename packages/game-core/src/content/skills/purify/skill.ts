import { defineSkill, ALLY } from '../define.js';

/*
 * Purify — healing, from the cult realm (request #184).
 * Icon: drop `_skill_icon_purify.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'purify',
  name: 'Purify',
  description: 'Wash away every harmful status on an ally and heal them a little.',
  group: 'healing',
  origin: 'cult',
  focusCost: 1,
  manaCost: 2,
  cooldown: 2,
  targeting: ALLY,
  effects: [{ kind: 'cleanse' }, { kind: 'heal', min: 5, max: 6 }],
  shines: {
    when: { kind: 'harmfulAtLeast', count: 3 },
    text: '3 or more harmful statuses on the ally → also Steadfast (no Stun) for a round.',
    effects: [{ kind: 'status', status: 'stun_immune', turns: 2 }],
  },
  scaling: { will: 1 },
  requirements: { will: 6 },
});
