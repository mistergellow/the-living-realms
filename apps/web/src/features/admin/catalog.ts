import {
  ABILITIES,
  ITEMS,
  SKILLS,
  toCustomAbilityDef,
  toCustomItemDef,
  type AbilityDef,
  type ItemDef,
} from '@realms/game-core';
import type { CustomContentDto } from '@realms/shared';

/* Everything the admin can pick from: built-in content + admin-made content. */

export interface CatalogGroup<T> {
  label: string;
  entries: T[];
}

export function itemGroups(custom: CustomContentDto | undefined): CatalogGroup<ItemDef>[] {
  const builtIn = Object.values(ITEMS) as ItemDef[];
  const byKind = (kind: ItemDef['kind']) => builtIn.filter((i) => i.kind === kind);
  return [
    { label: 'Custom items', entries: (custom?.items ?? []).map(toCustomItemDef) },
    { label: 'Weapons', entries: byKind('weapon') },
    { label: 'Off-hands', entries: byKind('offhand') },
    { label: 'Armor', entries: byKind('armor') },
    { label: 'Accessories', entries: byKind('accessory') },
    // Request #48: Skill Books, consumables and materials too.
    { label: 'Skill books', entries: builtIn.filter((i) => !!i.teaches) },
    { label: 'Consumables', entries: builtIn.filter((i) => i.kind === 'consumable' && !i.teaches) },
    { label: 'Materials', entries: byKind('material') },
    // Request #180: tools and anything else (shopkeepers sell them).
    {
      label: 'Tools & other',
      entries: builtIn.filter(
        (i) =>
          !['weapon', 'offhand', 'armor', 'accessory', 'consumable', 'material'].includes(i.kind) &&
          !i.teaches,
      ),
    },
  ].filter((g) => g.entries.length);
}

/** Abilities that can be granted (universal ones are excluded: everyone has them). */
export function abilityGroups(custom: CustomContentDto | undefined): CatalogGroup<AbilityDef>[] {
  const builtIn = (Object.values(ABILITIES) as AbilityDef[]).filter(
    (a) => a.source !== 'universal',
  );
  return [
    { label: 'Custom abilities', entries: (custom?.abilities ?? []).map(toCustomAbilityDef) },
    // Request #48: the skills learned from books.
    { label: 'Skills', entries: Object.values(SKILLS) as AbilityDef[] },
    { label: 'Weapon abilities', entries: builtIn.filter((a) => a.source !== 'enemy') },
    { label: 'Enemy abilities', entries: builtIn.filter((a) => a.source === 'enemy') },
  ].filter((g) => g.entries.length);
}
