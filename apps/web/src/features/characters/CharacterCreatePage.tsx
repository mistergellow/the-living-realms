import {
  ATTRIBUTE_RULES,
  BASE_ATTRIBUTES,
  STAT_HELP,
  CHARACTER_NAME_MAX,
  CHARACTER_NAME_MIN,
  computeStats,
  describeEffects,
  getAbility,
  getItemDef,
  REGIONS,
  STARTER_KITS,
  validateCharacterName,
  type OwnedItem,
} from '@realms/game-core';
import {
  ATTRIBUTE_KEYS,
  DEFAULT_APPEARANCE,
  type Attributes,
  NATION_IDS,
  type AppearanceV2,
  type NationId,
  type StarterKitId,
} from '@realms/shared';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { fieldErrors } from '../../lib/api';
import { Field } from '../../shared/ui/Field';
import { FormError } from '../../shared/ui/FormError';
import { useActiveCharacter } from './active-character';
import { useCreateCharacter } from './api';
import { CharacterAvatar } from '../avatar/CharacterAvatar';
import { weaponArtFor } from '../avatar/weapon-art';
import { Icon } from '../../shared/ui/Icon';
import { Screen } from '../../shared/ui/Screen';
import { cssColor, REGION_COLORS } from '../world/region-colors';
import { AttributeBoard, useStatTips } from './AttributeBoard';

/** What each kit fights with: the weapon's abilities plus any starting spell. */
function kitAbilities(kit: (typeof STARTER_KITS)[number]) {
  const ids = [...(getItemDef(kit.weapon)?.abilities ?? []), ...kit.skills];
  return ids.flatMap((id) => {
    const a = getAbility(id);
    return a ? [a] : [];
  });
}

/**
 * Request #169: a starting spread for a kit — the attributes its abilities
 * scale with first, the rest into Endurance. Only a shortcut; any spread works.
 */
export function suggestedAttributes(kit: (typeof STARTER_KITS)[number]): Attributes {
  const weight: Record<string, number> = {};
  for (const a of kitAbilities(kit))
    for (const [k, w] of Object.entries(a.scaling ?? {})) weight[k] = (weight[k] ?? 0) + (w ?? 0);
  const order = ATTRIBUTE_KEYS.filter((k) => (weight[k] ?? 0) > 0 && k !== 'endurance').sort(
    (a, b) => (weight[b] ?? 0) - (weight[a] ?? 0),
  );
  const out = { ...BASE_ATTRIBUTES };
  let left: number = ATTRIBUTE_RULES.creationPoints;
  const room = ATTRIBUTE_RULES.creationMax - ATTRIBUTE_RULES.base;
  for (const [i, k] of order.slice(0, 2).entries()) {
    const n = Math.min(left, i === 0 ? room : 4);
    out[k] += n;
    left -= n;
  }
  const e = Math.min(left, room);
  out.endurance += e;
  left -= e;
  for (const k of ATTRIBUTE_KEYS) {
    const n = Math.min(left, ATTRIBUTE_RULES.creationMax - out[k]);
    out[k] += n;
    left -= n;
  }
  return out;
}

/**
 * Character creation (request #43, shorter): name, nation of origin (you start
 * in its capital), a starting kit and the look. Request #169: and the
 * attribute points — all of them, knowing what each one gives.
 */
export function CharacterCreatePage() {
  const [name, setName] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  // Request #72: one base hero for everyone for now; the look stays in the data.
  const [appearance] = useState<AppearanceV2>(DEFAULT_APPEARANCE);
  const [nation, setNation] = useState<NationId | null>(null);
  const [kitId, setKitId] = useState<StarterKitId>('sword');
  const kit = STARTER_KITS.find((k) => k.id === kitId)!;
  const [attributes, setAttributes] = useState<Attributes>(BASE_ATTRIBUTES);
  const spent = ATTRIBUTE_KEYS.reduce((n, k) => n + attributes[k] - BASE_ATTRIBUTES[k], 0);
  const left = ATTRIBUTE_RULES.creationPoints - spent;
  const create = useCreateCharacter();
  const select = useActiveCharacter((s) => s.select);
  const navigate = useNavigate();

  const owned: OwnedItem[] = [
    { id: 'w', defId: kit.weapon, quality: 100, equippedSlot: 'mainHand' },
    { id: 't', defId: 'padded_tunic', quality: 100, equippedSlot: 'body' },
  ];
  const preview = computeStats(attributes, owned).stats;
  const statTips = useStatTips();

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const v = validateCharacterName(name);
    const next = {
      name: v.ok ? undefined : v.reason,
      nation: nation ? undefined : 'Choose the nation you come from.',
    };
    setErrors(next);
    if (!v.ok || !nation || left !== 0) return;
    create.mutate(
      { name: v.name, appearance, nation, starterKit: kitId, attributes },
      {
        onSuccess: (c) => {
          select(c.id);
          navigate('/home');
        },
        onError: (err) => setErrors(fieldErrors(err)),
      },
    );
  };

  return (
    <Screen>
      <header className="topbar">
        <Link className="btn btn-ghost btn-sm" to="/characters">
          <Icon name="back" />
          Back
        </Link>
        <h1>Create a character</h1>
        <span className="spacer" />
        <span className="logo">The Living Realms</span>
      </header>
      <form
        onSubmit={onSubmit}
        noValidate
        style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
      >
        <div className="create-layout">
          <div className="create-col left">
            <FormError error={create.error} />
            <section className="panel">
              <Field
                label="Name"
                value={name}
                maxLength={CHARACTER_NAME_MAX + 10}
                autoComplete="off"
                error={errors.name}
                hint={`${CHARACTER_NAME_MIN}–${CHARACTER_NAME_MAX} letters. Must be unique.`}
                onChange={(e) => setName(e.target.value)}
              />
            </section>
            <section className="panel">
              <fieldset className="field">
                <legend className="legend">Nation of origin — you start in its capital</legend>
                <div className="choice-grid" data-testid="nations">
                  {NATION_IDS.map((id) => {
                    const r = REGIONS[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        className="choice-card"
                        aria-pressed={nation === id}
                        onClick={() => setNation(id)}
                        style={{ ['--swatch' as string]: cssColor(REGION_COLORS[id]) }}
                      >
                        <strong>{r.name}</strong>
                        <span className="field-hint">Capital: {r.capital!.name}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.nation && <p className="field-error">{errors.nation}</p>}
              </fieldset>
            </section>
            <section className="panel create-kits">
              <fieldset className="field">
                <legend className="legend">Start with</legend>
                <div className="choice-grid" data-testid="starter-kits">
                  {STARTER_KITS.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      className="choice-card"
                      aria-pressed={kitId === k.id}
                      onClick={() => setKitId(k.id)}
                    >
                      <strong>{k.name}</strong>
                      <span className="field-hint">
                        {kitAbilities(k)
                          .map((a) => `${a.name} (${describeEffects(a).join(', ')})`)
                          .join(' · ')}
                      </span>
                    </button>
                  ))}
                </div>
              </fieldset>
            </section>
          </div>

          <aside className="preview" aria-label="Preview">
            <div className="pedestal">
              <CharacterAvatar
                appearance={appearance}
                weapon={weaponArtFor(kit.weapon)}
                offhand={null}
                size={320}
                title="Preview"
              />
            </div>
            <span className="hero-name">{name.trim() || 'Unnamed'}</span>
            <span className="gold">
              {getItemDef(kit.weapon)?.name}
              {kit.skills.length
                ? ` + ${kit.skills.map((id) => getAbility(id)?.name).join(', ')}`
                : ''}
            </span>
            <dl className="stat-list create-stats">
              {(
                [
                  ['maxHp', preview.maxHp, 'preview-hp'],
                  ['maxMana', preview.maxMana],
                  ['initiative', preview.initiative],
                  ['critChance', `${preview.critChance}%`],
                  ['focusPerRound', preview.focusPerRound],
                  ['magicResist', preview.magicResist],
                ] as const
              ).map(([k, v, testId]) => (
                <div key={k} tabIndex={0} {...statTips.props(k, v)}>
                  <dt>{STAT_HELP[k].name}</dt>
                  <dd key={String(v)} data-testid={testId}>
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
            {statTips.node}
          </aside>

          <div className="create-col right">
            <section className="panel create-attrs" data-testid="create-attributes">
              <AttributeBoard
                title="Attributes"
                value={attributes}
                pick={{
                  floor: BASE_ATTRIBUTES,
                  points: ATTRIBUTE_RULES.creationPoints,
                  onChange: setAttributes,
                }}
                actions={
                  <>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => setAttributes(suggestedAttributes(kit))}
                    >
                      Suggested for {kit.name}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      disabled={spent === 0}
                      onClick={() => setAttributes(BASE_ATTRIBUTES)}
                    >
                      Clear
                    </button>
                  </>
                }
              />
              <p className="create-attr-note">
                Every attribute starts at {ATTRIBUTE_RULES.base}; points raise it up to{' '}
                {ATTRIBUTE_RULES.creationMax}. There are no levels: gear adds more later. Hover an
                attribute for everything it does.
              </p>
            </section>
          </div>
        </div>
        <footer className="create-footer">
          <span className="muted" style={{ fontSize: '0.85rem' }} data-testid="create-hint">
            {left > 0
              ? `Spend your ${left} remaining attribute point${left === 1 ? '' : 's'} to begin.`
              : 'All points spent. Choose well: there are no levels, gear adds more later.'}
          </span>
          <span className="spacer" />
          <button
            className="btn btn-primary btn-lg"
            type="submit"
            disabled={create.isPending || left !== 0}
          >
            {create.isPending ? 'Creating…' : 'Create and enter the world'}
          </button>
        </footer>
      </form>
    </Screen>
  );
}
