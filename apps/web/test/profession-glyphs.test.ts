import { describe, expect, it } from 'vitest';
import { PROFESSIONS } from '@realms/game-core';
import { PROFESSION_GLYPH } from '../src/features/professions/profession-glyphs';

describe('profession icons (request #192)', () => {
  it('every profession has a drawn placeholder, and only real professions do', () => {
    expect(Object.keys(PROFESSION_GLYPH).sort()).toEqual(Object.keys(PROFESSIONS).sort());
  });
});
