import type { RunDto } from '@realms/shared';
import { Link } from 'react-router';
import { Icon } from '../../shared/ui/Icon';
import { ItemText } from '../items/ItemText';
import { LootList } from './LootList';
import { LootRoll } from './LootRoll';
import './rifts.css';

/**
 * Result of a run (requests #126/#159): a banner with the outcome, the
 * rewards as tiles, what you found as item cards, the gear that suffered as
 * cards with a quality bar, and the way out pinned at the bottom.
 */
export function EndOverlay({ run }: { run: RunDto }) {
  const victory = run.status === 'victory';
  const outcome = victory ? 'victory' : run.status === 'abandoned' ? 'fled' : 'defeat';
  const title = run.worldBoss
    ? victory
      ? 'The world boss falls!'
      : 'Your party has fallen'
    : victory
      ? 'Victory'
      : run.status === 'abandoned'
        ? 'You fled the Rift'
        : 'Defeat';
  const r = run.rewards;
  return (
    <div className="combat-overlay end-overlay">
      <div className="panel stack end-card" data-testid="run-result" data-outcome={outcome}>
        <header className="end-banner">
          <span className="end-sigil" aria-hidden>
            {victory ? '✦' : run.status === 'abandoned' ? '⟲' : '✕'}
          </span>
          <h2>{title}</h2>
          <span className="end-where muted">{run.riftName}</span>
        </header>

        {run.worldBoss && (
          <div className="end-tiles">
            <div className="end-tile" data-testid="boss-damage">
              <span className="end-tile-label">Damage to the world boss</span>
              <strong>{run.worldBoss.damage.toLocaleString()}</strong>
              <span className="muted small">counts on the leaderboard</span>
            </div>
          </div>
        )}

        {r && (
          <>
            <div className="end-tiles">
              <div className="end-tile" data-testid="reputation-reward">
                <span className="end-tile-label">
                  <Icon name="star" /> Reputation
                </span>
                <strong>+{r.reputation}</strong>
                {r.clearNumber !== undefined && (
                  <span className="muted small">
                    {r.clearNumber === 1
                      ? 'first time'
                      : `time #${r.clearNumber}: ${r.clearFactorPct}%`}
                    {r.gearBonusPct ? ` · gear +${r.gearBonusPct}%` : ''}
                  </span>
                )}
              </div>
              <div className="end-tile">
                <span className="end-tile-label">
                  <Icon name="coin" /> Gold
                </span>
                <strong>+{r.gold ?? 0}</strong>
              </div>
              <div className="end-tile">
                <span className="end-tile-label">
                  <Icon name="bag" /> Items
                </span>
                <strong>{r.items.length}</strong>
              </div>
              {r.rankUp && (
                <div className="end-tile end-tile-rank">
                  <span className="end-tile-label">Adventurer rank</span>
                  <strong>{r.rankUp}</strong>
                  <span className="muted small">exam passed!</span>
                </div>
              )}
            </div>
            {r.clearFactorPct === 0 && (
              <p className="end-note">
                You have beaten this Rift enough times: it gives no more reputation.
              </p>
            )}
            {r.dailyLootUsed && (
              <p className="end-note" data-testid="daily-loot-used">
                You already took this dungeon&apos;s loot today. Come back tomorrow for more.
              </p>
            )}
            {(r.items.length > 0 || !!r.gold) && (
              <section className="end-block">
                <h3 className="end-section">You received</h3>
                <LootList gold={r.gold} items={r.items} />
              </section>
            )}
          </>
        )}
        {run.lootRoll && <LootRoll run={run} />}
        {run.penalty && run.penalty.damaged.length > 0 && (
          <section className="end-block">
            <h3 className="end-section">Your equipment was damaged</h3>
            <ul className="end-damage">
              {run.penalty.damaged.map((d) => (
                <li key={d.id} data-broken={d.broken || undefined}>
                  <span className="end-damage-name">
                    <ItemText text={d.name} />
                  </span>
                  <span className="end-damage-bar" title={`Quality ${d.quality}/100`}>
                    <i style={{ width: `${d.quality}%` }} />
                  </span>
                  <span className="end-damage-q">{d.broken ? 'broken!' : `${d.quality}/100`}</span>
                </li>
              ))}
            </ul>
            <p className="muted small" style={{ margin: 0 }}>
              Repair it with a blacksmith in a capital (Crafts → Blacksmithing).
            </p>
          </section>
        )}
        {/* Request #126: the way out stays on screen, however long the loot is. */}
        <div className="row end-actions" style={{ justifyContent: 'center' }}>
          <Link className="btn" to={run.worldBoss ? '/world-boss' : '/rifts'}>
            {run.worldBoss ? 'Leaderboard' : 'Back to Rifts'}
          </Link>
          <Link className="btn btn-primary" to="/home">
            Return home
          </Link>
        </div>
      </div>
    </div>
  );
}
