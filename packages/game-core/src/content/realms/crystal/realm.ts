import type { RiftTheme } from '../../themes.js';
import { boss, room } from '../kit.js';

/*
 * Realm: The Crystal Nest (request #183). Living crystal; its rule is
 * Refraction (crystals harden as you hit them; impact breaks them) and its
 * monsters drop blunt-weapon cores and Rift Crystal.
 */
export default {
  id: 'crystal',
  name: 'The Crystal Nest',
  description: 'A hive of living crystal. Sentinels reflect blades; crushers break guards.',
  materials: { family: ['heavy_core'], special: 'rift_crystal' },
  rule: {
    id: 'refraction',
    name: 'Refraction',
    escalation: 'block',
    values: { armor: 1, max: 6 },
    text: (_n, v) =>
      `Every hit a crystal takes hardens it (+${v.armor} Armor, up to +${v.max}). An impact hit shatters what it gained.`,
  },
  scale: { hp: 1.1, power: 1.1 },
  combat: [
    room('Shard Nest', ['geode_crusher', 0], ['shard_spitter', 1], ['shard_spitter', 2]),
    room('Mirror Hall', ['prism_sentinel', 0], ['prism_sentinel', 1], ['shard_spitter', 2]),
    room('Thorn Thicket', ['thornback', 0], ['geode_crusher', 1], ['shard_spitter', 2]),
    room('Brood Chamber', ['brood_mother', 0], ['prism_sentinel', 2]),
    room('Geode Field', ['geode_crusher', 0], ['thornback', 1], ['prism_sentinel', 2]),
  ],
  elite: [
    room('The Titan', ['geode_titan', 0], ['shard_spitter', 2]),
    room('The Mite Hive', ['brood_mother', 0, 'elite'], ['volatile_mite', 1], ['volatile_mite', 2]),
    room(
      'Prism Court',
      ['prism_sentinel', 0, 'elite'],
      ['geode_crusher', 1, 'elite'],
      ['shard_spitter', 2],
    ),
  ],
  boss: boss('The Heart of the Nest', ['crystal_matriarch', 0], ['prism_sentinel', 2]),
} satisfies RiftTheme;
