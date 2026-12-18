import type { ReactNode } from 'react';
import { BackButton } from './BackButton';

/**
 * The head of every in-game page (request #69): the place's name in the
 * title face, one plain sentence on what you do here, and the page's own
 * actions on the right. Keeps every screen introducing itself the same way.
 * Request #185: the title is a centred banner; the sentence waits behind a
 * "?" (hover or focus) instead of a paragraph across the screen.
 */
export function PageHeader({
  title,
  lead,
  actions,
  testId,
  back,
}: {
  title: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  testId?: string;
  /** Request #163: a Back button (to where you came from; this path when opened directly). */
  back?: string;
}) {
  return (
    <header className="page-head">
      {back && <BackButton fallback={back} />}
      <div className="page-head-text">
        <h1 className="page-title" data-testid={testId}>
          {title}
        </h1>
        {lead && (
          <span className="help-dot page-help" tabIndex={0} aria-label="About this place">
            ?
            <span className="page-lead" role="tooltip">
              {lead}
            </span>
          </span>
        )}
      </div>
      <div className="page-head-actions">{actions}</div>
    </header>
  );
}
