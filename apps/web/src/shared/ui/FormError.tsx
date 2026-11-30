import { useEffect } from 'react';
import { ApiError } from '../../lib/api';
import { toast } from './toast';

/*
 * Requests #119 → #168: every message — success or error — goes to the one
 * notice area at the bottom of the screen (`Toaster`), over the page, so
 * nothing moves and the player always looks in the same place. These
 * components keep their names so the screens did not change: they render
 * nothing and post a notice when a new error / message arrives.
 */

function messageOf(error: unknown) {
  return error instanceof ApiError ? error.message : 'Something went wrong.';
}

/** Show an error (from a request) as a notice; nothing inline. */
export function FormError({ error }: { error: unknown }) {
  useEffect(() => {
    if (error) toast(messageOf(error), 'error');
  }, [error]);
  return null;
}

/**
 * A message as a notice. `value` identifies it: a new object is a new message
 * (shown again even with the same text).
 */
export function NearMessage({
  value,
  message,
  tone = 'error',
}: {
  value: unknown;
  message: string;
  tone?: 'error' | 'ok';
  testId?: string;
}) {
  useEffect(() => {
    if (value && message) toast(message, tone);
    // A new value is a new message; the text alone does not repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return null;
}
