import type { RiftTheme } from '../../themes.js';
import { boss, room } from '../kit.js';

/*
 * Realm: The Drowned Depths (request #183). Cold water and colder hands; its
 * rule is the Tide (a wave every few rounds) and its monsters drop polearm
 * hafts and Abyssal Pearls.
 */
export default {
  id: 'drowned',
  name: 'The Drowned Depths',
  description: 'Cold water and colder hands. Their Chill steals your Focus; sirens weaken you.',
  materials: { family: ['polearm_haft'], special: 'abyssal_pearl' },
  rule: {
    id: 'tide',
    name: 'Tide',
    escalation: 'chill',
    max: 5,
    values: { damage: 5, chill: 1 },
    text: (n, _v, max) =>
      n >= max! - 1
        ? 'The tide is about to break: next round a wave hits every hero and Chills them.'
        : `The tide rises every round (${n}/${max}); at ${max} a wave hits every hero and Chills them.`,
  },
  scale: { hp: 0.45, power: 0.5 },
  combat: [
    room('Flooded Hall', ['drowned_thrall', 0], ['rift_leech', 1], ['drowned_siren', 2]),
    room('Undertow', ['drowned_thrall', 0], ['tide_lurker', 1], ['tide_lurker', 2]),
    room('Siren Rocks', ['rift_leech', 0], ['drowned_siren', 1], ['drowned_siren', 2]),
    room('Sunken Gate', ['drowned_thrall', 0], ['drowned_thrall', 1], ['tide_lurker', 2]),
  ],
  elite: [
    room('The Drowned Knight', ['drowned_knight', 0], ['drowned_siren', 2]),
    room(
      'Lurker Pit',
      ['tide_lurker', 0, 'elite'],
      ['tide_lurker', 1, 'elite'],
      ['drowned_siren', 2],
    ),
  ],
  boss: boss('The Maw', ['leviathan_maw', 0], ['drowned_siren', 2]),
} satisfies RiftTheme;
