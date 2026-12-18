import { Page } from '../../shared/ui/Page';
import {
  ATTRIBUTE_NAMES,
  gearGradeMultiplier,
  gradeName,
  gradeRarity,
  JOB_RULES,
  jobSeconds,
  MASTERY_RANK_NAMES,
  MASTERY_RANKS,
  materialSuccessBonus,
  QUALITY_RULES,
  takesGrade,
} from '@realms/game-core';
import { ItemName, ItemText } from '../items/ItemText';
import type {
  ActivityDto,
  ActivityResultDto,
  JobResultDto,
  ProfessionDto,
  ProfessionJobDto,
} from '@realms/shared';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { FormError } from '../../shared/ui/FormError';
import { useActiveCharacter } from '../characters/active-character';
import { useCharacterSheet } from '../characters/api';
import { DefIcon, ItemIcon } from '../items/ItemIcon';
import { GatherPanel } from './GatherPanel';
import { ProfessionIcon } from './ProfessionIcon';
import { LootReveal } from './LootReveal';
import {
  useCancelJob,
  useDismissJob,
  usePerformActivity,
  useProfessions,
  useStartJob,
} from './api';
import './professions.css';
import '../city/city.css';

/** The two sections of the profession screen (spec §19). */
export const PROFESSION_SECTIONS = [
  { category: 'gathering', title: 'Gathering Mastery' },
  { category: 'crafting', title: 'Crafting Mastery' },
] as const;

/** Seconds until an ISO time, refreshed every second. */
function useSecondsUntil(iso: string | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!iso) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [iso]);
  return iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 1000)) : 0;
}

/** "1 attempt", "3 attempts". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const progress = (p: { points: number; pointsToNext: number }) =>
  p.pointsToNext ? Math.min(100, (p.points / p.pointsToNext) * 100) : 100;

/**
 * Professions (request #33, Mastery from request #51): 15 professions in two
 * sections, each with its own Mastery rank (Novice → Grandmaster).
 */
export function ProfessionsPage() {
  const characterId = useActiveCharacter((s) => s.characterId);
  if (!characterId) return <Navigate to="/" replace />;
  return (
    <Page
      title="Professions"
      lead="Gather, craft and mend. Every attempt takes real time and teaches Mastery — pick a craft on the left to see what you can do with it."
      actions={<InspectBox />}
    >
      <ProfessionsPanel characterId={characterId} />
    </Page>
  );
}

/** Look up another player's professional profile by character name. */
function InspectBox() {
  const [name, setName] = useState('');
  const navigate = useNavigate();
  return (
    <form
      className="row prof-inspect"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) navigate(`/professions/inspect/${encodeURIComponent(name.trim())}`);
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Character name"
        aria-label="Character to inspect"
        maxLength={40}
      />
      <button className="btn btn-sm" type="submit" disabled={!name.trim()}>
        Inspect
      </button>
    </form>
  );
}

/** The professions list + detail; also shown in the character sheet's Professions tab. */
export function ProfessionsPanel({ characterId }: { characterId: string }) {
  const list = useProfessions(characterId);
  const [params] = useSearchParams();
  const [selected, setSelected] = useState<string>(params.get('p') ?? 'fishing');
  const profs = list.data?.professions ?? [];
  const current = profs.find((p) => p.id === selected) ?? profs[0];

  return (
    <div className="professions">
      <aside className="panel prof-list" aria-label="Professions">
        {PROFESSION_SECTIONS.map((s) => (
          <section key={s.category} data-testid={`section-${s.category}`}>
            <div className="panel-title">{s.title}</div>
            {profs
              .filter((p) => p.category === s.category)
              .map((p) => (
                <button
                  key={p.id}
                  className="prof-row"
                  data-active={p.id === current?.id}
                  data-testid={`profession-${p.id}`}
                  onClick={() => setSelected(p.id)}
                >
                  <ProfessionIcon id={p.id} category={p.category} size="sm" />
                  <span>{p.name}</span>
                  <span className="prof-level" data-rank={p.rank}>
                    {p.rankName}
                  </span>
                  <span className="prof-xp">
                    <i style={{ width: `${progress(p)}%` }} />
                  </span>
                </button>
              ))}
          </section>
        ))}
      </aside>
      <div className="stack">
        {list.data?.job && <JobBanner job={list.data.job} characterId={characterId} />}
        {current && (
          <ProfessionDetail
            key={current.id}
            p={current}
            characterId={characterId}
            jobRunning={list.data?.job?.status === 'running'}
          />
        )}
      </div>
    </div>
  );
}

/** Six pips on a track, Novice → Grandmaster (compact: pips only, names on hover). */
export function RankLadder({ rank, compact = false }: { rank: number; compact?: boolean }) {
  return (
    <ol className="rank-ladder" data-compact={compact} aria-label="Mastery ranks">
      {MASTERY_RANKS.map((r, i) => (
        <li
          key={r}
          data-reached={i <= rank}
          data-current={i === rank}
          title={MASTERY_RANK_NAMES[r]}
        >
          <span>{MASTERY_RANK_NAMES[r]}</span>
        </li>
      ))}
    </ol>
  );
}

const clock = (s: number) =>
  s >= 3600
    ? `${Math.floor(s / 3600)}h ${Math.round((s % 3600) / 60)}m`
    : s >= 60
      ? `${Math.floor(s / 60)}m ${s % 60}s`
      : `${s}s`;

/** The real-time job (request #56): a countdown, then what it produced. */
export function JobBanner({ job, characterId }: { job: ProfessionJobDto; characterId: string }) {
  const left = useSecondsUntil(job.status === 'running' ? job.finishesAt : null);
  const dismiss = useDismissJob(characterId);
  const cancel = useCancelJob(characterId);
  const r = job.result;
  return (
    <section className="panel prof-job" data-testid="profession-job" data-status={job.status}>
      {job.status === 'running' ? (
        <div className="row" style={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
          <span>
            Working: <strong>{job.activityName}</strong> × {job.count} ({job.professionName}) ·{' '}
            {left > 0 ? `${clock(left)} left` : 'finishing…'}
            {job.materials.length > 0 && (
              <span className="small" data-testid="job-materials">
                {' '}
                · using{' '}
                {job.materials.map((m, k) => (
                  <span key={k}>
                    {k > 0 && ', '}
                    {m.qty} × {m.grade ? `${m.grade} ` : ''}
                    <ItemText text={m.name} />
                  </span>
                ))}
              </span>
            )}
            <span className="muted small">
              {' '}
              · you cannot travel or fight meanwhile; cancel to stop (you keep what you made so far)
            </span>
          </span>
          <span className="spacer" />
          {/* Request #142: stop now, the reward is proportional to the time spent. */}
          <button
            className="btn btn-sm"
            data-testid="cancel-job"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate()}
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className="row" style={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
          <span>
            <strong>Job done:</strong> {r && <ItemText text={r.message} />}
            {r && r.produced.length > 0 && (
              <>
                {' '}
                Got{' '}
                {r.produced.map((o, k) => (
                  <span key={k}>
                    {k > 0 && ', '}
                    {o.qty} × {o.grade ? `${o.grade} ` : ''}
                    {o.itemDefId ? (
                      <ItemName defId={o.itemDefId}>{o.name}</ItemName>
                    ) : (
                      <ItemText text={o.name} />
                    )}
                  </span>
                ))}
                .
              </>
            )}{' '}
            {r && <span className="muted">+{r.pointsGained} Mastery</span>}
          </span>
          <span className="spacer" />
          <button className="btn btn-sm" onClick={() => dismiss.mutate()}>
            OK
          </button>
        </div>
      )}
    </section>
  );
}

/** Several attempts in real time (requests #56, #142). */
function JobControls({
  p,
  a,
  characterId,
  disabled,
  onResult,
}: {
  p: ProfessionDto;
  a: ActivityDto;
  characterId: string;
  disabled: boolean;
  onResult: (r: JobResultDto) => void;
}) {
  const [count, setCount] = useState(5);
  const start = useStartJob(characterId);
  const n = Math.max(1, Math.min(JOB_RULES.maxCount, Math.floor(count) || 1));
  const seconds = jobSeconds(p.category, a, n);
  // Request #149: the quality of each material; null = the cheapest that works.
  const [chosen, setChosen] = useState<Array<number | null>>(() => a.inputs.map(() => null));
  // A chosen quality you no longer have enough of falls back to the cheapest.
  const grades = a.inputs.map((i, k) => {
    const want = chosen[k] ?? null;
    const ok = want !== null && (i.grades.find((g) => g.grade === want)?.have ?? 0) >= i.qty * n;
    return ok ? want : cheapestGrade(i, i.qty * n);
  });
  const short = grades.some((g) => g === null);
  // Request #142: activities only take real time (no AP).
  const go = () =>
    start.mutate(
      { professionId: p.id, activityId: a.id, mode: 'time', count: n, grades },
      { onSuccess: (res) => res.result && onResult(res.result) },
    );
  return (
    <div className="job-controls-wrap">
      {a.inputs.length > 0 && (
        <MaterialPicker
          a={a}
          n={n}
          grades={grades}
          onPick={(k, g) => setChosen((c) => c.map((x, j) => (j === k ? g : x)))}
        />
      )}
      <div className="job-controls" data-testid={`job-${a.id}`}>
        <label className="small muted">
          Attempts{' '}
          <input
            type="number"
            min={1}
            max={JOB_RULES.maxCount}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            aria-label={`Attempts of ${a.name}`}
          />
        </label>
        <button
          className="btn btn-sm btn-primary"
          disabled={disabled || short || start.isPending}
          onClick={go}
          title="It takes real time; you cannot travel or fight until it ends (or you cancel)"
        >
          Start · {clock(seconds)}
          {(a.fee ?? 0) > 0 && ` · ${(a.fee ?? 0) * n} gold`}
        </button>
        <FormError error={start.error} />
      </div>
    </div>
  );
}

type RecipeInput = ActivityDto['inputs'][number];

/** Request #149: the poorest quality the recipe accepts that you have enough of (null = none). */
function cheapestGrade(i: RecipeInput, need: number): number | null {
  for (const g of [...i.grades].sort((x, y) => x.grade - y.grade))
    if (g.grade >= i.minGrade && g.have >= need) return g.grade;
  return null;
}

/**
 * Request #149: which quality of each material goes in — every quality you
 * have as a chip (too poor ones locked), the cheapest that works picked, and
 * a clear warning when you spend better materials than the recipe needs.
 */
function MaterialPicker({
  a,
  n,
  grades,
  onPick,
}: {
  a: ActivityDto;
  n: number;
  grades: Array<number | null>;
  onPick: (k: number, grade: number) => void;
}) {
  const result = grades.some((g) => g === null) ? null : Math.min(...grades.map((g) => g ?? 1));
  const min = a.inputs[0]?.minGrade ?? 0;
  const chance = Math.min(95, a.chance + (result === null ? 0 : materialSuccessBonus(result, min)));
  const out = a.outputs[0];
  const kind = out ? takesGrade(out.itemDefId) : null;
  const wasted = a.inputs
    .map((i, k) => ({ i, g: grades[k], cheap: cheapestGrade(i, i.qty * n) }))
    .filter((x) => x.g !== null && x.cheap !== null && x.g! > x.cheap!);
  return (
    <div className="mats" data-testid={`materials-${a.id}`}>
      {a.inputs.map((i, k) => {
        const need = i.qty * n;
        const cheap = cheapestGrade(i, need);
        return (
          <div key={i.itemDefId} className="mat-row">
            <span className="mat-name">
              <DefIcon defId={i.itemDefId} />
              <span>
                <strong>
                  {need} × {i.name}
                </strong>
                {i.minGradeName && <span className="mat-min">{i.minGradeName}</span>}
              </span>
            </span>
            <span className="mat-grades" role="radiogroup" aria-label={`Quality of ${i.name}`}>
              {i.grades.length === 0 && <span className="muted small">You have none.</span>}
              {i.grades.map((g) => {
                const tooPoor = g.grade < i.minGrade;
                const notEnough = g.have < need;
                const selected = grades[k] === g.grade;
                return (
                  <button
                    key={g.grade}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className="mat-grade"
                    data-rarity={gradeRarity(g.grade)}
                    data-state={
                      tooPoor
                        ? 'too-poor'
                        : notEnough
                          ? 'short'
                          : cheap !== null && g.grade > cheap
                            ? 'better'
                            : 'right'
                    }
                    disabled={tooPoor || notEnough}
                    title={
                      tooPoor
                        ? `Too poor: this recipe needs ${i.minGradeName}`
                        : notEnough
                          ? `You have ${g.have}, it needs ${need}`
                          : cheap !== null && g.grade > cheap
                            ? 'Better than needed: it works, but it is not worth it'
                            : 'The right quality for this'
                    }
                    onClick={() => onPick(k, g.grade)}
                  >
                    <span className="mat-grade-name">{g.name}</span>
                    <span className="mat-grade-have">
                      {g.have}
                      {g.inStorage > 0 && (
                        <span className="mat-store" title={`${g.inStorage} in this city's storage`}>
                          {' '}
                          ({g.inStorage} stored)
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </span>
          </div>
        );
      })}
      <p className="mat-result" data-testid={`material-result-${a.id}`}>
        {result === null ? (
          <span className="field-error">Not enough materials of one quality for {n} attempts.</span>
        ) : (
          <>
            Makes{' '}
            <strong data-rarity={gradeRarity(result)} className="rarity-text">
              {kind ? `${gradeName(result)} ` : ''}
              {out?.name ?? 'it'}
            </strong>
            {kind === 'gear' && (
              <span className="muted">
                {' '}
                · numbers {gearGradeMultiplier(result) >= 1 ? '+' : ''}
                {Math.round((gearGradeMultiplier(result) - 1) * 100)}% ·{' '}
                {QUALITY_RULES.effectsByGrade[result] ?? 0} bonus effects
              </span>
            )}
            <span className="muted"> · {chance}% success</span>
          </>
        )}
      </p>
      {wasted.length > 0 && (
        <p className="mat-warn" data-testid={`material-warning-${a.id}`}>
          ⚠ Better than needed:{' '}
          {wasted
            .map((w) => `${gradeName(w.g!)} ${w.i.name} where ${gradeName(w.cheap!)} is enough`)
            .join('; ')}
          . It works, but it is not worth it.
        </p>
      )}
    </div>
  );
}

function ProfessionDetail({
  p,
  characterId,
  jobRunning,
}: {
  p: ProfessionDto;
  characterId: string;
  jobRunning: boolean;
}) {
  const [jobResult, setJobResult] = useState<JobResultDto | null>(null);
  const perform = usePerformActivity(characterId);
  const sheet = useCharacterSheet(characterId);
  const busy = useSecondsUntil(p.readyAt);
  const [result, setResult] = useState<ActivityResultDto | null>(null);
  const [target, setTarget] = useState<string>('');
  const [pick, setPick] = useState<string>('');
  const gear = sheet.data
    ? [
        ...Object.values(sheet.data.equipment).filter((i): i is NonNullable<typeof i> => !!i),
        ...sheet.data.inventory,
      ].filter((i) => i.slots.length > 0 && i.quality < 100)
    : []; // Request #160: only what needs mending (not at full quality).
  const unlocked = p.activities.filter((a) => !a.locked);
  const locked = p.activities.filter((a) => a.locked);
  const rate = p.stats.attempts ? Math.round((p.stats.successes / p.stats.attempts) * 100) : 0;

  const run = (a: ActivityDto) =>
    perform.mutate(
      { professionId: p.id, activityId: a.id, targetItemId: a.effect ? target : undefined },
      { onSuccess: setResult },
    );

  return (
    <section className="panel stack prof-detail" data-testid="profession-detail">
      <header className="stack" style={{ gap: '0.35rem' }}>
        <div className="prof-head">
          <ProfessionIcon id={p.id} category={p.category} size="lg" />
          <div>
            <h2>
              {p.name} <span className="muted">· {p.title}</span>
            </h2>
            <p className="muted" style={{ margin: 0 }}>
              {p.description}
            </p>
          </div>
        </div>
        <RankLadder rank={p.rank} />
        <p style={{ margin: 0 }} data-testid="profession-level">
          <strong>{p.rankName}</strong>
          {p.pointsToNext
            ? ` · ${p.points}/${p.pointsToNext} Mastery to ${MASTERY_RANK_NAMES[MASTERY_RANKS[p.rank + 1]!]}`
            : ' · mastered'}
          {busy > 0 && <span className="muted"> · busy for {busy}s</span>}
        </p>
        <div className="prof-bar">
          <i style={{ width: `${progress(p)}%` }} />
        </div>
        {p.terrains && (
          <p
            className={p.availableHere ? 'muted' : 'field-error'}
            style={{ margin: 0 }}
            data-testid="profession-terrain"
          >
            Needs: {p.terrains.join(' or ')}
            {p.availableHere ? ' · you are on one' : ' · travel to one on the world map'}
          </p>
        )}
      </header>

      <div className="prof-facts">
        {p.tool && (
          <div data-testid="profession-tool" data-ok={!!p.tool.best}>
            <span className="muted small">Tool</span>
            <strong>
              {p.tool.best
                ? `${p.tool.best.name} (tier ${p.tool.best.tier})`
                : `No ${p.tool.name} in your bag`}
            </strong>
          </div>
        )}
        <div title="Only BASE attributes count. They help a little; Mastery matters most.">
          <span className="muted small">Helped by</span>
          <strong data-testid="profession-attributes">
            {p.attributes.map((a) => ATTRIBUTE_NAMES[a.attribute]).join(', ')} · +{p.attributeBonus}
            %
          </strong>
        </div>
        <div>
          <span className="muted small">Statistics</span>
          <strong data-testid="profession-stats">
            {plural(p.stats.attempts, 'attempt')} · {rate}% success · {p.stats.itemsMade} made
          </strong>
        </div>
        <div>
          <span className="muted small">
            {p.category === 'gathering' ? 'Resources' : 'Works with'}
          </span>
          <strong>{p.resources.map((r) => r.name).join(', ') || '—'}</strong>
        </div>
      </div>

      <FormError error={perform.error} />
      {jobResult && <LootReveal result={jobResult} />}
      {result && (
        <div className="prof-result" data-success={result.success} data-testid="activity-result">
          <strong>{result.message}</strong>{' '}
          <span className="muted">
            ({result.chance}% chance · +{result.pointsGained} Mastery)
          </span>
          {result.apSpent > 0 && <span className="muted"> · −{result.apSpent} AP</span>}
          {result.produced.length > 0 && (
            <div>
              Got:{' '}
              {result.produced
                .map((o) => `${o.qty} × ${o.grade ? `${o.grade} ` : ''}${o.name}`)
                .join(', ')}
            </div>
          )}
          {result.consumed.length > 0 && (
            <div className="muted">
              Used: {result.consumed.map((o) => `${o.qty} × ${o.name}`).join(', ')}
            </div>
          )}
        </div>
      )}

      {p.category === 'gathering' ? (
        <GatherPanel p={p} characterId={characterId} jobRunning={jobRunning} />
      ) : (
        <>
          {/* Request #158: crafting happens at a station — the city's (paid) or yours at home. */}
          {p.station && (
            <div
              className="craft-station"
              data-where={p.station.where ?? 'none'}
              data-testid="station"
            >
              <DefIcon defId={p.station.defId} />
              <span>
                {p.station.where === 'home' ? (
                  <>
                    <strong>Your {p.station.name}</strong> at home in {p.station.capital}: free.
                  </>
                ) : p.station.where === 'city' ? (
                  <>
                    <strong>
                      {p.station.capital}&apos;s {p.station.name}
                    </strong>
                    : you pay gold per attempt. With your own <ItemName defId={p.station.defId} />{' '}
                    placed in your house here, it is free.
                  </>
                ) : (
                  <>
                    <strong>No {p.station.name} here.</strong> Crafting needs one: use a
                    capital&apos;s (gold per attempt) or your own at home.
                  </>
                )}
              </span>
            </div>
          )}
          {/* Request #117: recipes as icons; tap one to see what it takes. */}
          <div className="recipe-grid" role="listbox" aria-label="Recipes">
            {p.activities.map((a) => (
              <button
                key={a.id}
                type="button"
                role="option"
                className="recipe-tile"
                aria-label={a.name}
                aria-selected={pick === a.id}
                data-locked={a.locked || undefined}
                data-short={!a.locked && a.inputs.some((i) => i.have < i.qty) ? true : undefined}
                title={a.locked ? `${a.name} — unlocks at ${a.rankName}` : a.name}
                onClick={() => setPick(pick === a.id ? '' : a.id)}
              >
                {a.outputs[0] ? (
                  <DefIcon defId={a.outputs[0].itemDefId} />
                ) : (
                  <span className="recipe-glyph">⚒</span>
                )}
                {a.locked && <span className="recipe-lock">🔒</span>}
                {(a.outputs[0]?.max ?? 1) > 1 && <b className="npc-qty">×{a.outputs[0]!.max}</b>}
              </button>
            ))}
          </div>
          {locked.length > 0 && (
            <p className="muted small" data-testid="locked-recipes" style={{ margin: 0 }}>
              🔒{' '}
              {locked.map((a, k) => (
                <span key={a.id}>
                  {k > 0 && ' · '}
                  {a.outputs[0] && <ItemName defId={a.outputs[0].itemDefId}>{a.name}</ItemName>}
                  {!a.outputs[0] && a.name} (unlocks at {a.rankName})
                </span>
              ))}
            </p>
          )}
          {(() => {
            const a = unlocked.find((x) => x.id === pick) ?? (pick ? undefined : unlocked[0]);
            if (!a) return null;
            const missing = a.inputs.some((i) => i.have < i.qty);
            const needsTarget = !!a.effect && !target;
            // Request #64: say why a recipe cannot be done right now.
            const blocked = !p.availableHere
              ? `Travel to a ${p.terrains?.join(' or ').toLowerCase()} hex first.`
              : a.fee === null && p.station
                ? `Crafting needs a ${p.station.name}: go to a capital or your house.`
                : p.tool && !p.tool.best
                  ? `You need a ${p.tool.name} in your bag.`
                  : missing
                    ? 'You are missing materials.'
                    : jobRunning
                      ? 'A job is running.'
                      : null;
            return (
              <article className="activity recipe-detail" data-testid={`activity-${a.id}`}>
                <header className="recipe-head">
                  <span className="recipe-big">
                    {a.outputs[0] ? <DefIcon defId={a.outputs[0].itemDefId} /> : '⚒'}
                  </span>
                  <span>
                    <h3>{a.name}</h3>
                    <span className="muted small">{a.description}</span>
                  </span>
                </header>
                <div className="recipe-row">
                  {a.inputs.map((i) => (
                    <span
                      key={i.itemDefId}
                      className="npc-input"
                      data-missing={i.have < i.qty}
                      title={`${i.name}: you have ${i.have}`}
                    >
                      <DefIcon defId={i.itemDefId} />
                      <b>
                        {i.have}/{i.qty}
                      </b>
                    </span>
                  ))}
                  {a.inputs.length > 0 && a.outputs.length > 0 && (
                    <span className="recipe-arrow">→</span>
                  )}
                  {a.outputs.map((o) => (
                    <span key={o.itemDefId} className="npc-input" title={o.name}>
                      <DefIcon defId={o.itemDefId} />
                      <b>{o.min === o.max ? o.min : `${o.min}–${o.max}`}</b>
                    </span>
                  ))}
                  <span className="tip-chips">
                    <span className="tip-chip">{a.chance}% success</span>
                    <span className="tip-chip">
                      {a.points > 0 ? `+${a.points} Mastery` : 'teaches nothing more'}
                    </span>
                  </span>
                </div>
                {blocked && (
                  <p className="small field-error" data-testid={`blocked-${a.id}`}>
                    {blocked}
                  </p>
                )}
                {a.effect && (
                  // Request #160: pick what to mend from its picture and its wear.
                  <div className="repair-pick" role="radiogroup" aria-label={`Item to ${a.effect}`}>
                    {gear.length === 0 && (
                      <p className="muted small" style={{ margin: 0 }}>
                        Nothing to repair: all your gear is at full quality.
                      </p>
                    )}
                    {gear.map((i) => (
                      <button
                        key={i.id}
                        type="button"
                        role="radio"
                        aria-checked={target === i.id}
                        aria-label={`${i.name}, quality ${i.quality}`}
                        className="repair-item"
                        data-rarity={i.rarity}
                        data-broken={i.broken || undefined}
                        onClick={() => setTarget(target === i.id ? '' : i.id)}
                      >
                        <span className="repair-icon">
                          <ItemIcon item={i} />
                        </span>
                        <span className="repair-text">
                          <strong className="rarity-text">{i.name}</strong>
                          <span className="repair-bar">
                            <i style={{ width: `${i.quality}%` }} />
                          </span>
                          <span className="small">
                            {i.broken ? 'Broken · ' : ''}
                            {i.quality}/100
                            {i.equippedSlot ? ' · equipped' : ''}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="recipe-actions">
                  {/* Request #142: making things takes real time (JobControls); only repairs are instant. */}
                  {a.effect && (
                    <button
                      className="btn btn-primary"
                      disabled={
                        !p.availableHere ||
                        (!!p.tool && !p.tool.best) ||
                        missing ||
                        needsTarget ||
                        busy > 0 ||
                        jobRunning ||
                        a.fee === null ||
                        perform.isPending
                      }
                      onClick={() => run(a)}
                    >
                      {a.name}
                    </button>
                  )}
                  {!a.effect && (
                    <JobControls
                      key={a.id}
                      p={p}
                      a={a}
                      characterId={characterId}
                      disabled={
                        !p.availableHere ||
                        (!!p.tool && !p.tool.best) ||
                        missing ||
                        jobRunning ||
                        a.fee === null
                      }
                      onResult={setJobResult}
                    />
                  )}
                </div>
              </article>
            );
          })()}
        </>
      )}

      {p.history.length > 0 && (
        <p className="muted small" data-testid="profession-history" style={{ margin: 0 }}>
          Ranks reached:{' '}
          {p.history
            .map((h) => `${h.rankName} (${new Date(h.at).toLocaleDateString()})`)
            .join(' · ')}
        </p>
      )}
    </section>
  );
}
