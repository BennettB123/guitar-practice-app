import { describe, expect, it } from 'vitest';
import { generateStaffNote, makeStaffNote, staffNotesInRange } from '../src/music/staff';

function seededRng(seed = 42) {
  return () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
}

describe('makeStaffNote', () => {
  it('writes guitar notes an octave above where they sound', () => {
    expect(makeStaffNote('E', '', 3).soundingMidi).toBe(40); // open low E
    expect(makeStaffNote('E', '', 6).soundingMidi).toBe(76); // high E, 12th fret
    expect(makeStaffNote('A', '', 4).soundingMidi).toBe(57); // 2nd fret on the G string
  });

  it('places notes on the staff relative to the bottom line', () => {
    expect(makeStaffNote('E', '', 4).staffPosition).toBe(0);
    expect(makeStaffNote('F', '', 5).staffPosition).toBe(8);
    expect(makeStaffNote('C', '', 4).staffPosition).toBe(-2); // first ledger line below
    expect(makeStaffNote('E', '', 3).staffPosition).toBe(-7); // below 3 ledger lines
    expect(makeStaffNote('E', '', 6).staffPosition).toBe(14); // on the 3rd ledger line above
  });

  it('handles accidentals', () => {
    const fSharp = makeStaffNote('F', '#', 4);
    const gFlat = makeStaffNote('G', 'b', 4);
    expect(fSharp.soundingMidi).toBe(gFlat.soundingMidi);
    expect(fSharp.staffPosition).toBe(1);
    expect(gFlat.staffPosition).toBe(2);
  });
});

describe('staffNotesInRange', () => {
  it('covers E3–E6 written (22 naturals) for natural notes', () => {
    const notes = staffNotesInRange(true);
    expect(notes).toHaveLength(22);
    expect(Math.min(...notes.map((n) => n.soundingMidi))).toBe(40);
    expect(Math.max(...notes.map((n) => n.soundingMidi))).toBe(76);
  });

  it('includes every semitone in range when accidentals are allowed', () => {
    const midis = new Set(staffNotesInRange(false).map((n) => n.soundingMidi));
    expect(midis.size).toBe(37);
  });
});

describe('generateStaffNote', () => {
  it('never repeats the same note back to back', () => {
    const rng = seededRng(3);
    let prev = generateStaffNote(true, rng);
    for (let i = 0; i < 500; i++) {
      const next = generateStaffNote(true, rng, prev);
      expect(next.soundingMidi).not.toBe(prev.soundingMidi);
      prev = next;
    }
  });
});
