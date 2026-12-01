import { describe, expect, it } from 'vitest';
import {
  generateIntervalQuestion,
  isCorrectAnswer,
  letterAbove,
  noteAbove,
  noteLabel,
  SPECIFIC_INTERVALS,
  type SpelledNote,
} from '../src/music/intervals';

function seededRng(seed = 42) {
  return () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
}

const n = (letter: SpelledNote['letter'], accidental: SpelledNote['accidental'] = 0): SpelledNote => ({ letter, accidental });
const above = (root: SpelledNote, name: string) => {
  const iv = SPECIFIC_INTERVALS.find((i) => i.name === name)!;
  const note = noteAbove(root, iv.semitones!, iv.number);
  return note && noteLabel(note);
};

describe('generic intervals', () => {
  it('counts letters up from the root', () => {
    expect(letterAbove('C', 3)).toBe('E');
    expect(letterAbove('G', 7)).toBe('F');
    expect(letterAbove('B', 2)).toBe('C');
    expect(letterAbove('A', 5)).toBe('E');
  });
});

describe('specific intervals', () => {
  it('spells answers correctly', () => {
    expect(above(n('C'), 'Minor 3rd')).toBe('E♭');
    expect(above(n('G'), 'Major 7th')).toBe('F♯');
    expect(above(n('F'), 'Perfect 4th')).toBe('B♭');
    expect(above(n('F'), 'Augmented 4th')).toBe('B');
    expect(above(n('B'), 'Diminished 5th')).toBe('F');
    expect(above(n('E'), 'Major 3rd')).toBe('G♯');
    expect(above(n('F', 1), 'Major 7th')).toBe('E♯');
    expect(above(n('B', -1), 'Major 2nd')).toBe('C');
    expect(above(n('E'), 'Minor 2nd')).toBe('F');
  });

  it('spells the augmented and diminished intervals from the chart', () => {
    expect(above(n('C'), 'Augmented 2nd')).toBe('D♯');
    expect(above(n('E'), 'Diminished 3rd')).toBe('G♭');
    expect(above(n('C'), 'Augmented 3rd')).toBe('E♯');
    expect(above(n('E'), 'Diminished 4th')).toBe('A♭');
    expect(above(n('C'), 'Augmented 5th')).toBe('G♯');
    expect(above(n('C'), 'Augmented 6th')).toBe('A♯');
    expect(above(n('E'), 'Diminished 7th')).toBe('D♭');
    expect(above(n('C'), 'Diminished 7th')).toBeNull(); // B𝄫
  });

  it('rejects answers that would need double accidentals', () => {
    expect(above(n('G', 1), 'Major 7th')).toBeNull(); // F𝄪
    expect(above(n('G', -1), 'Diminished 5th')).toBeNull(); // D𝄫
  });
});

describe('generateIntervalQuestion', () => {
  it('uses only natural roots and letter answers for generic + naturalsOnly', () => {
    const rng = seededRng();
    for (let i = 0; i < 500; i++) {
      const q = generateIntervalQuestion({ naturalsOnly: true, specificIntervals: false }, rng);
      expect(q.root.accidental).toBe(0);
      expect(q.answer.accidental).toBe(0);
      expect(q.interval.name).toMatch(/^\d(st|nd|rd|th)$/);
    }
  });

  it('produces correctly spelled specific answers, including sharps and flats', () => {
    const rng = seededRng(3);
    const accidentals = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      const q = generateIntervalQuestion({ naturalsOnly: false, specificIntervals: true }, rng);
      expect(q.answer).toEqual(noteAbove(q.root, q.interval.semitones!, q.interval.number));
      accidentals.add(q.answer.accidental);
    }
    expect([...accidentals].sort()).toEqual([-1, 0, 1]);
  });

  it('never repeats the same question back to back', () => {
    const rng = seededRng(7);
    let prev = generateIntervalQuestion({ naturalsOnly: true }, rng);
    for (let i = 0; i < 500; i++) {
      const next = generateIntervalQuestion({ naturalsOnly: true }, rng, prev);
      expect(next.root.letter === prev.root.letter && next.interval.name === prev.interval.name).toBe(false);
      prev = next;
    }
  });
});

describe('isCorrectAnswer', () => {
  it('only checks the letter for generic questions', () => {
    const q = generateIntervalQuestion({ naturalsOnly: true }, () => 0); // 2nd of C
    expect(isCorrectAnswer(q, n('D'))).toBe(true);
    expect(isCorrectAnswer(q, n('E'))).toBe(false);
  });

  it('requires the exact spelling for specific questions (E♭, not D♯)', () => {
    const q = { root: n('C'), interval: SPECIFIC_INTERVALS[2], answer: n('E', -1), specific: true };
    expect(isCorrectAnswer(q, n('E', -1))).toBe(true);
    expect(isCorrectAnswer(q, n('D', 1))).toBe(false);
    expect(isCorrectAnswer(q, n('E'))).toBe(false);
  });
});

describe('interval quality filter', () => {
  it('only asks about enabled qualities', () => {
    const rng = seededRng(13);
    const names = new Set<string>();
    for (let i = 0; i < 500; i++) {
      const q = generateIntervalQuestion(
        { naturalsOnly: true, specificIntervals: true, enabledQualities: ['Augmented', 'Diminished'] },
        rng,
      );
      names.add(q.interval.name);
    }
    expect([...names].sort()).toEqual(
      SPECIFIC_INTERVALS.filter((i) => i.quality === 'Augmented' || i.quality === 'Diminished')
        .map((i) => i.name)
        .sort(),
    );
    expect(names.size).toBe(9); // 5 augmented + 4 diminished
  });

  it('works with a single quality', () => {
    const rng = seededRng(4);
    let prev = generateIntervalQuestion({ naturalsOnly: true, specificIntervals: true, enabledQualities: ['Augmented'] }, rng);
    for (let i = 0; i < 200; i++) {
      const next = generateIntervalQuestion(
        { naturalsOnly: false, specificIntervals: true, enabledQualities: ['Augmented'] },
        rng,
        prev,
      );
      expect(next.interval.quality).toBe('Augmented');
      prev = next;
    }
  });

  it('falls back to every quality when none are enabled', () => {
    const rng = seededRng(8);
    const names = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      names.add(generateIntervalQuestion({ naturalsOnly: true, specificIntervals: true, enabledQualities: [] }, rng).interval.name);
    }
    expect(names.size).toBe(SPECIFIC_INTERVALS.length);
  });
});
