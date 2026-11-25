import { describe, expect, it } from 'vitest';
import { NoteListener } from '../src/audio/noteListener';

const FRAME_MS = 20;

/** Feeds `count` frames of the same input and returns every recognised note. */
function feed(listener: NoteListener, start: number, count: number, pitchClass: number | null, rms = 0.2) {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const pc = listener.push({ pitchClass, rms, time: start + i * FRAME_MS });
    if (pc !== null) out.push(pc);
  }
  return { notes: out, end: start + count * FRAME_MS };
}

describe('NoteListener', () => {
  it('reports a note only after it is held for holdMs', () => {
    const l = new NoteListener({ holdMs: 100 });
    expect(feed(l, 0, 5, 9).notes).toEqual([]); // 0…80 ms
    expect(feed(l, 100, 1, 9).notes).toEqual([9]);
  });

  it('ignores brief glitches of a different pitch', () => {
    const l = new NoteListener({ holdMs: 100 });
    let t = feed(l, 0, 3, 9).end;
    t = feed(l, t, 1, 4).end;
    expect(feed(l, t, 4, 9).notes).toEqual([]);
  });

  it('reports a sustained note only once', () => {
    const l = new NoteListener({ holdMs: 100 });
    expect(feed(l, 0, 100, 9, 0.2).notes).toEqual([9]);
  });

  it('reports the same note again after silence', () => {
    const l = new NoteListener({ holdMs: 100, releaseMs: 60 });
    let t = feed(l, 0, 10, 9).end;
    t = feed(l, t, 5, null, 0).end;
    expect(feed(l, t, 10, 9).notes).toEqual([9]);
  });

  it('reports the same note again when re-plucked without silence', () => {
    const l = new NoteListener({ holdMs: 100, onsetRatio: 2 });
    let t = feed(l, 0, 10, 9, 0.3).end;
    t = feed(l, t, 20, 9, 0.05).end; // decaying
    expect(feed(l, t, 10, 9, 0.3).notes).toEqual([9]);
  });

  it('reports a change to a different note while ringing', () => {
    const l = new NoteListener({ holdMs: 100 });
    const t = feed(l, 0, 10, 9).end;
    expect(feed(l, t, 10, 11).notes).toEqual([11]);
  });

  it('ignores input while suppressed and needs a fresh note afterwards', () => {
    const l = new NoteListener({ holdMs: 100 });
    l.suppressUntil(500);
    expect(feed(l, 0, 25, 9).notes).toEqual([]); // 0…480 ms
    expect(feed(l, 500, 5, 9).notes).toEqual([]); // hold restarts after suppression
    expect(feed(l, 600, 1, 9).notes).toEqual([9]);
  });
});
