import { describe, expect, it } from 'vitest';
import { NAV_HOTKEYS, navHotkey } from '../src/features/game/nav-hotkeys';

/* Request #185: the bottom dock answers to one key per place, like a game. */
describe('dock hotkeys (request #185)', () => {
  it('one letter per place', () => {
    expect(navHotkey('c')).toBe('/hero');
    expect(navHotkey('M')).toBe('/world');
    expect(navHotkey('h')).toBe('/home');
    expect(navHotkey('k')).toBe('/professions');
    expect(navHotkey('g')).toBe('/guild');
  });

  it('ignores other keys and keys the pages already use', () => {
    expect(navHotkey('1')).toBeNull();
    expect(navHotkey('r')).toBeNull(); // turns furniture in the house
    expect(navHotkey('Escape')).toBeNull();
  });

  it('every place has a different key', () => {
    const keys = Object.values(NAV_HOTKEYS);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
