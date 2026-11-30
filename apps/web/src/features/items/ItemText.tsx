import { getItemDef, ITEMS } from '@realms/game-core';
import { Fragment, type ReactNode } from 'react';
import { DefIcon } from '../characters/sheet/ItemIcon';
import './item-text.css';

/*
 * Request #151: whenever the game talks about an item, its icon is shown next
 * to the name — in messages, errors, job summaries and explanations.
 */

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let matcher: { re: RegExp; byName: Map<string, string> } | null = null;
function itemMatcher() {
  if (matcher) return matcher;
  const byName = new Map<string, string>();
  for (const [id, def] of Object.entries(ITEMS as Record<string, { name: string }>))
    if (def?.name && def.name.length >= 3 && !byName.has(def.name)) byName.set(def.name, id);
  // Longest names first, so "Fine Fishing Rod" wins over "Fishing Rod".
  const names = [...byName.keys()].sort((a, b) => b.length - a.length).map(escape);
  matcher = { re: new RegExp(`\\b(${names.join('|')})\\b`, 'g'), byName };
  return matcher;
}

/** An item's icon and name, inline. */
export function ItemName({ defId, children }: { defId: string; children?: ReactNode }) {
  return (
    <span className="item-mention" data-item={defId}>
      <DefIcon defId={defId} />
      {children ?? getItemDef(defId)?.name ?? defId}
    </span>
  );
}

/** Text in which every item name gets its icon. */
export function ItemText({ text }: { text: string }) {
  const { re, byName } = itemMatcher();
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    out.push(
      <ItemName key={at} defId={byName.get(m[0])!}>
        {m[0]}
      </ItemName>,
    );
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return (
    <>{out.map((p, i) => (typeof p === 'string' ? <Fragment key={`t${i}`}>{p}</Fragment> : p))}</>
  );
}
