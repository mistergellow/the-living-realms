import { defineSkill, SELF } from '../define.js';

/*
 * Brace — defense, from trainers (request #184).
 * Icon: drop `_skill_icon_brace.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'brace',
  name: 'Brace',
  description:
    'Plant your feet: Dodge, and if nothing hurts you this round half of it stays for the next.',
  group: 'defense',
  origin: 'trainer',
  focusCost: 1,
  manaCost: 0,
  cooldown: 0,
  targeting: SELF,
  effects: [
    { kind: 'block', min: 3, max: 3 },
    { kind: 'status', status: 'braced', turns: 2 },
  ],
  shines: { when: { kind: 'inFront' }, text: 'In the front → Dodge ×1.5.', multiplier: 1.5 },
  scaling: {},
});
