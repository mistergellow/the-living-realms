import { defineSkill, ANY_ENEMY } from '../define.js';

/*
 * Silence — control, from the cult realm (request #184).
 * Icon: drop `_skill_icon_silence.png` (100×100) in this folder.
 */
export default defineSkill({
  id: 'silence',
  name: 'Silence',
  description: "Seal an enemy's lips: it loses its next spell.",
  group: 'control',
  origin: 'cult',
  focusCost: 2,
  manaCost: 3,
  cooldown: 3,
  targeting: ANY_ENEMY,
  effects: [{ kind: 'status', status: 'silenced', turns: 2 }],
  shines: {
    when: { kind: 'targetIsCaster' },
    text: 'A caster → also Weakened.',
    effects: [{ kind: 'status', status: 'weaken', turns: 2, value: 25 }],
  },
  scaling: { intellect: 1 },
  requirements: { intellect: 7 },
});
