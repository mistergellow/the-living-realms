import { skillPerks } from '@realms/game-core';
import { MAX_PREPARED_SKILLS, type AbilityDto, type CharacterSheetDto } from '@realms/shared';
import { Rich } from '../../../shared/ui/Rich';
import { useMemo, useState } from 'react';
import { FormError } from '../../../shared/ui/FormError';
import { AbilityIcon, abilitySchool, type AbilitySchool } from '../../rifts/AbilityIcon';
import { useLoadout } from '../api';
import { DragGhost, Tooltip, useDragAndDrop, useHover } from './drag';
import { AbilityEffects, StatusHelp } from '../../../shared/ui/EffectIcon';

/*
 * Abilities tab (requests #39, #94). Three parts, top to bottom:
 *  1. the COMBAT KIT — everything you take into a fight, in one row: weapon
 *     abilities, the MAX_PREPARED_SKILLS prepared skills, basic actions;
 *  2. the skill LIBRARY, grouped by school, with search and filters;
 *  3. a DETAIL panel for the ability you clicked, with Prepare / Remove.
 * Prepare by dragging a skill onto a slot, with its + button or from the
 * detail panel; drag a prepared skill back to the library to remove it.
 */

const SCHOOLS: Array<{ id: AbilitySchool; label: string }> = [
  { id: 'physical', label: 'Physical' },
  { id: 'ranged', label: 'Ranged' },
  { id: 'magic', label: 'Magic' },
  { id: 'heal', label: 'Healing' },
  { id: 'block', label: 'Defense' },
  { id: 'status', label: 'Status' },
  { id: 'utility', label: 'Utility' },
];
const schoolLabel = (id: string) => SCHOOLS.find((s) => s.id === abilitySchool(id))?.label ?? '';

/** Drag payload: a skill, from the library or from a loadout slot. */
type Drag = { id: string; from: number | 'library' };

function Costs({ a }: { a: AbilityDto }) {
  return (
    <>
      <span className="cost">{a.focusCost} Focus</span>
      {a.manaCost > 0 && <span className="cost mana">{a.manaCost} Mana</span>}
    </>
  );
}

function Level({ a }: { a: AbilityDto }) {
  if (!a.level) return null;
  return (
    <span className="skill-level" data-testid="skill-level" data-level={a.level}>
      Lv {a.levelLabel ?? a.level}
    </span>
  );
}

export function AbilityTooltipBody({ a }: { a: AbilityDto }) {
  return (
    <div className="item-tip">
      <header>
        <strong className="tip-name">{a.name}</strong>
        <span className="tip-sub">{a.targeting}</span>
      </header>
      <div className="row" style={{ gap: '0.35rem' }}>
        <Costs a={a} />
      </div>
      {a.effects.length > 0 && (
        <ul className="tip-stats">
          {a.effects.map((e) => (
            <li key={e}>
              <Rich text={e} />
            </li>
          ))}
        </ul>
      )}
      {a.scaling && (
        <div className="tip-row">
          <span className="muted">Scales with</span>
          <b>
            <Rich text={a.scaling} />
          </b>
        </div>
      )}
      <p className="tip-desc">
        <Rich text={a.description} />
      </p>
    </div>
  );
}

/** A square ability tile with its name under it (combat kit). */
function KitTile(props: {
  a: AbilityDto;
  active: boolean;
  onSelect: () => void;
  hover: ReturnType<typeof useHover<AbilityDto>>;
}) {
  const { a } = props;
  return (
    <button
      className="kit-tile"
      data-active={props.active || undefined}
      aria-label={a.name}
      aria-pressed={props.active}
      {...props.hover.props(a)}
      onClick={props.onSelect}
    >
      <span className="kit-icon">
        <AbilityIcon abilityId={a.id} level={a.level} />
      </span>
      <span className="kit-name">{a.name}</span>
    </button>
  );
}

/** The ability detail panel. */
function Detail(props: {
  a: AbilityDto | undefined;
  kind: 'weapon' | 'basic' | 'skill';
  slot: number;
  canPrepare: boolean;
  busy: boolean;
  onPrepare: () => void;
  onRemove: () => void;
}) {
  const { a } = props;
  if (!a)
    return (
      <aside className="panel sk-detail sk-detail-empty">
        <p className="muted">Pick an ability to see what it does.</p>
      </aside>
    );
  return (
    <aside className="panel sk-detail" data-testid="skill-detail">
      <header className="sk-detail-head">
        <span className="sk-detail-icon">
          <AbilityIcon abilityId={a.id} level={a.level} />
        </span>
        <div className="sk-detail-title">
          <strong>{a.name}</strong>
          <span className="sk-detail-sub">
            {props.kind === 'weapon'
              ? `Weapon · ${a.grantedBy ?? 'Unarmed'}`
              : props.kind === 'basic'
                ? 'Basic action · always there'
                : `${schoolLabel(a.id)} skill`}
            <Level a={a} />
          </span>
        </div>
      </header>
      <div className="sk-detail-costs">
        <Costs a={a} />
        <AbilityEffects abilityId={a.id} />
      </div>
      <dl className="sk-facts">
        <dt>Targets</dt>
        <dd>{a.targeting}</dd>
        {a.effects.length > 0 && (
          <>
            <dt>Does</dt>
            <dd>
              <ul>
                {a.effects.map((e) => (
                  <li key={e}>
                    <Rich text={e} />
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
        {a.scaling && (
          <>
            <dt>Scales with</dt>
            <dd>
              <Rich text={a.scaling} />
            </dd>
          </>
        )}
        {skillPerks(a.id).length > 0 && (
          // Request #104: unique level bonuses (M1, P).
          <>
            <dt>Level bonuses</dt>
            <dd data-testid="skill-perks">
              <ul>
                {skillPerks(a.id).map((p) => (
                  <li key={p.at} data-unlocked={(a.level ?? 1) >= p.at}>
                    <Rich text={p.text} />
                    {(a.level ?? 1) >= p.at ? ' ✓' : ''}
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
        {a.nextLevel && (
          // Request #66: what the next level takes.
          <>
            <dt>Next level</dt>
            <dd data-testid="next-level">
              <Rich
                text={`Lv ${a.nextLevel.label} · ${a.nextLevel.books} books · ${a.nextLevel.chance}% chance`}
              />
            </dd>
          </>
        )}
      </dl>
      <p className="sk-desc">
        <Rich text={a.description} />
      </p>
      {/* Request #112: what each status it uses means. */}
      <StatusHelp abilityId={a.id} />
      {props.kind === 'skill' && (
        <div className="sk-detail-actions">
          {props.slot >= 0 ? (
            <button className="btn" disabled={props.busy} onClick={props.onRemove}>
              Remove from slot {props.slot + 1}
            </button>
          ) : (
            <button
              className="btn btn-primary"
              disabled={props.busy || !props.canPrepare}
              onClick={props.onPrepare}
              title={props.canPrepare ? undefined : 'Every slot is full: remove a skill first.'}
            >
              Prepare
            </button>
          )}
        </div>
      )}
    </aside>
  );
}

export function AbilitiesTab({
  sheet: s,
  characterId,
}: {
  sheet: CharacterSheetDto;
  characterId: string;
}) {
  const loadout = useLoadout(characterId);
  const [query, setQuery] = useState('');
  const [school, setSchool] = useState<AbilitySchool | 'all'>('all');
  const [picked, setPicked] = useState<string | null>(null);
  const tip = useHover<AbilityDto>();
  const byId = useMemo(() => new Map(s.learnedSkills.map((a) => [a.id, a])), [s.learnedSkills]);
  const slots = s.loadout;
  const preparedCount = slots.filter(Boolean).length;
  const busy = loadout.isPending;

  const save = (next: Array<string | null>) => !busy && loadout.mutate({ slots: next });
  const prepare = (id: string, at?: number) => {
    const next = slots.map((x) => (x === id ? null : x));
    const slot = at ?? next.findIndex((x) => x === null);
    if (slot < 0) return;
    const prev = slots.indexOf(id);
    // Dropping onto an occupied slot swaps with where the skill came from.
    if (at !== undefined && prev >= 0) next[prev] = slots[at] ?? null;
    next[slot] = id;
    save(next);
  };
  const unprepare = (id: string) => save(slots.map((x) => (x === id ? null : x)));

  const dnd = useDragAndDrop<Drag>((d, target) => {
    tip.clear();
    if (!target) return;
    if (target === 'library') {
      if (d.from !== 'library') unprepare(d.id);
      return;
    }
    const at = Number(target.replace('loadout-', ''));
    if (Number.isInteger(at)) prepare(d.id, at);
  });

  // Prepared skills are also in `abilities` (usable in combat): list them only once.
  // Everything your gear grants (including admin-made abilities on a weapon).
  const weapon = s.abilities.filter(
    (a) => (a.source === 'weapon' || a.grantedBy !== null) && !slots.includes(a.id),
  );
  const universal = s.abilities.filter((a) => a.source === 'universal');
  const q = query.trim().toLowerCase();
  const library = s.learnedSkills
    .filter(
      (a) =>
        (school === 'all' || abilitySchool(a.id) === school) &&
        (!q || a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
  const groups = SCHOOLS.map((g) => ({
    ...g,
    skills: library.filter((a) => abilitySchool(a.id) === g.id),
  })).filter((g) => g.skills.length > 0);
  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const a of s.learnedSkills)
      c.set(abilitySchool(a.id), (c.get(abilitySchool(a.id)) ?? 0) + 1);
    return c;
  }, [s.learnedSkills]);

  // What the detail panel shows: the clicked ability, else the first one there is.
  const all = [...s.learnedSkills, ...weapon, ...universal];
  const fallback = slots.find((x) => x !== null) ?? s.learnedSkills[0]?.id ?? weapon[0]?.id ?? null;
  const shown = all.find((a) => a.id === (picked ?? fallback));
  const kind: 'weapon' | 'basic' | 'skill' = !shown
    ? 'skill'
    : byId.has(shown.id)
      ? 'skill'
      : shown.source === 'universal'
        ? 'basic'
        : 'weapon';

  return (
    <div className="abilities-tab sk">
      <FormError error={loadout.error} />

      <section className="panel sk-kit" aria-label="Combat kit">
        <div className="sk-kit-row">
          <div className="kit-group">
            <h3 className="kit-label">Weapon</h3>
            <div className="kit-tiles" data-testid="abilities">
              {weapon.map((a) => (
                <KitTile
                  key={a.id}
                  a={a}
                  hover={tip}
                  active={shown?.id === a.id}
                  onSelect={() => setPicked(a.id)}
                />
              ))}
            </div>
          </div>

          <div className="kit-group kit-prepared">
            <h3 className="kit-label">
              Prepared skills{' '}
              <span className="kit-count">
                {preparedCount}/{MAX_PREPARED_SKILLS}
              </span>
            </h3>
            <div className="loadout" data-testid="loadout">
              {slots.map((id, n) => {
                const a = id ? byId.get(id) : undefined;
                return (
                  <div
                    key={n}
                    className="loadout-slot"
                    data-drop={`loadout-${n}`}
                    data-accept={dnd.drag ? true : undefined}
                    data-over={dnd.drag?.over === `loadout-${n}` ? true : undefined}
                    data-active={a && shown?.id === a.id ? true : undefined}
                  >
                    {a ? (
                      <button
                        className="loadout-skill"
                        aria-label={`Prepared: ${a.name}. Drag back to the library to remove.`}
                        {...dnd.bind({ id: a.id, from: n }, !busy)}
                        {...tip.props(a)}
                        onClick={dnd.click(() => setPicked(a.id))}
                      >
                        <AbilityIcon abilityId={a.id} level={a.level} />
                      </button>
                    ) : (
                      <span className="loadout-empty">{n + 1}</span>
                    )}
                    <span className="loadout-name">{a?.name ?? 'Empty'}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="kit-group">
            <h3 className="kit-label">Basic</h3>
            <div className="kit-tiles" data-testid="basic-actions">
              {universal.map((a) => (
                <KitTile
                  key={a.id}
                  a={a}
                  hover={tip}
                  active={shown?.id === a.id}
                  onSelect={() => setPicked(a.id)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="sk-main">
        <section
          className="panel library"
          data-drop="library"
          data-accept={dnd.drag && dnd.drag.payload.from !== 'library' ? true : undefined}
          data-over={
            dnd.drag?.over === 'library' && dnd.drag.payload.from !== 'library' ? true : undefined
          }
        >
          <div className="panel-title">
            <span>Skill library ({s.learnedSkills.length})</span>
            <span className="field-hint">Learned from books · drag onto a slot</span>
          </div>
          <div className="library-tools">
            <input
              className="input"
              type="search"
              placeholder="Search skills…"
              aria-label="Search skills"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="bag-filters" role="tablist" aria-label="Skill type">
              <button
                role="tab"
                aria-selected={school === 'all'}
                className="chip-btn"
                onClick={() => setSchool('all')}
              >
                All
              </button>
              {SCHOOLS.filter((f) => counts.has(f.id)).map((f) => (
                <button
                  key={f.id}
                  role="tab"
                  aria-selected={school === f.id}
                  className="chip-btn"
                  onClick={() => setSchool(f.id)}
                >
                  {f.label} <span className="chip-count">{counts.get(f.id)}</span>
                </button>
              ))}
            </div>
          </div>
          {s.learnedSkills.length === 0 ? (
            <p className="muted library-empty" data-testid="library-empty">
              No skills learned yet. Skills are learned from books found in the world.
            </p>
          ) : groups.length === 0 ? (
            <p className="muted library-empty">No skill matches.</p>
          ) : (
            <div className="library-groups" data-testid="library">
              {groups.map((g) => (
                <div key={g.id} className="library-group">
                  <h4 className="library-group-title">
                    {g.label} <span>{g.skills.length}</span>
                  </h4>
                  <ul className="library-list">
                    {g.skills.map((a) => {
                      const slot = slots.indexOf(a.id);
                      const full = slot < 0 && preparedCount >= MAX_PREPARED_SKILLS;
                      return (
                        <li
                          key={a.id}
                          className="library-row"
                          data-prepared={slot >= 0 || undefined}
                          data-active={shown?.id === a.id || undefined}
                        >
                          <button
                            className="library-item"
                            aria-label={`${a.name} details`}
                            {...dnd.bind({ id: a.id, from: 'library' }, !busy)}
                            onClick={dnd.click(() => setPicked(a.id))}
                          >
                            <span className="library-icon">
                              <AbilityIcon abilityId={a.id} level={a.level} />
                            </span>
                            <span className="library-text">
                              <span className="library-name">
                                {a.name} <Level a={a} />
                              </span>
                              <span className="library-sub">
                                <Costs a={a} />
                                <span className="library-target">{a.targeting}</span>
                              </span>
                            </span>
                          </button>
                          <button
                            className="library-quick"
                            disabled={busy || full}
                            aria-label={`${slot >= 0 ? 'Unprepare' : 'Prepare'} ${a.name}`}
                            title={
                              slot >= 0
                                ? `In slot ${slot + 1} — click to remove`
                                : full
                                  ? 'Every slot is full'
                                  : 'Prepare'
                            }
                            onClick={() => (slot >= 0 ? unprepare(a.id) : prepare(a.id))}
                          >
                            {slot >= 0 ? slot + 1 : '+'}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        <Detail
          a={shown}
          kind={kind}
          slot={shown ? slots.indexOf(shown.id) : -1}
          canPrepare={preparedCount < MAX_PREPARED_SKILLS}
          busy={busy}
          onPrepare={() => shown && prepare(shown.id)}
          onRemove={() => shown && unprepare(shown.id)}
        />
      </div>

      {tip.hover && !dnd.drag && (
        <Tooltip anchor={tip.hover.rect}>
          <AbilityTooltipBody a={tip.hover.value} />
        </Tooltip>
      )}
      {dnd.drag && (
        <DragGhost x={dnd.drag.x} y={dnd.drag.y}>
          <span className="ghost-skill">
            <AbilityIcon abilityId={dnd.drag.payload.id} />
          </span>
        </DragGhost>
      )}
    </div>
  );
}
