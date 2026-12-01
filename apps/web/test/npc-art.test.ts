import { describe, expect, it } from 'vitest';
import { npcPortraitOf, npcSlug } from '../src/features/city/npc-art';

describe('NPC portraits (request #173)', () => {
  it('turns NPC ids and roles into folder names', () => {
    expect(npcSlug('shop:West Capital')).toBe('shop_west_capital');
    expect(npcSlug('caravan:west-east')).toBe('caravan_west-east');
    expect(npcSlug('merchant:Zarek the Wanderer')).toBe('merchant_zarek_the_wanderer');
    expect(npcSlug('supply:-14,2:forest')).toBe('supply_-14_2_forest');
    expect(npcSlug('west:blacksmith')).toBe('west_blacksmith');
    expect(npcSlug('Wandering merchant')).toBe('wandering_merchant');
  });

  it('prefers the person, then the role, then nothing', () => {
    const art = { shop_west_capital: 'hilde.png', shopkeeper: 'any-shopkeeper.png' };
    expect(npcPortraitOf('shop:West Capital', 'shopkeeper', art)).toBe('hilde.png');
    expect(npcPortraitOf('shop:East Capital', 'shopkeeper', art)).toBe('any-shopkeeper.png');
    expect(npcPortraitOf('caravan:west-east', 'caravan', art)).toBeNull();
  });
});
