import type { ReactNode } from 'react';
import { PageHeader } from './PageHeader';

/*
 * Request #178: the frame of every in-game page, so all of them start the
 * same way — Back, the title, one sentence on what you do here, the page's
 * own actions on the right — and share the same width and spacing.
 */
export function Page({
  title,
  lead,
  back = '/home',
  actions,
  titleTestId,
  testId,
  className,
  width = 'normal',
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  /** Where Back goes when the page was opened directly. */
  back?: string;
  actions?: ReactNode;
  titleTestId?: string;
  testId?: string;
  /** The page's own class, for its layout. */
  className?: string;
  /** `narrow` for a single column of text, `wide` for grids that use the whole screen. */
  width?: 'narrow' | 'normal' | 'wide';
  children: ReactNode;
}) {
  return (
    <div className="screen-body">
      <div
        className={['contain stack page', className].filter(Boolean).join(' ')}
        data-width={width}
        data-testid={testId}
      >
        <PageHeader back={back} title={title} lead={lead} actions={actions} testId={titleTestId} />
        {children}
      </div>
    </div>
  );
}
