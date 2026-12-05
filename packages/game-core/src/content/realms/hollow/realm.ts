import type { RiftTheme } from '../../themes.js';
import { boss, room } from '../kit.js';

/*
 * Realm: The Hollow Breach (request #183). Undead husks and hounds; its rule
 * is Decay (end fights fast) and its monsters drop axe and bow materials and
 * Bone Dust. Rooms use only this realm's monsters (monsters.ts).
 */
export default {
  id: 'hollow',
  name: 'The Hollow Breach',
  description: 'Husks and hounds crawl out of a cracked seal. Crawlers go for your back line.',
  materials: { family: ['axe_iron', 'sinew_string'], special: 'bone_dust' },
  rule: {
    id: 'decay',
    name: 'Decay',
    escalation: 'damage',
    values: { perRound: 1, everyRounds: 2 },
    text: (n, v) =>
      `The Rift eats at you: every Dodge you raise is ${v.perRound} smaller every ${v.everyRounds} rounds (−${n} now). End it fast.`,
  },
  scale: { hp: 0.85, power: 0.85 },
  combat: [
    room('The Threshold', ['rift_bulwark', 0], ['rift_husk', 1], ['bone_archer', 2]),
    room('Howling Gallery', ['hollow_hound', 0], ['rift_husk', 1], ['bone_archer', 2]),
    room('Husk Warren', ['rift_husk', 0], ['rift_husk', 1], ['grave_crawler', 2]),
    room('Ossuary', ['rift_bulwark', 0], ['bone_archer', 2], ['bone_archer', 3]),
    room('Crawling Dark', ['hollow_hound', 0], ['grave_crawler', 1], ['grave_crawler', 2]),
    room('Bone Pit', ['rift_husk', 0], ['grave_crawler', 1], ['bone_archer', 2]),
  ],
  elite: [
    room('The Abomination', ['husk_abomination', 0], ['rift_husk', 1], ['bone_archer', 2]),
    room(
      'Alpha Den',
      ['hollow_hound', 0, 'elite'],
      ['hollow_hound', 1],
      ['grave_crawler', 2, 'elite'],
    ),
    room(
      'The Bulwark Line',
      ['rift_bulwark', 0, 'elite'],
      ['rift_husk', 1, 'elite'],
      ['bone_archer', 2],
    ),
  ],
  boss: boss("Warden's Seal", ['rift_warden', 0], ['bone_archer', 2]),
} satisfies RiftTheme;
