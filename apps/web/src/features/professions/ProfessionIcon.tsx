import { PROFESSION_ICON } from '../../shared/art';
import { PROFESSION_GLYPH } from './profession-glyphs';

/** A profession's icon: painted if there is one, else the drawn glyph. */
export function ProfessionIcon({
  id,
  category,
  size = 'md',
}: {
  id: string;
  category: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const painted = PROFESSION_ICON[id];
  return (
    <span className="prof-icon" data-category={category} data-size={size} aria-hidden>
      {painted ? (
        <img src={painted} alt="" draggable={false} />
      ) : (
        <svg viewBox="0 0 24 24">
          <path d={PROFESSION_GLYPH[id] ?? 'M12 4v16M4 12h16'} />
        </svg>
      )}
    </span>
  );
}
