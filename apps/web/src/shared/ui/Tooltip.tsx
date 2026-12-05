import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent as ReactFocusEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

/**
 * Floating tooltip next to an anchor rectangle: to the right if it fits,
 * otherwise to the left; clamped to the viewport.
 */
export function Tooltip({ anchor, children }: { anchor: DOMRect; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const gap = 10;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = anchor.right + gap;
    if (left + width > vw - 8) left = anchor.left - gap - width;
    if (left < 8) left = Math.max(8, Math.min(vw - width - 8, anchor.left));
    let top = anchor.top;
    if (top + height > vh - 8) top = vh - height - 8;
    const next = { left, top: Math.max(8, top) };
    // Request #113: the card can grow (Ctrl = compare): place it again, without looping.
    setPos((p) => (p && p.left === next.left && p.top === next.top ? p : next));
  }, [anchor, children]);
  return createPortal(
    <div
      ref={ref}
      className="game-tooltip"
      role="tooltip"
      style={pos ? { left: pos.left, top: pos.top } : { left: -9999, top: 0 }}
    >
      {children}
    </div>,
    document.body,
  );
}

/** Hover/focus state for tooltips: which thing, anchored where. Hidden while dragging. */
export function useHover<T>() {
  const [hover, setHover] = useState<{ value: T; rect: DOMRect } | null>(null);
  const props = useCallback(
    (value: T) => ({
      onPointerEnter: (e: ReactPointerEvent<HTMLElement>) => {
        if (e.pointerType === 'mouse')
          setHover({ value, rect: e.currentTarget.getBoundingClientRect() });
      },
      onPointerLeave: () => setHover(null),
      onFocus: (e: ReactFocusEvent<HTMLElement>) =>
        setHover({ value, rect: e.currentTarget.getBoundingClientRect() }),
      onBlur: () => setHover(null),
    }),
    [],
  );
  // Scrolling moves the anchor: hide.
  useEffect(() => {
    if (!hover) return;
    const hide = () => setHover(null);
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [hover]);
  return { hover, props, clear: () => setHover(null) };
}
