import { RARITY_NAMES } from '@realms/game-core';
import type { LootChoiceDto, LootRollDto, RunDto } from '@realms/shared';
import { useEffect, useState } from 'react';
import { FormError } from '../../shared/ui/FormError';
import { Icon } from '../../shared/ui/Icon';
import { useActiveCharacter } from '../characters/active-character';
import { useLootChoice } from './api';

/*
 * Request #95: the group's loot roll, WoW style. Each boss drop is shown with
 * Need / Greed / Pass; everyone sees the others' choices as they come in.
 * Need beats Greed, the highest roll wins; no answer in time = Pass.
 */

const CHOICES: Array<{ id: LootChoiceDto; label: string; hint: string }> = [
  { id: 'need', label: 'Need', hint: 'You want it for yourself — beats every Greed.' },
  { id: 'greed', label: 'Greed', hint: 'You would take it (to sell or trade) if nobody needs it.' },
  { id: 'pass', label: 'Pass', hint: 'You do not want it.' },
];

function useSecondsLeft(deadline: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, []);
  return Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000));
}

export function LootRoll({ run }: { run: RunDto }) {
  const roll = run.lootRoll as LootRollDto;
  const characterId = useActiveCharacter((s) => s.characterId);
  const choose = useLootChoice(run.id, characterId);
  const left = useSecondsLeft(roll.deadline);
  const nameOf = (id: string) => roll.members.find((m) => m.characterId === id)?.name ?? '?';
  const mine = !!characterId && roll.members.some((m) => m.characterId === characterId);

  return (
    <section className="loot-roll" data-testid="loot-roll">
      <header className="loot-roll-head">
        <h3>Boss loot</h3>
        <span className="muted">
          {roll.resolved
            ? 'Rolled.'
            : left > 0
              ? `${left}s to choose · no answer = Pass`
              : 'Rolling…'}
        </span>
      </header>
      <FormError error={choose.error} />
      <ul className="loot-roll-list">
        {roll.items.map((it) => {
          const my = characterId ? it.choices[characterId] : undefined;
          return (
            <li key={it.index} className="loot-roll-item" data-rarity={it.rarity}>
              <div className="loot-roll-name">
                <Icon name="bag" />
                <span>
                  <strong className="rarity-text">{it.name}</strong>
                  <small>{RARITY_NAMES[it.rarity]}</small>
                </span>
              </div>
              {roll.resolved && (
                <p className="loot-roll-result" data-testid="loot-winner">
                  {it.winnerId ? `${nameOf(it.winnerId)} wins it` : 'Lost — all passed'}
                </p>
              )}
              {!roll.resolved && mine && (
                <div className="loot-roll-choices" role="group" aria-label={`Roll for ${it.name}`}>
                  {CHOICES.map((c) => (
                    <button
                      key={c.id}
                      className="loot-choice"
                      data-choice={c.id}
                      aria-pressed={my === c.id}
                      title={c.hint}
                      disabled={choose.isPending || left === 0}
                      onClick={() => choose.mutate({ index: it.index, choice: c.id })}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
              <ul className="loot-roll-votes">
                {roll.members.map((m) => {
                  const c = it.choices[m.characterId];
                  const r = it.rolls?.[m.characterId];
                  return (
                    <li
                      key={m.characterId}
                      data-choice={c ?? (roll.resolved ? 'pass' : 'waiting')}
                      data-winner={it.winnerId === m.characterId || undefined}
                    >
                      {m.name}{' '}
                      <span>
                        {c ? CHOICES.find((x) => x.id === c)!.label : roll.resolved ? 'Pass' : '…'}
                        {r !== undefined ? ` ${r}` : ''}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
