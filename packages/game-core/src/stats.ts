import { gearGradeMultiplier } from './quality-core.js';
import type { Attributes, DerivedStatsDto, GearCombatEffects } from '@realms/shared';
import { namedEffects } from './content/named.js';
import { addAttributes } from './attributes.js';
import { DUAL_WIELD_RULES, gearTotals } from './content/affixes.js';
import { ARMOR_RESIST_RULES } from './content/elements.js';
import { activeEquipment, type OwnedItem } from './equipment.js';

/*
 * Derived statistics (decision D33). All linear in attributes; FORMULAS ARE
 * PROVISIONAL and live only here.
 *
 * Mitigation (D34): reduction = rating / (rating + K). It never reaches 100%,
 * and each rating point adds the same amount of *effective* HP, which keeps
 * balance predictable. Players see the resulting percentage.
 */
export const STAT_RULES = {
  hpBase: 40,
  hpPerEndurance: 6,
  manaBase: 10,
  manaPerIntellect: 4,
  critBase: 5,
  critPerPrecision: 2,
  maxCrit: 60,
  critDamageBase: 150,
  critDamagePerPrecision: 4,
  healingPerWill: 3,
  healingReceivedPerEndurance: 2,
  resistPerWill: 2,
  manaRegenBase: 1,
  willPerManaRegen: 5,
  potencyPerWill: 5,
  /** Rating that gives 50% reduction. */
  mitigationK: 50,
  /** Ability damage/heal/block multiplier per scaled attribute point (+8%). */
  scalingPerPoint: 0.08,
} as const;

/**
 * Focus generated per round (combat spec, request #31): every character gets
 * at least `minimum`; Precision above `basePrecision` adds 1 per
 * `precisionPerFocus` points, up to `maxPerRound`. PROVISIONAL, configurable.
 * Example: Precision 5 → 3, 7 → 4, 9 → 5, 11+ → 6.
 */
export const FOCUS_RULES = {
  minimum: 3,
  basePrecision: 5,
  precisionPerFocus: 2,
  maxPerRound: 6,
} as const;

export function focusPerRound(precision: number): number {
  const extra = Math.floor(
    Math.max(0, precision - FOCUS_RULES.basePrecision) / FOCUS_RULES.precisionPerFocus,
  );
  return Math.min(FOCUS_RULES.maxPerRound, FOCUS_RULES.minimum + extra);
}

export const reductionFromRating = (rating: number) =>
  rating <= 0 ? 0 : rating / (rating + STAT_RULES.mitigationK);

const pct = (v: number) => Math.round(v * 100);

export function deriveStats(
  attributes: Attributes,
  armor: number,
  extraResist = 0,
): DerivedStatsDto {
  const a = attributes;
  const magicResist = STAT_RULES.resistPerWill * a.will + extraResist;
  return {
    maxHp: STAT_RULES.hpBase + STAT_RULES.hpPerEndurance * a.endurance,
    maxMana: STAT_RULES.manaBase + STAT_RULES.manaPerIntellect * a.intellect,
    armor,
    magicResist,
    physicalReduction: pct(reductionFromRating(armor)),
    magicReduction: pct(reductionFromRating(magicResist)),
    initiative: a.agility,
    critChance: Math.min(
      STAT_RULES.maxCrit,
      STAT_RULES.critBase + STAT_RULES.critPerPrecision * a.precision,
    ),
    critDamage: STAT_RULES.critDamageBase + STAT_RULES.critDamagePerPrecision * a.precision,
    healingPower: STAT_RULES.healingPerWill * a.will,
    healingReceived: STAT_RULES.healingReceivedPerEndurance * a.endurance,
    manaRegen: STAT_RULES.manaRegenBase + Math.floor(a.will / STAT_RULES.willPerManaRegen),
    effectPotency: STAT_RULES.potencyPerWill * a.will,
    focusPerRound: focusPerRound(a.precision),
  };
}

export interface CharacterStats {
  attributes: Attributes;
  stats: DerivedStatsDto;
  /** Combat bonuses from gear effects (request #37). */
  gear: GearCombatEffects;
}

export function computeStats(base: Attributes, items: OwnedItem[] = []): CharacterStats {
  const equipped = activeEquipment(items);
  // Bonus effects of every equipped item (request #37).
  // Request #62: named items add their fixed effects (grown by the upgrade level).
  const g = gearTotals(
    equipped.flatMap((i) => [...(i.affixes ?? []), ...namedEffects(i.def, i.upgradeLevel)]),
  );
  const attributes = addAttributes(base, ...equipped.map((i) => i.def.bonuses ?? {}), g.attributes);
  // Request #149: crafted quality scales armor and resistance; request #150:
  // armour upgrades (+1…+10) raise them like weapon levels do.
  const graded = (v: number | undefined, i: (typeof equipped)[number]) =>
    armorValue(v, i.upgradeLevel, i.grade);
  const armor = equipped.reduce((sum, i) => sum + graded(i.def.armor, i), 0) + g.stats.armor;
  const resist =
    equipped.reduce((sum, i) => sum + graded(i.def.magicResist, i), 0) + g.stats.magicResist;
  const d = deriveStats(attributes, armor, resist);
  const stats: DerivedStatsDto = {
    ...d,
    maxHp: d.maxHp + g.stats.maxHp,
    maxMana: d.maxMana + g.stats.maxMana,
    initiative: d.initiative + g.stats.initiative,
    critChance: Math.min(STAT_RULES.maxCrit, d.critChance + g.stats.critChance),
    critDamage: d.critDamage + g.stats.critDamage,
    focusPerRound: Math.min(FOCUS_RULES.maxPerRound, d.focusPerRound + g.stats.focusPerRound),
    manaRegen: d.manaRegen + g.stats.manaRegen,
  };
  // Request #100: armor that resists a damage type (slash / pierce / impact).
  for (const i of equipped)
    if (i.def.resists) {
      const r = (g.combat.elementResistPct ??= {});
      r[i.def.resists] = (r[i.def.resists] ?? 0) + ARMOR_RESIST_RULES.resistPct;
    }
  // Request #67 (D124): a one-handed weapon in each hand hits harder.
  const main = equipped.find((i) => i.equippedSlot === 'mainHand');
  const off = equipped.find((i) => i.equippedSlot === 'offHand');
  if (main?.def.kind === 'weapon' && !main.def.twoHanded && off?.def.kind === 'weapon')
    g.combat.basicDamagePct = (g.combat.basicDamagePct ?? 0) + DUAL_WIELD_RULES.basicDamagePct;
  return { attributes, stats, gear: g.combat };
}

/** Damage/heal/block multiplier for an ability's attribute scaling. */
export function scalingMultiplier(attributes: Attributes, scaling: Partial<Attributes>): number {
  let points = 0;
  for (const [k, w] of Object.entries(scaling))
    points += (attributes[k as keyof Attributes] ?? 0) * (w ?? 0);
  return 1 + STAT_RULES.scalingPerPoint * points;
}

/**
 * What each attribute does, for tooltips (request #50), built from the rules
 * above so it never goes out of date. "Base" values also decide requirements
 * and exploration tests (gear bonuses do not count there).
 */
export function attributeEffects(k: keyof Attributes): string[] {
  const scale = `Each point makes weapons and skills that scale with it ${Math.round(STAT_RULES.scalingPerPoint * 100)}% stronger.`;
  switch (k) {
    case 'might':
      return [scale, 'Used by heavy weapons and brute-force skills (Whirlwind, Rushing Charge…).'];
    case 'agility':
      return ['+1 Initiative per point.', 'The Dodge action gains +1 per 2 points.', scale];
    case 'precision':
      return [
        `+${STAT_RULES.critPerPrecision}% critical chance and +${STAT_RULES.critDamagePerPrecision}% critical damage per point.`,
        `More Focus per round: ${FOCUS_RULES.minimum} at ${FOCUS_RULES.basePrecision}, +1 every ${FOCUS_RULES.precisionPerFocus} points above.`,
        scale,
      ];
    case 'endurance':
      return [
        `+${STAT_RULES.hpPerEndurance} maximum HP per point.`,
        `+${STAT_RULES.healingReceivedPerEndurance}% healing received per point.`,
        scale,
      ];
    case 'intellect':
      return [`+${STAT_RULES.manaPerIntellect} maximum Mana per point.`, scale];
    case 'will':
      return [
        `+${STAT_RULES.resistPerWill} magic resist, +${STAT_RULES.healingPerWill}% healing done and +${STAT_RULES.potencyPerWill}% status potency per point.`,
        `+1 Mana per turn every ${STAT_RULES.willPerManaRegen} points.`,
        scale,
      ];
  }
}

/**
 * Request #169: what ONE point of an attribute gives, as short tags for the
 * point buy (built from the rules, so it never goes out of date).
 */
export function attributeGains(k: keyof Attributes): string[] {
  const scale = `+${Math.round(STAT_RULES.scalingPerPoint * 100)}% ${k === 'intellect' ? 'spell' : k === 'will' ? 'support' : 'skill'} power`;
  switch (k) {
    case 'might':
      return [scale];
    case 'agility':
      return ['+1 Initiative', '+0.5 Dodge', scale];
    case 'precision':
      return [
        `+${STAT_RULES.critPerPrecision}% crit chance`,
        `+${STAT_RULES.critDamagePerPrecision}% crit damage`,
        `+1 Focus / ${FOCUS_RULES.precisionPerFocus} pts`,
      ];
    case 'endurance':
      return [
        `+${STAT_RULES.hpPerEndurance} HP`,
        `+${STAT_RULES.healingReceivedPerEndurance}% healing taken`,
      ];
    case 'intellect':
      return [`+${STAT_RULES.manaPerIntellect} Mana`, scale];
    case 'will':
      return [
        `+${STAT_RULES.resistPerWill} magic resist`,
        `+${STAT_RULES.healingPerWill}% healing`,
        `+${STAT_RULES.potencyPerWill}% status potency`,
      ];
  }
}

/** Request #169: what each derived stat means and where it comes from (tooltips). */
export const STAT_HELP: Record<
  keyof DerivedStatsDto,
  { name: string; what: string; from: string }
> = {
  maxHp: {
    name: 'Health',
    what: 'How much damage you take before falling. Carried between Rifts; heals over time.',
    from: `${STAT_RULES.hpBase} + ${STAT_RULES.hpPerEndurance} per Endurance, plus gear.`,
  },
  maxMana: {
    name: 'Mana',
    what: 'Spent by spells.',
    from: `${STAT_RULES.manaBase} + ${STAT_RULES.manaPerIntellect} per Intellect, plus gear.`,
  },
  armor: {
    name: 'Armor',
    what: 'Cuts physical damage taken. Each point counts less the more you have.',
    from: `Armour pieces, their quality and upgrades. ${STAT_RULES.mitigationK} armor = −50%.`,
  },
  physicalReduction: {
    name: 'Physical reduction',
    what: 'Physical damage taken is lowered by this much.',
    from: 'Your Armor.',
  },
  magicResist: {
    name: 'Magic resist',
    what: 'Cuts magic damage taken. Each point counts less the more you have.',
    from: `${STAT_RULES.resistPerWill} per Will, plus gear.`,
  },
  magicReduction: {
    name: 'Magic reduction',
    what: 'Magic damage taken is lowered by this much.',
    from: 'Your Magic resist.',
  },
  initiative: {
    name: 'Initiative',
    what: 'Who acts first: higher goes earlier in the round.',
    from: '1 per Agility, plus gear.',
  },
  critChance: {
    name: 'Critical chance',
    what: 'Chance that a hit is critical.',
    from: `${STAT_RULES.critBase}% + ${STAT_RULES.critPerPrecision}% per Precision (max ${STAT_RULES.maxCrit}%), plus gear.`,
  },
  critDamage: {
    name: 'Critical damage',
    what: 'How hard a critical hit lands, as % of a normal hit.',
    from: `${STAT_RULES.critDamageBase}% + ${STAT_RULES.critDamagePerPrecision}% per Precision, plus gear.`,
  },
  healingPower: {
    name: 'Healing done',
    what: 'Extra healing from your heals.',
    from: `${STAT_RULES.healingPerWill}% per Will.`,
  },
  healingReceived: {
    name: 'Healing received',
    what: 'Extra healing you get from any source.',
    from: `${STAT_RULES.healingReceivedPerEndurance}% per Endurance.`,
  },
  manaRegen: {
    name: 'Mana per turn',
    what: 'Mana you recover each turn in combat.',
    from: `${STAT_RULES.manaRegenBase} + 1 per ${STAT_RULES.willPerManaRegen} Will, plus gear.`,
  },
  effectPotency: {
    name: 'Status potency',
    what: 'Your burns, bleeds, stuns and other statuses hit harder and last better.',
    from: `${STAT_RULES.potencyPerWill}% per Will.`,
  },
  focusPerRound: {
    name: 'Focus per round',
    what: 'Focus pays for your skills each round.',
    from: `${FOCUS_RULES.minimum} at Precision ${FOCUS_RULES.basePrecision}, +1 every ${FOCUS_RULES.precisionPerFocus} points above (max ${FOCUS_RULES.maxPerRound}), plus gear.`,
  },
};

/**
 * Request #154 (A189): every armour upgrade level must change something. Armour
 * numbers are small (2–11), so +10 % often rounded to nothing: each level now
 * adds 10 % of the piece's value, but never less than +1.
 */
export const ARMOR_UPGRADE_RULES = { pctPerLevel: 0.1, minPerLevel: 1 } as const;

/** Request #150/#154: a piece's armour (or magic resistance) at an upgrade level and quality. */
export function armorValue(
  base: number | undefined,
  level: number | undefined,
  grade: number | null | undefined,
): number {
  if (!base || base <= 0) return 0;
  const b = Math.round(base * gearGradeMultiplier(grade));
  const step = Math.max(
    ARMOR_UPGRADE_RULES.minPerLevel,
    Math.round(b * ARMOR_UPGRADE_RULES.pctPerLevel),
  );
  const l = Math.max(0, Math.min(10, Math.floor(level ?? 0)));
  return b + step * l;
}
