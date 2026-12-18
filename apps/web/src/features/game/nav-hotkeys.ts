/**
 * Request #185: one key per place in the bottom dock, shown on the button
 * like a game. Letters only: the digits pick stations and skills, R turns
 * furniture in the house.
 */
export const NAV_HOTKEYS = {
  '/hero': 'C',
  '/world': 'M',
  '/home': 'H',
  '/professions': 'K',
  '/guild': 'G',
} as const;

export type NavPath = keyof typeof NAV_HOTKEYS;

/** The place a key opens, or null. */
export function navHotkey(key: string): NavPath | null {
  const k = key.toUpperCase();
  const hit = Object.entries(NAV_HOTKEYS).find(([, v]) => v === k);
  return hit ? (hit[0] as NavPath) : null;
}
