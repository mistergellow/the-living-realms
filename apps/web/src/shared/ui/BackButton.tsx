import { useLocation, useNavigate } from 'react-router';
import { VIEW_TRANSITIONS } from '../../lib/view-transitions';
import './back-button.css';

/**
 * Request #163: one "Back" for every page you open from somewhere else (the
 * Here screen, a capital's places…). It goes back where you came from, or to
 * `fallback` when the page was opened directly.
 */
export function BackButton({
  fallback = '/home',
  label = 'Back',
}: {
  fallback?: string;
  label?: string;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  // react-router keeps the history position in `window.history.state.idx`.
  const canGoBack =
    typeof window !== 'undefined' &&
    ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 &&
    location.key !== 'default';
  return (
    <button
      type="button"
      className="back-button"
      data-testid="back-button"
      onClick={() =>
        canGoBack
          ? void navigate(-1)
          : void navigate(fallback, { viewTransition: VIEW_TRANSITIONS })
      }
    >
      <span className="back-arrow" aria-hidden>
        <svg viewBox="0 0 16 16" width="14" height="14">
          <path
            d="M10.5 2.5 5 8l5.5 5.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="back-label">{label}</span>
    </button>
  );
}
