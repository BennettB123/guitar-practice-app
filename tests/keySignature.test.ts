import { describe, expect, it } from 'vitest';
import { FLAT_ORDER, keySignatureFor, keySignaturePosition, SHARP_ORDER } from '../src/music/keySignature';
import { staffNotesInRange } from '../src/music/staff';

const ALL_NOTES = staffNotesInRange(false);
const seq = (n: number) => Array.from({ length: n }, (_, i) => (i + 0.5) / n);

describe('key signature placement', () => {
  it('puts sharps on the standard treble-clef spots', () => {
    // F5 top line, C5 third space, G5 space above, D5 fourth line, A4 second space, E5 top space, B4 middle line
    expect(SHARP_ORDER.map((l) => keySignaturePosition('#', l))).toEqual([8, 5, 9, 6, 3, 7, 4]);
  });

  it('puts flats on the standard treble-clef spots', () => {
    // B4 middle line, E5 top space, A4 second space, D5 fourth line, G4 second line, C5 third space, F4 first space
    expect(FLAT_ORDER.map((l) => keySignaturePosition('b', l))).toEqual([4, 7, 3, 6, 2, 5, 1]);
  });

  it('never needs a ledger line (positions stay between the bottom line and the space above the top line)', () => {
    for (const l of SHARP_ORDER) {
      for (const type of ['#', 'b'] as const) {
        const p = keySignaturePosition(type, l);
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(9);
      }
    }
  });
});

describe('single-symbol style', () => {
  it("shows only the note's own sharp or flat", () => {
    for (const note of ALL_NOTES.filter((n) => n.accidental)) {
      expect(keySignatureFor(note, 'single')).toEqual({ type: note.accidental, letters: [note.letter] });
    }
  });

  it('shows nothing for natural notes', () => {
    for (const note of ALL_NOTES.filter((n) => !n.accidental)) expect(keySignatureFor(note, 'single')).toBeNull();
  });
});

describe('random-key style', () => {
  it('always gives the note the right accidental, using a real key signature', () => {
    for (const note of ALL_NOTES) {
      for (const r of seq(40)) {
        const key = keySignatureFor(note, 'random', () => r);
        if (note.accidental) {
          expect(key?.type).toBe(note.accidental);
          expect(key?.letters).toContain(note.letter);
        } else if (key) {
          expect(key.letters).not.toContain(note.letter);
        }
        if (key) {
          const order = key.type === '#' ? SHARP_ORDER : FLAT_ORDER;
          expect(key.letters).toEqual(order.slice(0, key.letters.length));
        }
      }
    }
  });

  it('varies the key, so the answer is not always the last symbol', () => {
    const fSharp = ALL_NOTES.find((n) => n.name === 'F#')!;
    const sizes = new Set(seq(70).map((r) => keySignatureFor(fSharp, 'random', () => r)!.letters.length));
    expect([...sizes].sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('sometimes shows a key signature on natural notes and sometimes none', () => {
    const e = ALL_NOTES.find((n) => n.name === 'E')!;
    const keys = seq(70).map((r) => keySignatureFor(e, 'random', () => r));
    expect(keys.some((k) => k === null)).toBe(true);
    expect(keys.some((k) => k !== null)).toBe(true);
  });
});
