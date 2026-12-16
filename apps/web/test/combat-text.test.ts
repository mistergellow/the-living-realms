import type { CombatView } from '@realms/shared';
import { describe, expect, it } from 'vitest';
import { describeLog } from '../src/features/combat/combat-text';

/* Request #184: the log says when a skill shines. */
const combat = {
  combatants: [{ id: 'p:a', name: 'Aria' }],
} as unknown as CombatView;

describe('combat log text', () => {
  it('a shining skill is named', () => {
    expect(describeLog({ t: 'shine', actorId: 'p:a', abilityId: 'slash' }, combat)).toBe(
      "Aria's Slash shines!",
    );
  });
});
