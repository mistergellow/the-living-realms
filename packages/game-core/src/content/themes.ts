import type { EscalationFlavour, ThemeRuleView } from '@realms/shared';
import type { RiftRoomDef } from './rifts.js';
import crystal from './realms/crystal/realm.js';
import cult from './realms/cult/realm.js';
import drowned from './realms/drowned/realm.js';
import heart from './realms/heart/realm.js';
import hollow from './realms/hollow/realm.js';

/*
 * Rift realms (request #71 as "themes"; request #183: every Rift opens one
 * realm). A realm has an obvious identity — its monsters (only its own), its
 * rule over every fight, how its monsters escalate and what they drop — so
 * players go to the realm that drops what they need. Any realm can open at
 * any tier; the tier sets the difficulty. The map, events and loot rooms
 * come from the Rift template.
 *
 * To add a realm: a folder content/realms/<id>/ with realm.ts (this shape)
 * and monsters.ts (its monsters and their abilities), then add it below and
 * to ENEMIES / ABILITIES (enemies.ts, abilities.ts). A new rule id also needs
 * its code in the combat engine (`themeRuleTick`, combat/engine.ts).
 */

/** Request #183: the rule a realm puts over every fight (PROVISIONAL numbers, A196). */
export interface RealmRule {
  id: ThemeRuleView['id'];
  name: string;
  /** How the realm's monsters escalate when they repeat an attack. */
  escalation: EscalationFlavour;
  /** The counter's level at which something happens (Tide, Instability). */
  max?: number;
  /** The rule's numbers. */
  values: Record<string, number>;
  /** What it says over the fight, for the current counter. */
  text: (counter: number, values: Record<string, number>, max: number | undefined) => string;
}

export interface RiftTheme {
  id: string;
  name: string;
  /** One line for the Rift card. */
  description: string;
  /**
   * Request #97 (D140): what its monsters drop — blacksmith materials of the
   * weapon families it favours and one material of its own (professions).
   */
  materials: { family: string[]; special: string };
  rule: RealmRule;
  /**
   * Request #183: how strong its monsters are against the others' (health and
   * power multipliers), so every realm is fair at every tier — the tier sets
   * the difficulty. Tuned by simulation (`SIM=themes pnpm sim`).
   */
  scale: { hp: number; power: number };
  combat: RiftRoomDef[];
  elite: RiftRoomDef[];
  boss: RiftRoomDef;
}

export const RIFT_THEMES = { hollow, crystal, cult, drowned, heart } satisfies Record<
  string,
  RiftTheme
>;

export type RiftThemeId = keyof typeof RIFT_THEMES;
export const RIFT_THEME_IDS = Object.keys(RIFT_THEMES) as RiftThemeId[];

export function getRiftTheme(id: string | undefined): RiftTheme | undefined {
  return id ? (RIFT_THEMES as Record<string, RiftTheme>)[id] : undefined;
}

/** Request #183: every realm may open at any tier (the tier sets the difficulty). */
export const themesForTier = (_tier: number): RiftTheme[] =>
  RIFT_THEME_IDS.map((id) => RIFT_THEMES[id] as RiftTheme);

/**
 * The realm of the Rift at (q, r) on a day: stable for that Rift, varied
 * across the map.
 */
export function themeFor(q: number, r: number, tier: number, day = 0): RiftTheme {
  const pool = themesForTier(tier);
  let h = (q * 73856093) ^ (r * 19349663) ^ (day * 83492791) ^ (tier * 2654435761);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = (h ^ (h >>> 13)) >>> 0;
  return pool[h % pool.length]!;
}

// ---------------------------------------------------------------------------
// Request #183: the realm's rule over a fight (shown like a clock)
// ---------------------------------------------------------------------------

/** The rule of a realm as a fight starts (null for no realm). */
export function themeRuleFor(theme: string | null | undefined): ThemeRuleView | null {
  const def = getRiftTheme(theme ?? undefined);
  if (!def?.rule) return null;
  const r = def.rule;
  // Instability counts down to the next shift; the others count up from 0.
  const counter = r.id === 'instability' ? (r.max ?? 3) : 0;
  return {
    id: r.id,
    theme: def.id,
    name: r.name,
    text: r.text(counter, r.values, r.max),
    counter,
    max: r.max ?? null,
    escalation: r.escalation,
  };
}

/** The numbers of a fight's rule. */
export const themeRuleValues = (rule: ThemeRuleView): Record<string, number> =>
  getRiftTheme(rule.theme)?.rule.values ?? {};

/** Refresh the rule's text after its counter changed. */
export function refreshThemeRule(rule: ThemeRuleView): void {
  const r = getRiftTheme(rule.theme)?.rule;
  if (r) rule.text = r.text(rule.counter, r.values, r.max);
}
