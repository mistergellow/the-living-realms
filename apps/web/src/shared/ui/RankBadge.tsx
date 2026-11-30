import { rankLetter } from '@realms/game-core';

/** Request #138: the Adventurers' Guild rank (E … S) as a small badge next to a name. */
export function RankBadge({ rank, size = 'sm' }: { rank?: number; size?: 'sm' | 'md' }) {
  if (rank === undefined) return null;
  const letter = rankLetter(rank);
  return (
    <span
      className="rank-badge"
      data-rank={letter}
      data-size={size}
      title={`Adventurer rank ${letter}`}
      aria-label={`Rank ${letter}`}
      data-testid="rank-badge"
    >
      {letter}
    </span>
  );
}
