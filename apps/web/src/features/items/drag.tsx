import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

/*
 * Pointer-based drag and drop (request #39). Works with mouse, pen and touch
 * (HTML5 drag events do not fire on touch screens). Drop targets are marked
 * with `data-drop="<key>"`; the key under the pointer on release is passed to
 * `onDrop`. A short move (> 5 px) starts the drag, so clicks still work.
 */

const DRAG_THRESHOLD = 5;

interface DragState<T> {
  payload: T;
  x: number;
  y: number;
  over: string | null;
}

/** Keys held when the item was dropped (request #59: Shift splits a stack). */
export interface DropMods {
  shift: boolean;
}

export function useDragAndDrop<T>(
  onDrop: (payload: T, target: string | null, mods: DropMods) => void,
) {
  const [drag, setDrag] = useState<DragState<T> | null>(null);
  const dropRef = useRef(onDrop);
  useEffect(() => {
    dropRef.current = onDrop;
  });
  /** True right after a drag ended: the click that follows must be ignored. */
  const suppressClick = useRef(false);

  const bind = useCallback(
    (payload: T, enabled = true) => ({
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        if (!enabled || e.button !== 0) return;
        const startX = e.clientX;
        const startY = e.clientY;
        let started = false;
        const targetAt = (x: number, y: number) =>
          (document.elementFromPoint(x, y)?.closest('[data-drop]') as HTMLElement | null)?.dataset
            .drop ?? null;
        const move = (ev: PointerEvent) => {
          if (!started) {
            if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < DRAG_THRESHOLD) return;
            started = true;
          }
          ev.preventDefault();
          setDrag({
            payload,
            x: ev.clientX,
            y: ev.clientY,
            over: targetAt(ev.clientX, ev.clientY),
          });
        };
        const end = (ev: PointerEvent) => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', end);
          window.removeEventListener('pointercancel', cancel);
          if (!started) return;
          suppressClick.current = true;
          window.setTimeout(() => (suppressClick.current = false), 0);
          setDrag(null);
          dropRef.current(payload, targetAt(ev.clientX, ev.clientY), { shift: ev.shiftKey });
        };
        const cancel = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', end);
          window.removeEventListener('pointercancel', cancel);
          setDrag(null);
        };
        window.addEventListener('pointermove', move, { passive: false });
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', cancel);
      },
    }),
    [],
  );

  /** Wrap a click handler so it does not fire at the end of a drag. */
  const click = useCallback(
    (fn: () => void) => () => {
      if (!suppressClick.current) fn();
    },
    [],
  );

  return { drag, bind, click };
}

/** The dragged thing, following the pointer. */
export function DragGhost({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return createPortal(
    <div className="drag-ghost" style={{ left: x, top: y }} aria-hidden>
      {children}
    </div>,
    document.body,
  );
}
