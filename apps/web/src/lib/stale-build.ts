/*
 * Request #112: after a deploy, a page opened before it still asks for the
 * old build's code chunks, which no longer exist — the combat canvas then
 * failed to start and the fight fell back to a plain view with no animation.
 * When a chunk fails to load, reload the page once to pick up the new build.
 */
const KEY = 'realms:stale-reload';

export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /dynamically imported module|Importing a module script failed|Loading chunk|error loading dynamically/i.test(
    msg,
  );
}

/** Reload once (not in a loop) to fetch the new build. Returns true if it reloads. */
export function reloadForNewBuild(): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < 60_000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Storage blocked: still reload once per page load.
  }
  window.location.reload();
  return true;
}

export function installStaleBuildReload(): void {
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadForNewBuild()) event.preventDefault();
  });
}
