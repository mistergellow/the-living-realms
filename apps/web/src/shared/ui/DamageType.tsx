import { ELEMENT_NAMES } from '@realms/game-core';
import type { DamageElement } from '@realms/shared';
import { DAMAGE_ICON } from '../../features/items/art';
import './damage-type.css';

/*
 * Request #177: damage types (slash, pierce, impact, fire, ice, lightning,
 * holy, shadow) with an icon. The painted icon is
 * packages/game-core/src/content/damage-types/<type>/_damage_icon_<type>.png
 * (docs/ICONS.md); until it exists, a drawn glyph in the type's colour.
 */

/** PLACEHOLDER glyphs (24×24 stroke paths) and colours, one per damage type. */
const GLYPH: Record<DamageElement, { color: string; path: string }> = {
  slash: { color: '#e8e2d0', path: 'M4 20 20 4M7 21 21 7M3 17 17 3' },
  pierce: { color: '#b5e08a', path: 'M3 21 17 7M13 4h7v7M17 7l3-3' },
  impact: {
    color: '#e0a36b',
    path: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3',
  },
  fire: {
    color: '#ff9b3d',
    path: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 3 2 4 3 4-1-3 0-7 0-10Z',
  },
  ice: { color: '#a6e3ff', path: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3' },
  lightning: { color: '#ffe066', path: 'M13 2 4 14h7l-1 8 9-12h-7l1-8Z' },
  holy: {
    color: '#fff1a8',
    path: 'M12 2v6M12 16v6M2 12h6M16 12h6M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',
  },
  shadow: { color: '#b08cff', path: 'M15 3a9 9 0 1 0 6 15A7 7 0 0 1 15 3Z' },
};

/** Just the icon (painted, else the glyph). */
export function DamageIcon({ element }: { element: DamageElement }) {
  const painted = DAMAGE_ICON[element];
  return (
    <span className="dmg-icon" style={{ ['--dmg' as string]: GLYPH[element].color }} aria-hidden>
      {painted ? (
        <img src={painted} alt="" draggable={false} />
      ) : (
        <svg viewBox="0 0 24 24">
          <path d={GLYPH[element].path} />
        </svg>
      )}
    </span>
  );
}

/** Icon + name, as a chip (`chip`) or inline in a sentence. */
export function DamageType({ element, chip = false }: { element: DamageElement; chip?: boolean }) {
  return (
    <span className={chip ? 'dmg-type dmg-chip' : 'dmg-type'} data-element={element}>
      <DamageIcon element={element} />
      {ELEMENT_NAMES[element]}
    </span>
  );
}

/** A list of damage types, inline ("Fire, Ice"). */
export function DamageTypes({ elements }: { elements: readonly DamageElement[] }) {
  return (
    <span className="dmg-list">
      {elements.map((e) => (
        <DamageType key={e} element={e} />
      ))}
    </span>
  );
}
