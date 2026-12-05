import { describe, expect, it } from 'vitest';
import { introVoice, lessonSteps, nextStep } from './clefLesson';

describe('clef lesson', () => {
  it('teaches Sol line, Fa line, then middle Do', () => {
    expect(lessonSteps(0)).toEqual(['G4', 'F3', 'C4']);
  });

  it('walks the steps in order and ends at -1', () => {
    const steps = lessonSteps(0);
    expect(nextStep(steps, [])).toBe(0);
    expect(nextStep(steps, ['G4'])).toBe(1);
    expect(nextStep(steps, ['G4', 'F3', 'C4'])).toBe(-1);
  });

  it('speaks the note name in the chosen notation, and the home-tree line for middle Do', () => {
    expect(introVoice('G4', 'solfege')).toBe('note.solfege.G');
    expect(introVoice('F3', 'letters')).toBe('note.letter.F');
    expect(introVoice('C4', 'both')).toBe('say.doIsTheHomeTree');
  });
});
