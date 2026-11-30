import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ApiError } from '../../lib/api';
import { ItemText } from '../../features/items/ItemText';

/*
 * Request #119: an error shows up next to what the player clicked (a bubble
 * by the button or item), not in a banner at the top of the page. With no
 * recent click (keyboard, background refresh) it stays inline as before.
 */

interface Anchor {
  x: number;
  top: number;
  bottom: number;
}

/** How long after a click an error still belongs to it. */
const ANCHOR_MS = 15_000;
const SHOW_MS = 6_000;

let lastAnchor: Anchor | null = null;
if (typeof document !== 'undefined')
  document.addEventListener(
    'pointerdown',
    (e) => {
      const el =
        e.target instanceof Element
          ? (e.target.closest('button, a, [role="button"], [data-item-id], input, select') ??
            e.target)
          : null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const anchor = { x: r.left + r.width / 2, top: r.top, bottom: r.bottom };
      lastAnchor = anchor;
      setTimeout(() => {
        if (lastAnchor === anchor) lastAnchor = null;
      }, ANCHOR_MS);
    },
    true,
  );

function messageOf(error: unknown) {
  return error instanceof ApiError ? error.message : 'Something went wrong.';
}

export function FormError({ error }: { error: unknown }) {
  return <NearMessage value={error} message={error ? messageOf(error) : ''} />;
}

/**
 * A message shown by what was clicked (request #119). `value` identifies it:
 * a new object is a new message (shown again even with the same text).
 */
export function NearMessage({
  value,
  message,
  tone = 'error',
  testId,
}: {
  value: unknown;
  message: string;
  tone?: 'error' | 'ok';
  testId?: string;
}) {
  const [dismissed, setDismissed] = useState<unknown>(null);
  // The click that caused this message (read once per new value).
  const anchor = useMemo(() => (value ? lastAnchor : null), [value]);
  const floating = !!anchor;
  useEffect(() => {
    if (!value || !floating) return;
    const t = setTimeout(() => setDismissed(value), SHOW_MS);
    return () => clearTimeout(t);
  }, [value, floating]);

  if (!value) return null;
  const cls = `alert ${tone === 'error' ? 'alert-error' : 'alert-ok'}`;
  if (!anchor)
    return (
      <div className={cls} role="alert" data-testid={testId}>
        <ItemText text={message} />
      </div>
    );
  if (dismissed === value) return null;
  const below = anchor.top < 120;
  const x = Math.min(Math.max(anchor.x, 170), window.innerWidth - 170);
  return createPortal(
    <div
      className={`${cls} error-bubble`}
      role="alert"
      data-testid={testId}
      data-below={below || undefined}
      style={{ left: x, top: below ? anchor.bottom + 8 : anchor.top - 8 }}
      onClick={() => setDismissed(value)}
    >
      <ItemText text={message} />
    </div>,
    document.body,
  );
}
