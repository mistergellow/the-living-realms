import { defineWeapon } from '../define.js';

/*
 * scepter — everything about this weapon type in one place (request #77):
 * its numbers (identical for every scepter; upgrades only multiply them) and how
 * the hero holds it. The pictures sit next to this file:
 *   _weapon_icon_scepter.png  item icon, on the same canvas as the item frame
 *   _weapon_hand_scepter.png  the weapon in the hero's hand
 *   _ability_icon_smite.png  icon of its basic attack (smite, request #79)
 *   _ability_icon_radiance.png  icon of its power (radiance)
 * The basic attack's own numbers live with the abilities (`smite`).
 */
export default defineWeapon({
  type: 'scepter',
  name: 'Scepter',
  hands: 1,
  category: 'magic',
  primary: 'will',
  secondary: null,
  attackType: 'magic',
  // Request #102: the damage type of every ability of this weapon (one source).
  element: 'holy',
  attackStyle: 'Holy light',
  identity: 'Smites one enemy; its light heals the whole party',
  baseDamage: { min: 10, max: 13 },
  basicAttack: 'smite',
  basicAttackCost: 2,
  art: {
    pose: 'forward', // held forward and up
    grip: { x: 0.385, y: 0.612 },
    angle: -44.8,
    reach: 0.413,
    size: 101.2,
    scale: 1.25,
    hold: -60,
  },
});
