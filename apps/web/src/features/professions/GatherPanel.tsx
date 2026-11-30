import { JOB_RULES, jobSeconds } from '@realms/game-core';
import { ItemName } from '../items/ItemText';
import type { ActivityDto, JobResultDto, ProfessionDto } from '@realms/shared';
import { useState } from 'react';
import { FormError } from '../../shared/ui/FormError';
import { Icon } from '../../shared/ui/Icon';
import { DefIcon } from '../characters/sheet/ItemIcon';
import { useStartJob } from './api';
import { LootReveal } from './LootReveal';

export const clock = (s: number) =>
  s >= 3600
    ? `${Math.floor(s / 3600)}h ${Math.round((s % 3600) / 60)}m`
    : s >= 60
      ? `${Math.floor(s / 60)}m ${s % 60}s`
      : `${s}s`;

const qtyText = (o: { min: number; max: number }) =>
  o.min === o.max ? `${o.min}` : `${o.min}–${o.max}`;

const pct = (n: number) => (n >= 10 || Number.isInteger(n) ? Math.round(n) : n.toFixed(1));

/** Why the action cannot be done right now (request #64), or null. */
function blockedReason(p: ProfessionDto, jobRunning: boolean): string | null {
  if (!p.availableHere)
    return `Travel to a ${p.terrains?.join(' or ').toLowerCase()} hex to ${p.name.toLowerCase()}.`;
  if (p.node && p.node.amount < 1) return 'This spot is exhausted for now. Try another hex.';
  if (p.tool && !p.tool.best) return `You need a ${p.tool.name} in your bag.`;
  if (jobRunning) return 'You are busy with a job.';
  return null;
}

/**
 * Request #81: a gathering profession as ONE action. Shows what the hex can
 * give (icons, % per attempt), the hot zone of the day (request #82), and a
 * slider to choose how long to work — always real time (request #142).
 */
export function GatherPanel({
  p,
  characterId,
  jobRunning,
}: {
  p: ProfessionDto;
  characterId: string;
  jobRunning: boolean;
}) {
  const a = p.activities[0];
  if (!a?.drops) return null;
  return <GatherBody p={p} a={a} characterId={characterId} jobRunning={jobRunning} />;
}

function GatherBody({
  p,
  a,
  characterId,
  jobRunning,
}: {
  p: ProfessionDto;
  a: ActivityDto;
  characterId: string;
  jobRunning: boolean;
}) {
  const [count, setCount] = useState(5);
  const [result, setResult] = useState<JobResultDto | null>(null);
  const start = useStartJob(characterId);
  const drops = a.drops ?? [];
  const blocked = blockedReason(p, jobRunning);
  const maxCount = Math.max(
    1,
    Math.min(JOB_RULES.maxCount, p.node ? Math.max(1, p.node.amount) : JOB_RULES.maxCount),
  );
  const n = Math.max(1, Math.min(maxCount, count));
  const seconds = jobSeconds('gathering', a, n);
  const go = (mode: 'time') => {
    setResult(null);
    start.mutate(
      { professionId: p.id, activityId: a.id, mode, count: n },
      { onSuccess: (res) => res.result && setResult(res.result) },
    );
  };

  // Expected haul for the chosen attempts (average quantities).
  const expected = drops
    .filter((d) => d.chance > 0)
    .flatMap((d) =>
      d.items.map((i) => ({
        id: i.itemDefId,
        name: i.name,
        qty: (n * d.chance * (i.min + i.max)) / 200,
      })),
    );

  return (
    <section
      className="gather"
      data-testid={`gather-${p.id}`}
      data-boom={!!p.site?.boom}
      data-motherlode={!!p.site?.motherlode}
    >
      <header className="gather-head">
        <div>
          <h3>{p.name}</h3>
          <span className="gather-rank">
            {p.rankName} {p.title}
            {p.pointsToNext > 0 && (
              <span className="gather-xp" title={`${p.points}/${p.pointsToNext} Mastery`}>
                <i style={{ width: `${(p.points / p.pointsToNext) * 100}%` }} />
              </span>
            )}
          </span>
        </div>
        <div className="gather-tags">
          {p.site?.motherlode && (
            <span className="gather-tag" data-kind="motherlode" data-testid="tag-motherlode">
              Motherlode
            </span>
          )}
          {p.site?.boom && (
            <span
              className="gather-tag"
              data-kind="boom"
              title={`${p.name} is booming in ${p.site.boomRegion} today`}
            >
              Boom today
            </span>
          )}
          {p.site?.deposit && (
            <span className="gather-tag" data-kind="deposit" title="A vein: rare finds live here">
              Deposit
            </span>
          )}
          {p.node && (
            <span
              className="gather-tag"
              data-testid="profession-node"
              data-empty={p.node.amount < 1}
              title={
                p.node.readyAt
                  ? `Exhausted, regrows at ${new Date(p.node.readyAt).toLocaleTimeString()}`
                  : 'Each find takes one; it regrows over time'
              }
            >
              {p.node.richness} spot, {p.node.amount}/{p.node.max} left
            </span>
          )}
        </div>
      </header>

      <ul className="loot-grid" aria-label={`What ${a.name.toLowerCase()} can give here`}>
        {drops.map((d, i) => {
          const off = d.locked || d.needsDeposit;
          const it = d.items[0]!;
          return (
            <li
              key={i}
              className="loot"
              data-off={off}
              data-deposit={d.deposit}
              data-testid={`drop-${it.itemDefId}`}
              title={
                d.locked
                  ? `Unlocks at ${d.rankName}`
                  : d.needsDeposit
                    ? 'Only found on a deposit hex'
                    : `${pct(d.chance)}% per attempt`
              }
            >
              <span className="loot-art">
                {d.items.map((x) => (
                  <DefIcon key={x.itemDefId} defId={x.itemDefId} />
                ))}
                <span className="loot-chance">
                  {off ? <Icon name="lock" /> : `${pct(d.chance)}%`}
                </span>
              </span>
              <span className="loot-name">
                {d.items.map((x) => `${qtyText(x)} ${x.name}`).join(' + ')}
              </span>
              <span className="loot-note">
                {d.locked
                  ? d.rankName
                  : d.needsDeposit
                    ? 'Deposit only'
                    : d.deposit
                      ? 'Rare find'
                      : ' '}
              </span>
            </li>
          );
        })}
        <li className="loot is-nothing" title="An attempt that finds nothing">
          <span className="loot-art">
            <span className="loot-empty" aria-hidden />
            <span className="loot-chance">{pct(a.nothingChance ?? 0)}%</span>
          </span>
          <span className="loot-name">Nothing</span>
          <span className="loot-note"> </span>
        </li>
      </ul>

      <div className="gather-work">
        <label className="gather-slider">
          <span>
            Attempts <strong data-testid={`attempts-${p.id}`}>{n}</strong>
          </span>
          <input
            type="range"
            min={1}
            max={maxCount}
            value={n}
            onChange={(e) => setCount(Number(e.target.value))}
            aria-label={`Attempts of ${a.name}`}
          />
        </label>
        <p className="gather-expect small muted">
          {expected.length ? (
            <>
              Expected:{' '}
              {expected.map((e, k) => (
                <span key={e.id}>
                  {k > 0 && ', '}~{e.qty >= 10 ? Math.round(e.qty) : e.qty.toFixed(1)}{' '}
                  <ItemName defId={e.id}>{e.name}</ItemName>
                </span>
              ))}
            </>
          ) : (
            'Nothing to find here yet.'
          )}
          {a.points > 0 ? ` · up to +${a.points * n} Mastery` : ''}
        </p>
        <div className="gather-buttons">
          <button
            className="btn btn-primary"
            disabled={!!blocked || start.isPending}
            onClick={() => go('time')}
            title="It takes real time; you cannot leave this hex until it ends (or you cancel)"
            data-testid={`gather-time-${p.id}`}
          >
            {a.name} · {clock(seconds)}
          </button>
        </div>
        {blocked && (
          <p className="small field-error" data-testid={`blocked-${a.id}`}>
            {blocked}
          </p>
        )}
        <FormError error={start.error} />
      </div>

      {result && <LootReveal result={result} />}
    </section>
  );
}
