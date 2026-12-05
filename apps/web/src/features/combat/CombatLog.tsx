import { getAbility, STATUS_NAMES } from '@realms/game-core';
import type { CombatLogEntry, CombatView, StatusId } from '@realms/shared';
import type { ReactNode } from 'react';
import { StatusIcon } from '../../shared/ui/EffectIcon';
import { AbilityIcon } from '../../shared/ui/AbilityIcon';
import { describeLog } from './combat-text';

/*
 * Request #134: the combat log as pictures. Each action is a small card —
 * who acts (coloured by side), the skill's icon and name, the target — with
 * what happened under it as chips: damage in red (critical, weak spot,
 * dodged), heals in green, Dodge in blue, statuses with their icon, Thorns
 * and Riposte with their name, falls with a skull. Rounds are headers;
 * everything else (initiative, time-outs) is a short muted line. Newest first.
 */

type Entry = CombatLogEntry & { seq: number };

type Group =
  | { kind: 'round'; seq: number; round: number; initiative: string | null }
  | { kind: 'line'; seq: number; text: string }
  | { kind: 'action'; seq: number; entry: Extract<Entry, { t: 'ability' }>; events: Entry[] };

function group(entries: Entry[], combat: CombatView): Group[] {
  const out: Group[] = [];
  let current: Extract<Group, { kind: 'action' }> | null = null;
  for (const e of entries) {
    switch (e.t) {
      case 'round':
        out.push({ kind: 'round', seq: e.seq, round: e.round, initiative: null });
        current = null;
        continue;
      case 'initiative': {
        const last = out[out.length - 1];
        const text = `Initiative ${e.party} vs ${e.enemies}: ${e.first === 'party' ? 'your team' : 'the enemies'} first`;
        if (last?.kind === 'round') last.initiative = text;
        else out.push({ kind: 'line', seq: e.seq, text });
        continue;
      }
      case 'ability':
        current = { kind: 'action', seq: e.seq, entry: e, events: [] };
        out.push(current);
        continue;
      case 'damage':
      case 'heal':
      case 'block':
      case 'status':
      case 'downed':
      case 'revived':
      case 'swap':
      case 'note':
      case 'loot':
        if (current) {
          current.events.push(e);
          continue;
        }
        break;
      default:
        break;
    }
    const text = describeLog(e, combat);
    if (text) out.push({ kind: 'line', seq: e.seq, text });
  }
  return out;
}

export function CombatLog({ entries, combat }: { entries: Entry[]; combat: CombatView }) {
  const who = (id: string | null) => combat.combatants.find((c) => c.id === id);
  const name = (id: string | null) => who(id)?.name ?? 'Someone';
  const side = (id: string | null) => who(id)?.side ?? 'party';
  const groups = group(entries, combat).slice(-30).reverse();

  const chip = (e: Entry, i: number): ReactNode => {
    switch (e.t) {
      case 'damage':
        return (
          <span key={i} className="cl-chip" data-kind={e.amount > 0 ? 'damage' : 'miss'}>
            <b>{e.amount > 0 ? `−${e.amount}` : '0'}</b> {name(e.targetId)}
            {e.crit && <em className="cl-tag crit">critical</em>}
            {e.hit === 'weak' && <em className="cl-tag weak">weak spot</em>}
            {e.hit === 'resist' && <em className="cl-tag">resisted</em>}
            {e.source && <em className="cl-tag">{e.source === 'thorns' ? 'Thorns' : 'Riposte'}</em>}
            {e.blocked > 0 && <em className="cl-tag dodge">{e.blocked} dodged</em>}
          </span>
        );
      case 'heal':
        return (
          <span key={i} className="cl-chip" data-kind="heal">
            <b>+{e.amount}</b> {name(e.targetId)}
          </span>
        );
      case 'block':
        return (
          <span key={i} className="cl-chip" data-kind="dodge">
            <b>+{e.amount} Dodge</b> {name(e.targetId)}
          </span>
        );
      case 'status':
        return (
          <span
            key={i}
            className="cl-chip"
            data-kind="status"
            title={STATUS_NAMES[e.status as StatusId]}
          >
            <StatusIcon id={e.status} value={0} turns={e.turns} />
            {STATUS_NAMES[e.status as StatusId]} · {name(e.targetId)}
            {e.turns < 99 ? ` (${e.turns}r)` : ''}
          </span>
        );
      case 'downed':
        return (
          <span key={i} className="cl-chip" data-kind="down">
            ☠ {name(e.targetId)} falls
          </span>
        );
      case 'revived':
        return (
          <span key={i} className="cl-chip" data-kind="heal">
            {name(e.targetId)} gets up
          </span>
        );
      default: {
        const text = describeLog(e, combat);
        return text ? (
          <span key={i} className="cl-chip" data-kind="note">
            {text}
          </span>
        ) : null;
      }
    }
  };

  return (
    <ol className="combat-log cl" data-testid="combat-log">
      {groups.map((g) => {
        if (g.kind === 'round')
          return (
            <li key={g.seq} className="cl-round">
              <span>Round {g.round}</span>
              {g.initiative && <small>{g.initiative}</small>}
            </li>
          );
        if (g.kind === 'line')
          return (
            <li key={g.seq} className="cl-line">
              {g.text}
            </li>
          );
        const a = getAbility(g.entry.abilityId);
        const targets = g.entry.targetIds.filter((t) => t !== g.entry.actorId).map(name);
        return (
          <li key={g.seq} className="cl-action" data-side={side(g.entry.actorId)}>
            <span className="cl-head">
              <span className="cl-icon">
                <AbilityIcon abilityId={g.entry.abilityId} />
              </span>
              <span className="cl-text">
                <strong className="cl-actor">{name(g.entry.actorId)}</strong> uses{' '}
                <strong>{a?.name ?? g.entry.abilityId}</strong>
                {targets.length > 0 && <> → {targets.join(', ')}</>}
              </span>
            </span>
            {g.events.length > 0 && <span className="cl-chips">{g.events.map(chip)}</span>}
          </li>
        );
      })}
    </ol>
  );
}
