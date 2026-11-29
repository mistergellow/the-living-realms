import { REGIONS } from '@realms/game-core';
import type { NationId } from '@realms/shared';

/*
 * Request #123: a small flag for a character's nation of origin, so a party
 * can see where everyone comes from. PLACEHOLDER colours and emblems until
 * the nations get their real heraldry (story).
 */
const FLAGS: Record<NationId, { field: string; stripe: string; emblem: string }> = {
  // West: crimson with a gold sun.
  west: { field: '#8e1f24', stripe: '#d9a441', emblem: 'sun' },
  // East: deep blue with a silver moon.
  east: { field: '#1f3f7a', stripe: '#c9d3e0', emblem: 'moon' },
  // North: pine green with a white star.
  north: { field: '#1f5a3d', stripe: '#eef3f0', emblem: 'star' },
};

export function NationFlag({ nation, size = 16 }: { nation?: NationId | null; size?: number }) {
  if (!nation) return null;
  const f = FLAGS[nation];
  const name = REGIONS[nation]?.name ?? nation;
  return (
    <svg
      className="nation-flag"
      data-nation={nation}
      data-testid="nation-flag"
      width={size * 0.8}
      height={size}
      viewBox="0 0 16 20"
      role="img"
      aria-label={name}
    >
      <title>{name}</title>
      {/* A hanging banner with a notched tail. */}
      <path d="M1 1h14v18l-7-4-7 4z" fill={f.field} stroke="#1a1410" strokeWidth="1" />
      <path d="M1 4h14" stroke={f.stripe} strokeWidth="1.2" />
      {f.emblem === 'sun' && <circle cx="8" cy="10" r="2.6" fill={f.stripe} />}
      {f.emblem === 'moon' && (
        <path d="M9.8 7.2a3 3 0 1 0 0 5.6 2.4 2.4 0 1 1 0-5.6z" fill={f.stripe} />
      )}
      {f.emblem === 'star' && (
        <path
          d="M8 6.8l.9 2.1 2.3.2-1.7 1.5.5 2.2L8 11.7l-2 1.1.5-2.2-1.7-1.5 2.3-.2z"
          fill={f.stripe}
        />
      )}
    </svg>
  );
}
