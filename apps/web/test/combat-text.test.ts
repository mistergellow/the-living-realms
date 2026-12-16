import type { CombatView } from '@realms/shared';
import { describe, expect, it } from 'vitest';
import { describeLog } from '../src/features/combat/combat-text';

/* Request #184: the log says when a skill shines. */
const combat = {
  combatants: [
    { id: 'p:a', name: 'Aria' },
    { id: 'p:b', name: 'Bram' },
  ],
} as unknown as CombatView;

describe('combat log text', () => {
  it('a shining skill is named', () => {
    expect(describeLog({ t: 'shine', actorId: 'p:a', abilityId: 'slash' }, combat)).toBe(
      "Aria's Slash shines!",
    );
  });

  it('a COMBO names both heroes', () => {
    expect(
      describeLog({ t: 'combo', actorId: 'p:b', sourceId: 'p:a', status: 'bleed' }, combat),
    ).toBe('COMBO! Bram uses up the Bleed Aria put: +50% damage, +1 Focus each.');
  });
});
