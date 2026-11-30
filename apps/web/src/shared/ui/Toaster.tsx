import { ItemText } from '../../features/items/ItemText';
import { useToasts } from './toast';
import './toaster.css';

/** Request #165: the notices, at the bottom of the screen, over the page. */
export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div className="toaster" aria-live="polite" role="status">
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          className="toast"
          data-tone={t.tone}
          data-testid="toast"
          onClick={() => dismiss(t.id)}
          title="Dismiss"
        >
          <span className="toast-mark" aria-hidden>
            {t.tone === 'warn' ? '!' : '✦'}
          </span>
          <span className="toast-text">
            <ItemText text={t.text} />
          </span>
        </button>
      ))}
    </div>
  );
}
