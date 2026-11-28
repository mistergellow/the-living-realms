import { describe, expect, it } from 'vitest';
import {
  ABILITIES,
  abilityElement,
  ARMOR_STATS,
  getAbility,
  ITEMS,
  SKILLS,
  WEAPON_TYPES,
  type AbilityDef,
} from '../src/index.js';

/*
 * Request #102: player items stay coherent when numbers change later — damage
 * types match the weapon, armor follows its class table, descriptions carry
 * no numbers or rules that the data already shows (they go stale).
 */

const PHYSICAL = ['slash', 'pierce', 'impact'];
const MAGIC = ['fire', 'ice', 'lightning', 'holy', 'shadow'];
type Item = {
  id: string;
  description: string;
  weaponType?: string;
  abilities?: string[];
  armorClass?: 'light' | 'medium' | 'heavy';
  slots: string[];
  armor?: number;
  magicResist?: number;
  resists?: string;
  named?: unknown;
};
const items = (Object.values(ITEMS) as Item[]).filter((i) => !i.named);

describe('item coherence (request #102)', () => {
  it("every weapon ability has its weapon's damage type, and physical/magic types match", () => {
    const wrong: string[] = [];
    for (const it of items) {
      const w = it.weaponType
        ? (
            WEAPON_TYPES as Record<
              string,
              { element?: string; basicAttack: string; attackType: string }
            >
          )[it.weaponType]
        : undefined;
      if (!w?.element) continue;
      for (const id of [w.basicAttack, ...(it.abilities ?? [])]) {
        const a = getAbility(id)!;
        const dmg = a.effects.find((e) => e.kind === 'damage');
        if (!dmg) continue;
        if (abilityElement(id) !== w.element)
          wrong.push(`${it.id}: ${id} is ${abilityElement(id)}`);
      }
      const family = MAGIC.includes(w.element) ? 'magic' : 'physical';
      if ((w.attackType === 'magic') !== (family === 'magic'))
        wrong.push(`${it.weaponType}: ${w.attackType} attack with ${w.element}`);
    }
    // Every damage ability: physical/ranged ↔ slash/pierce/impact; magic ↔ the rest.
    for (const a of [...Object.values(ABILITIES), ...Object.values(SKILLS)] as AbilityDef[]) {
      const d = a.effects.find((e) => e.kind === 'damage');
      const el = abilityElement(a.id);
      if (!d || d.kind !== 'damage' || !el) continue;
      const ok = d.damageType === 'magic' ? MAGIC.includes(el) : PHYSICAL.includes(el);
      if (!ok) wrong.push(`${a.id}: ${d.damageType} damage with ${el}`);
    }
    expect(wrong).toEqual([]);
  });

  it('armor follows its class table (resisting a type costs armor)', () => {
    const wrong: string[] = [];
    for (const it of items) {
      if (!it.armorClass) continue;
      const slot = it.slots[0] as 'body' | 'head' | 'feet';
      const row = ARMOR_STATS[it.armorClass][slot];
      if (!row) continue;
      const armor = row.armor - (it.resists ? ARMOR_STATS.resistTradeOff : 0);
      if ((it.armor ?? 0) !== armor || (it.magicResist ?? 0) !== row.magicResist) wrong.push(it.id);
    }
    expect(wrong).toEqual([]);
  });

  it('descriptions are flavour: no numbers, scaling or hands (the card shows those)', () => {
    const wrong = items
      .filter((i) => i.weaponType || i.armorClass)
      .filter((i) =>
        /\d|Scales with|One hand|Two hands|Needs both hands|resists /i.test(i.description),
      )
      .map((i) => `${i.id}: ${i.description}`);
    expect(wrong).toEqual([]);
  });
});
