import { Icon } from '../../shared/ui/Icon';
import { RankBadge } from '../../shared/ui/RankBadge';
import { ItemIcon } from '../items/ItemIcon';
import './city.css';
import { type CityTabProps as Props } from './city-tab';

/** Request #110: today's contracts on the board — three a day, new tomorrow. */
export function Contracts({ city, busy, run }: Props) {
  if (!city.capital) return <p className="muted">The mission board is in the capitals.</p>;
  const g = city.adventurer;
  const pct = g.examPoints ? Math.min(100, (g.points / g.examPoints) * 100) : 100;
  return (
    <div className="contracts" data-testid="contracts">
      {/* Request #138: your adventurer rank and the next exam. */}
      <section className="panel guild-rank" data-testid="adventurer-rank">
        <RankBadge rank={g.rank} size="md" />
        <span className="guild-rank-body">
          <strong>Adventurer rank {g.letter}</strong>
          {g.nextLetter ? (
            <>
              <span className="guild-rank-bar">
                <i style={{ width: `${pct}%` }} />
              </span>
              <span className="small">
                {g.examOpen
                  ? `Exam open: beat a tier ${g.examTier} Rift (or higher) to become rank ${g.nextLetter}.`
                  : `${g.points}/${g.examPoints} adventure points to open the exam for rank ${g.nextLetter}.`}
              </span>
            </>
          ) : (
            <span className="small">The highest rank. Legends are made of this.</span>
          )}
          <span className="muted small">You may enter Rifts up to tier {g.maxRiftTier}.</span>
        </span>
      </section>
      {city.contracts.map((k) => {
        const ready = k.progress >= k.qty;
        return (
          <section
            key={k.slot}
            className="panel contract"
            data-done={k.done}
            data-testid="contract"
          >
            <span className="contract-icon">
              {k.item ? (
                <ItemIcon item={k.item} />
              ) : (
                <Icon name={k.kind === 'rift' ? 'portal' : 'skull'} />
              )}
            </span>
            <span className="contract-body">
              <strong>{k.title}</strong>
              <span className="muted small">{k.from}</span>
              <span className="small">
                {Math.min(k.progress, k.qty)}/{k.qty} · <Icon name="coin" /> {k.gold} · +
                {k.reputation} reputation · +{k.adventurePoints} adventure points
              </span>
            </span>
            <button
              className="btn btn-sm btn-primary"
              disabled={busy || k.done || !ready}
              onClick={() => run('contracts/turn-in', { slot: k.slot })}
            >
              {k.done ? 'Done' : k.kind === 'deliver' ? 'Hand in' : 'Claim'}
            </button>
          </section>
        );
      })}
    </div>
  );
}
