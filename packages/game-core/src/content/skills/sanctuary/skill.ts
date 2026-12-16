import { defineSkill, ALL_ALLIES } from '../define.js';

/*
 * Sanctuary — healing, from the cult realm (request #184).
 * Icon: drop `_skill_icon_sanctuary.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'sanctuary',
  name: 'Sanctuary',
  description: 'Every ally gains Dodge and heals a little for 2 rounds.',
  group: 'healing',
  origin: 'cult',
  focusCost: 3,
  manaCost: 6,
  cooldown: 4,
  targeting: ALL_ALLIES,
  effects: [
    { kind: 'block', min: 12, max: 13 },
    { kind: 'status', status: 'regen', turns: 2, value: 6 },
  ],
  shines: {
    when: { kind: 'heavyIntent', on: 'anyAlly' },
    text: 'A heavy hit is coming at the party → ×1.5.',
    multiplier: 1.5,
  },
  scaling: { will: 0.5, endurance: 0.5 },
  requirements: { will: 7, endurance: 6 },
});
