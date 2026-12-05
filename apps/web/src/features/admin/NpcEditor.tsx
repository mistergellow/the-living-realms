import {
  getItemDef,
  mapHexAt,
  PROFESSIONS,
  rankName,
  REGIONS,
  type ProfessionDef,
} from '@realms/game-core';
import {
  GATHERER_ROLES,
  NPC_KINDS,
  type CustomContentDto,
  type NpcDto,
  type NpcInput,
  type NpcKind,
} from '@realms/shared';
import { useMemo, useState } from 'react';
import { FormError } from '../../shared/ui/FormError';
import { npcPortrait } from '../people/npc-art';
import { useNpcPortrait, useNpcs, useSaveNpc } from './api';
import { itemGroups } from './catalog';
import { Num, Select, Text } from './fields';

/*
 * Admin → NPCs (request #180): every NPC of the world, stored in the
 * database. Change a name, move them, change what they sell, upload a
 * portrait. Changes reach the game at once (no deploy).
 */

const KIND_LABEL: Record<NpcKind, string> = {
  shopkeeper: 'Shopkeeper',
  artisan: 'Artisan',
  gatherer: 'Gatherer',
  merchant: 'Wandering merchant',
  caravan: 'Caravan',
};

const CAPITALS = Object.entries(REGIONS)
  .filter(([, r]) => r.capital)
  .map(([key, r]) => ({ key, name: r.capital!.name, hex: r.capital!.hex }));

const CRAFTS = (Object.values(PROFESSIONS) as ProfessionDef[]).filter(
  (p) => p.category === 'crafting',
);

const EMPTY: NpcInput = {
  kind: 'shopkeeper',
  name: '',
  greeting: '',
  active: true,
  capital: CAPITALS[0]?.name ?? null,
  hex: null,
  role: '',
  professionId: null,
  startRank: 1,
  maxRank: 3,
  from: null,
  to: null,
  offers: [],
};

/** Where an NPC is, in a few words (the list). */
function placeOf(n: NpcInput): string {
  if (n.kind === 'shopkeeper' || n.kind === 'artisan') return n.capital ?? '—';
  if (n.kind === 'gatherer') {
    if (!n.hex) return '—';
    const m = mapHexAt(n.hex);
    return m?.capital ?? `${n.hex.q}, ${n.hex.r}`;
  }
  if (n.kind === 'caravan') {
    const name = (k: string | null) =>
      CAPITALS.find((c) => c.key === k)?.name.replace(' Capital', '') ?? '?';
    return `${name(n.from)} ⇄ ${name(n.to)}`;
  }
  return 'Anywhere (moves every few hours)';
}

const strip = ({ id: _id, portrait: _p, ...input }: NpcDto): NpcInput => input;

export function NpcEditor({ custom }: { custom: CustomContentDto | undefined }) {
  const npcs = useNpcs(true);
  const [kind, setKind] = useState<NpcKind | 'all'>('all');
  const [place, setPlace] = useState('all');
  const [search, setSearch] = useState('');
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const list = npcs.data?.npcs ?? [];
  const shown = list.filter(
    (n) =>
      (kind === 'all' || n.kind === kind) &&
      (place === 'all' || placeOf(n).includes(place)) &&
      n.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const picked = list.find((n) => n.id === pickedId) ?? null;
  const start = (id: string | null) => {
    setPickedId(id);
    setFormKey((k) => k + 1);
  };
  return (
    <div className="adm-split">
      <aside className="panel adm-list" data-testid="npc-list">
        <button className="btn btn-primary btn-sm" onClick={() => start(null)}>
          New NPC
        </button>
        <input
          className="adm-filter"
          placeholder="Search by name…"
          value={search}
          aria-label="Search NPCs"
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="adm-filter"
          value={kind}
          aria-label="Kind"
          onChange={(e) => setKind(e.target.value as NpcKind | 'all')}
        >
          <option value="all">Every kind</option>
          {NPC_KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </select>
        <select
          className="adm-filter"
          value={place}
          aria-label="Place"
          onChange={(e) => setPlace(e.target.value)}
        >
          <option value="all">Everywhere</option>
          {CAPITALS.map((c) => (
            <option key={c.key} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <p className="muted adm-note">
          {shown.length} of {list.length} NPCs
        </p>
        <ul>
          {shown.map((n) => (
            <li key={n.id}>
              <button
                className={`adm-pick adm-npc-pick${pickedId === n.id ? ' is-active' : ''}${n.active ? '' : ' is-off'}`}
                onClick={() => start(n.id)}
              >
                <img src={npcPortrait(n.id, n.name, n.role || n.professionId || n.kind)} alt="" />
                <span>
                  <strong>{n.name}</strong>
                  <span className="muted">
                    {KIND_LABEL[n.kind]}
                    {n.kind === 'gatherer' && n.role ? ` · ${n.role}` : ''}
                    {n.kind === 'artisan' && n.professionId ? ` · ${n.professionId}` : ''} ·{' '}
                    {placeOf(n)}
                    {n.active ? '' : ' · off'}
                    {n.portrait ? '' : ' · no portrait'}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="muted adm-note">
          Gatherers in the wilds that are not listed here are made up by the game (anonymous, by
          trade). Place one on a hex to replace them there.
        </p>
      </aside>
      <section className="adm-detail">
        <NpcForm
          key={formKey}
          initial={picked}
          custom={custom}
          onSaved={(n) => setPickedId(n.id)}
        />
      </section>
    </div>
  );
}

function NpcForm(props: {
  initial: NpcDto | null;
  custom: CustomContentDto | undefined;
  onSaved: (n: NpcDto) => void;
}) {
  const save = useSaveNpc();
  const [v, setV] = useState<NpcInput>(props.initial ? strip(props.initial) : EMPTY);
  const [savedId, setSavedId] = useState<string | null>(props.initial?.id ?? null);
  const set = (patch: Partial<NpcInput>) => setV((old) => ({ ...old, ...patch }));
  const groups = useMemo(() => itemGroups(props.custom), [props.custom]);

  const changeKind = (kind: NpcKind) =>
    set({
      kind,
      capital:
        kind === 'shopkeeper' || kind === 'artisan' ? (v.capital ?? CAPITALS[0]!.name) : null,
      hex: kind === 'gatherer' ? (v.hex ?? { ...CAPITALS[0]!.hex }) : null,
      role: kind === 'gatherer' ? v.role || GATHERER_ROLES[0] : '',
      professionId: kind === 'artisan' ? (v.professionId ?? CRAFTS[0]!.id) : null,
      from: kind === 'caravan' ? (v.from ?? CAPITALS[0]!.key) : null,
      to: kind === 'caravan' ? (v.to ?? CAPITALS[1]!.key) : null,
    });

  const offersNote: Record<NpcKind, string | null> = {
    shopkeeper: 'What the general store sells. They also buy used gear (fixed rules).',
    artisan: null,
    gatherer: 'Empty = the usual goods of their trade.',
    merchant: 'Empty = a random choice of rare goods every few hours.',
    caravan: 'Empty = a random choice every trip. What they want to buy stays random.',
  };
  const hexInfo = v.hex ? mapHexAt(v.hex) : null;

  return (
    <div className="panel adm-card stack" data-testid="npc-form">
      <h3 className="panel-title">
        <span>{savedId ? `Edit ${KIND_LABEL[v.kind].toLowerCase()}` : 'New NPC'}</span>
      </h3>
      {savedId && <p className="muted mono adm-note">id: {savedId}</p>}
      {savedId && props.initial && <PortraitBox npc={props.initial} />}
      <div className="adm-grid">
        <Text label="Name" value={v.name} maxLength={48} onChange={(name) => set({ name })} />
        <Text
          label="Greeting (empty = the usual line)"
          value={v.greeting}
          maxLength={240}
          multiline
          onChange={(greeting) => set({ greeting })}
        />
        {!savedId ? (
          <Select label="Kind" value={v.kind} onChange={changeKind}>
            {NPC_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </Select>
        ) : (
          <p className="adm-field">
            <span>Kind</span>
            {KIND_LABEL[v.kind]}
          </p>
        )}
        <label className="adm-field adm-check">
          <input
            type="checkbox"
            checked={v.active}
            onChange={(e) => set({ active: e.target.checked })}
          />
          <span>Active (in the game)</span>
        </label>

        {(v.kind === 'shopkeeper' || v.kind === 'artisan') && (
          <Select label="Capital" value={v.capital ?? ''} onChange={(capital) => set({ capital })}>
            {CAPITALS.map((c) => (
              <option key={c.key} value={c.name}>
                {c.name}
              </option>
            ))}
          </Select>
        )}

        {v.kind === 'artisan' && (
          <>
            <Select
              label="Profession"
              value={v.professionId ?? ''}
              onChange={(professionId) => set({ professionId })}
            >
              {CRAFTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Select
              label="Starts at"
              value={String(v.startRank)}
              onChange={(r) => set({ startRank: Number(r) })}
            >
              {[0, 1, 2, 3].map((r) => (
                <option key={r} value={r}>
                  {rankName(r)}
                </option>
              ))}
            </Select>
            <Select
              label="Grows up to"
              value={String(v.maxRank)}
              onChange={(r) => set({ maxRank: Number(r) })}
            >
              {[0, 1, 2, 3].map((r) => (
                <option key={r} value={r}>
                  {rankName(r)}
                </option>
              ))}
            </Select>
          </>
        )}

        {v.kind === 'gatherer' && (
          <>
            <Select label="Trade" value={v.role} onChange={(role) => set({ role })}>
              {GATHERER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
            <Select
              label="Lives in"
              value={CAPITALS.find((c) => hexInfo?.capital === c.name)?.key ?? 'hex'}
              onChange={(key) => {
                const c = CAPITALS.find((x) => x.key === key);
                if (c) set({ hex: { ...c.hex } });
              }}
            >
              {CAPITALS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.name}
                </option>
              ))}
              <option value="hex">A hex on the map…</option>
            </Select>
            <Num
              label="Hex q"
              value={v.hex?.q ?? 0}
              min={-200}
              max={200}
              onChange={(q) => set({ hex: { q, r: v.hex?.r ?? 0 } })}
            />
            <Num
              label="Hex r"
              value={v.hex?.r ?? 0}
              min={-200}
              max={200}
              onChange={(r) => set({ hex: { q: v.hex?.q ?? 0, r } })}
            />
            <p className="muted adm-note adm-wide">
              {hexInfo
                ? `${hexInfo.capital ?? hexInfo.terrain}${hexInfo.rift ? ' (Rift)' : ''}`
                : 'Not on the map.'}
            </p>
          </>
        )}

        {v.kind === 'caravan' && (
          <>
            <Select label="From" value={v.from ?? ''} onChange={(from) => set({ from })}>
              {CAPITALS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select label="To" value={v.to ?? ''} onChange={(to) => set({ to })}>
              {CAPITALS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.name}
                </option>
              ))}
            </Select>
          </>
        )}
      </div>

      {offersNote[v.kind] !== null && (
        <fieldset className="adm-offers stack">
          <legend>What they sell</legend>
          <p className="muted adm-note">{offersNote[v.kind]}</p>
          <table className="adm-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Price (gold)</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {v.offers.map((o, i) => (
                <tr key={i}>
                  <td>
                    <select
                      value={o.item}
                      aria-label={`Item ${i + 1}`}
                      onChange={(e) =>
                        set({
                          offers: v.offers.map((x, j) =>
                            j === i ? { ...x, item: e.target.value } : x,
                          ),
                        })
                      }
                    >
                      {!getItemDef(o.item) && <option value={o.item}>{o.item} (unknown)</option>}
                      {groups.map((g) => (
                        <optgroup key={g.label} label={g.label}>
                          {g.entries.map((it) => (
                            <option key={it.id} value={it.id}>
                              {it.name}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input
                      type="number"
                      min={1}
                      value={o.price}
                      aria-label={`Price ${i + 1}`}
                      onChange={(e) =>
                        set({
                          offers: v.offers.map((x, j) =>
                            j === i ? { ...x, price: Math.max(1, Number(e.target.value) || 1) } : x,
                          ),
                        })
                      }
                    />
                  </td>
                  <td>
                    <button
                      className="btn btn-ghost btn-sm"
                      aria-label={`Remove ${getItemDef(o.item)?.name ?? o.item}`}
                      onClick={() => set({ offers: v.offers.filter((_, j) => j !== i) })}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() =>
              set({
                offers: [...v.offers, { item: groups[0]?.entries[0]?.id ?? 'bandage', price: 10 }],
              })
            }
          >
            + Add item
          </button>
        </fieldset>
      )}

      <FormError error={save.error} />
      {save.isSuccess && <div className="alert alert-info">Saved — it is in the game now.</div>}
      <button
        className="btn btn-primary"
        disabled={save.isPending || !v.name.trim()}
        onClick={() =>
          save.mutate(
            { id: savedId, input: v },
            {
              onSuccess: (n) => {
                setSavedId(n.id);
                setV(strip(n));
                props.onSaved(n);
              },
            },
          )
        }
      >
        {savedId ? 'Save changes' : 'Create NPC'}
      </button>
      {!savedId && <p className="muted adm-note">Save first, then you can upload a portrait.</p>}
    </div>
  );
}

/** Upload (or remove) the NPC's portrait: square PNG/WebP/JPEG, about 512×512, up to 2 MB. */
function PortraitBox({ npc }: { npc: NpcDto }) {
  const upload = useNpcPortrait();
  const [tooBig, setTooBig] = useState(false);
  const pick = (file: File | undefined) => {
    if (!file) return;
    setTooBig(file.size > 2 * 1024 * 1024);
    if (file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => upload.mutate({ id: npc.id, dataUrl: String(reader.result) });
    reader.readAsDataURL(file);
  };
  return (
    <div className="adm-portrait">
      <img src={npcPortrait(npc.id, npc.name, npc.role || npc.professionId || npc.kind)} alt="" />
      <div className="stack">
        <label className="btn btn-sm btn-primary">
          {npc.portrait ? 'Replace portrait' : 'Upload portrait'}
          <input
            type="file"
            accept="image/png,image/webp,image/jpeg"
            hidden
            aria-label="Portrait file"
            onChange={(e) => pick(e.target.files?.[0])}
          />
        </label>
        {npc.portrait && (
          <button
            className="btn btn-sm btn-ghost"
            disabled={upload.isPending}
            onClick={() => upload.mutate({ id: npc.id, dataUrl: null })}
          >
            Remove portrait
          </button>
        )}
        <span className="muted adm-note">
          {npc.portrait
            ? 'Uploaded portrait.'
            : 'No uploaded portrait: using the repository art or the placeholder.'}{' '}
          Square PNG with a transparent background, about 512×512, up to 2 MB.
        </span>
        {tooBig && <span className="alert alert-error">That file is over 2 MB.</span>}
        <FormError error={upload.error} />
      </div>
    </div>
  );
}
