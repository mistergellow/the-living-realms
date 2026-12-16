import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Blinding Dust — control, from the hollow realm (request #184).
 * Icon: drop `_skill_icon_blinding_dust.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'blinding_dust',
  name: 'Blinding Dust',
  description: "Throw dust in an enemy's eyes: its attacks have a 50% chance to miss.",
  group: 'control',
  origin: 'hollow',
  focusCost: 1,
  manaCost: 0,
  cooldown: 3,
  targeting: ANY_ENEMY,
  effects: [{ kind: 'status', status: 'blind', turns: 2, value: 50 }],
  shines: {
    when: { kind: 'heavyIntent', on: 'target' },
    text: 'It was about to hit hard → it misses for sure.',
    multiplier: 2,
  },
  scaling: { agility: 1 },
  requirements: { agility: 6 },
});
