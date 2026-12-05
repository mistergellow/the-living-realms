import type { RiftTheme } from '../../themes.js';
import { boss, room } from '../kit.js';

/*
 * Realm: The Rift Heart (request #183). The core of the Rift, where reality
 * comes apart; its rule is Instability (the heroes swap places) and its
 * monsters drop arcane foci and Void Essence.
 */
export default {
  id: 'heart',
  name: 'The Rift Heart',
  description:
    'The core of the Rift. Knights punish Dodge, unmakers steal Focus, horrors mark you.',
  materials: { family: ['arcane_focus'], special: 'void_essence' },
  rule: {
    id: 'instability',
    name: 'Instability',
    escalation: 'targets',
    max: 3,
    values: {},
    text: (n, _v, max) =>
      n <= 1
        ? 'Reality is about to shift: next round the heroes swap places at random.'
        : `Reality shifts every ${max} rounds: the heroes swap places at random (in ${n}).`,
  },
  scale: { hp: 0.6, power: 0.65 },
  combat: [
    room('Event Horizon', ['rift_knight', 0], ['void_horror', 1], ['unmaker', 2]),
    room('Phase Hall', ['phase_stalker', 0], ['phase_stalker', 1], ['unmaker', 2]),
    room('Broken Order', ['rift_knight', 0], ['rift_knight', 1], ['void_horror', 2]),
    room('Null Garden', ['void_horror', 0], ['unmaker', 1], ['unmaker', 2]),
  ],
  elite: [
    room('The Herald', ['void_herald', 0], ['unmaker', 2]),
    room('Stalker Pack', ['phase_stalker', 0, 'elite'], ['phase_stalker', 1], ['void_horror', 2]),
  ],
  boss: boss('The Beating Heart', ['rift_heart', 0], ['unmaker', 2]),
} satisfies RiftTheme;
