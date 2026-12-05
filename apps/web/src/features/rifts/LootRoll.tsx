import { RARITY_NAMES } from '@realms/game-core';
import type { ItemDto, LootChoiceDto, LootRollDto, RunDto } from '@realms/shared';
import { useEffect, useState } from 'react';
import { FormError } from '../../shared/ui/FormError';
import { useHover } from '../../shared/ui/Tooltip';
import { itemKindText, LootIcon, LootTooltip } from './LootList';
import { useActiveCharacter } from '../characters/active-character';
import { useLootChoice } from './api';
import './rifts.css';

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
  const hover = useHover<ItemDto>();
  const nameOf = (id: string) => roll.members.find((m) => m.characterId === id)?.name ?? '?';
  const mine = !!characterId && roll.members.some((m) => m.characterId === characterId);
  const pending = roll.items.filter((it) => !(characterId && it.choices[characterId])).length;

  return (
    <section className="loot-roll" data-testid="loot-roll">
      <header className="loot-roll-head">
        <h3>Boss loot — shared with your party</h3>
        <span className="loot-roll-timer" data-urgent={!roll.resolved && left <= 10}>
          {roll.resolved ? 'Rolled' : left > 0 ? `${left}s left` : 'Rolling…'}
        </span>
      </header>
      {/* Request #126: what the three choices mean, in one line. */}
      {!roll.resolved && mine && (
        <p className="loot-roll-legend">
          <b data-choice="need">Need</b> you will use it · <b data-choice="greed">Greed</b> to sell
          or trade · <b data-choice="pass">Pass</b> you do not want it. Need beats Greed; then the
          highest roll (1–100) wins. No answer = Pass.
          {pending > 0 ? ` ${pending} left to choose.` : ' All chosen — waiting for the others.'}
        </p>
      )}
      <FormError error={choose.error} />
      <ul className="loot-roll-list">
        {roll.items.map((it) => {
          const my = characterId ? it.choices[characterId] : undefined;
          const won = roll.resolved && it.winnerId === characterId;
          return (
            <li
              key={it.index}
              className="loot-roll-item"
              data-rarity={it.rarity}
              data-won={won || undefined}
              data-testid="loot-roll-item"
            >
              <LootIcon card={it.card} defId={it.defId} rarity={it.rarity} hover={hover} />
              <div className="loot-roll-name">
                <strong className="rarity-text">{it.name}</strong>
                <small>
                  {RARITY_NAMES[it.rarity]}
                  {it.card ? ` · ${itemKindText(it.card)}` : ''}
                </small>
              </div>
              {roll.resolved ? (
                <p
                  className="loot-roll-result"
                  data-testid="loot-winner"
                  data-won={won || undefined}
                >
                  {won
                    ? 'You won it!'
                    : it.winnerId
                      ? `${nameOf(it.winnerId)} won it`
                      : 'Nobody wanted it'}
                </p>
              ) : (
                mine && (
                  <div
                    className="loot-roll-choices"
                    role="group"
                    aria-label={`Roll for ${it.name}`}
                  >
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
                )
              )}
              {roll.members.length > 1 && (
                <ul className="loot-roll-votes" aria-label="What everyone chose">
                  {roll.members.map((m) => {
                    const c = it.choices[m.characterId];
                    const r = it.rolls?.[m.characterId];
                    return (
                      <li
                        key={m.characterId}
                        data-choice={c ?? (roll.resolved ? 'pass' : 'waiting')}
                        data-winner={it.winnerId === m.characterId || undefined}
                      >
                        {m.characterId === characterId ? 'You' : m.name}:{' '}
                        <span>
                          {c
                            ? CHOICES.find((x) => x.id === c)!.label
                            : roll.resolved
                              ? 'Pass'
                              : 'choosing…'}
                          {r !== undefined ? ` (rolled ${r})` : ''}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <LootTooltip hover={hover} />
    </section>
  );
}
