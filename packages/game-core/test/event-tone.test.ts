import { describe, expect, it } from 'vitest';
import { EVENTS, eventEffectTone, getCondition } from '../src/index.js';

const kind = (id: string) => getCondition(id)?.kind;

describe('event choices (request #157)', () => {
  it('a choice with no roll is only safe when nothing in it hurts', () => {
    const wait = EVENTS.toxic_mist.approaches.find((a) => a.id === 'wait')!;
    expect(wait.attribute).toBeNull();
    expect(wait.success.effects.some((e) => eventEffectTone(e, kind) === 'bad')).toBe(true);
    const leave = EVENTS.ancient_sealed_door.approaches.find((a) => a.id === 'leave')!;
    expect(leave.success.effects.every((e) => eventEffectTone(e, kind) === 'good')).toBe(true);
  });

  it('buffs and gains are good, losses and debuffs are bad', () => {
    expect(eventEffectTone({ kind: 'hp', target: 'party', percent: 10 }, kind)).toBe('good');
    expect(eventEffectTone({ kind: 'mana', target: 'tester', percent: -5 }, kind)).toBe('bad');
    expect(eventEffectTone({ kind: 'condition', target: 'party', condition: 'shaken' }, kind)).toBe(
      'bad',
    );
    expect(
      eventEffectTone({ kind: 'condition', target: 'party', condition: 'inspired' }, kind),
    ).toBe('good');
    expect(eventEffectTone({ kind: 'revealSecret' }, kind)).toBe('good');
  });
});
