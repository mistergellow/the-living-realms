import type { ReactNode } from 'react';

/** Request #178: the one "please wait" of the game — the rune spinner and a line of text. */
export function Loading({ children = 'Loading…' }: { children?: ReactNode }) {
  return (
    <div className="loading" role="status">
      <span className="rune-spinner" aria-hidden />
      <div>{children}</div>
    </div>
  );
}
