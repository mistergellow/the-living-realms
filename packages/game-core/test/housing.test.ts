import { describe, expect, it } from 'vitest';
import {
  BUILD_STAGES,
  canPlace,
  FURNITURE,
  FURNITURE_SHOP,
  findActivity,
  footprint,
  getItemDef,
  PROFESSIONS,
  ROOM_SIZES,
  trophyFor,
  RIFT_THEMES,
  type ProfessionDef,
} from '../src/index.js';

describe('houses and furniture (request #128)', () => {
  it('every furniture piece is an item with a footprint', () => {
    for (const id of Object.keys(FURNITURE)) {
      const def = getItemDef(id)!;
      expect(def.kind).toBe('furniture');
      expect(def.furniture!.w).toBeGreaterThan(0);
      expect(def.furniture!.d).toBeGreaterThan(0);
    }
  });

  it('build stages and rooms ask for real materials; rooms grow', () => {
    for (const s of [...BUILD_STAGES, ...ROOM_SIZES])
      for (const m of s.materials) expect(getItemDef(m.item)).toBeDefined();
    const sizes = ROOM_SIZES.map((r) => r.size);
    expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
  });

  it('the shop sells basic pieces; the professions make the others; bosses drop trophies', () => {
    const made = new Set(
      (Object.values(PROFESSIONS) as ProfessionDef[]).flatMap((p) =>
        p.activities.flatMap((a) => a.outputs.map((o) => o.item as string)),
      ),
    );
    const sold = new Set(FURNITURE_SHOP.map((s) => s.item as string));
    for (const id of Object.keys(FURNITURE)) {
      if (id.startsWith('trophy_')) continue;
      expect(made.has(id) || sold.has(id)).toBe(true);
    }
    for (const theme of Object.keys(RIFT_THEMES)) expect(trophyFor(theme)).not.toBeNull();
    expect(findActivity(PROFESSIONS.carpentry, 'make_oak_bed')).toBeDefined();
  });

  it('pieces fit inside the room, do not overlap, but can stand on a rug', () => {
    expect(footprint(FURNITURE.oak_table.furniture!, 1)).toEqual({ w: 1, d: 2 });
    const placed = [
      { id: 'a', defId: 'oak_table', x: 0, y: 0, rot: 0 },
      { id: 'r', defId: 'woven_rug', x: 2, y: 2, rot: 0 },
    ];
    expect(canPlace(6, placed, { defId: 'stool', x: 1, y: 0, rot: 0 })).toBe(false);
    expect(canPlace(6, placed, { defId: 'stool', x: 0, y: 1, rot: 0 })).toBe(true);
    expect(canPlace(6, placed, { defId: 'stool', x: 3, y: 3, rot: 0 })).toBe(true);
    expect(canPlace(6, placed, { defId: 'rag_rug', x: 3, y: 3, rot: 0 })).toBe(false);
    expect(canPlace(6, placed, { defId: 'oak_table', x: 5, y: 0, rot: 0 })).toBe(false);
    expect(canPlace(6, placed, { defId: 'oak_table', x: 0, y: 0, rot: 0, ignoreId: 'a' })).toBe(
      true,
    );
  });
});
