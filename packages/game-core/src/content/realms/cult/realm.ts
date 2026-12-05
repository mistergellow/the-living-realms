import type { RiftTheme } from '../../themes.js';
import { boss, room } from '../kit.js';

/*
 * Realm: The Crimson Cult (request #183). Cultists who bleed for their
 * saint; its rule is Sacrifice (the fallen make the others stronger — kill
 * in the right order) and its monsters drop blade shards and Blood Ink.
 */
export default {
  id: 'cult',
  name: 'The Crimson Cult',
  description: 'Cultists bleed for their saint. Assassins strike your back; priests heal theirs.',
  materials: { family: ['blade_shard'], special: 'blood_ink' },
  rule: {
    id: 'sacrifice',
    name: 'Sacrifice',
    escalation: 'strength',
    values: { strength: 1 },
    text: (_n, v) =>
      `When a cultist falls, the others gain +${v.strength} Strength (a Fanatic gives more). Kill in the right order.`,
  },
  scale: { hp: 0.75, power: 0.75 },
  combat: [
    room('Zealot Shrine', ['cult_fanatic', 0], ['rift_zealot', 1], ['void_shaman', 2]),
    room('Penitent Row', ['flagellant', 0], ['flagellant', 1], ['blood_priest', 2]),
    room('Knife in the Dark', ['cult_fanatic', 0], ['cult_assassin', 1], ['cult_assassin', 2]),
    room('Blood Choir', ['flagellant', 0], ['blood_priest', 2], ['rift_zealot', 3]),
    room('Vestry', ['cult_fanatic', 0], ['cult_fanatic', 1], ['blood_priest', 2]),
  ],
  elite: [
    room('The Inquisition', ['high_inquisitor', 0], ['blood_priest', 2]),
    room(
      'Night of Knives',
      ['cult_assassin', 0, 'elite'],
      ['cult_assassin', 1],
      ['void_shaman', 2],
    ),
    room('Martyrs', ['flagellant', 0, 'elite'], ['rift_zealot', 1, 'elite'], ['blood_priest', 2]),
  ],
  boss: boss('The Bleeding Altar', ['bleeding_saint', 0], ['blood_priest', 2]),
} satisfies RiftTheme;
