import { useEffect } from 'react';
import { create } from 'zustand';

/*
 * Request #165: one place for "what just happened" (bought, sold, stored,
 * read a book…): a small notice at the bottom of the screen, over the page so
 * nothing moves, that fades away by itself. Errors stay next to the click
 * (request #119).
 */
export interface Toast {
  id: number;
  text: string;
  tone: 'ok' | 'info' | 'warn';
}

interface ToastStore {
  toasts: Toast[];
  push: (text: string, tone?: Toast['tone']) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;
/** How long a notice stays (ms). */
export const TOAST_MS = 4200;

export const useToasts = create<ToastStore>((set, get) => ({
  toasts: [],
  push: (text, tone = 'ok') => {
    const id = nextId++;
    // At most three at once: the oldest goes.
    set({ toasts: [...get().toasts.slice(-2), { id, text, tone }] });
    setTimeout(() => get().dismiss(id), TOAST_MS);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

/** Show a notice from anywhere. */
export const toast = (text: string, tone?: Toast['tone']) => useToasts.getState().push(text, tone);

/**
 * Show `message` as a notice each time `source` (the server's answer that
 * carries it) changes.
 */
export function useToastMessage(
  source: unknown,
  message: string | null | undefined,
  tone: Toast['tone'] = 'ok',
) {
  useEffect(() => {
    if (source && message) toast(message, tone);
    // Only a new answer shows a notice (not a re-render with the same one).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);
}
