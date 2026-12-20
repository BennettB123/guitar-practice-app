import { describe, expect, it } from 'vitest';
import {
  answerIntervals,
  earInterval,
  generateEarQuestion,
  HIGHEST_MIDI,
  LOWEST_MIDI,
  midiName,
  SCALE_PRESETS,
  type EarSettings,
} from '../src/music/earIntervals';
import { midiToFrequency } from '../src/music/notes';

/** Deterministic pseudo-random sequence so runs are repeatable. */
function seeded(seed: number) {
  return () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
}

const settings = (over: Partial<EarSettings> = {}): EarSettings => ({
  enabledIntervals: [...SCALE_PRESETS.all],
  upwardOnly: true,
  twoOctaves: false,
  ...over,
});

function sample(s: EarSettings, n = 3000) {
  const rng = seeded(7);
  const out = [];
  let prev;
  for (let i = 0; i < n; i++) out.push((prev = generateEarQuestion(s, rng, prev)));
  return out;
}

describe('interval names', () => {
  it('names simple and compound intervals', () => {
    expect(earInterval(1).name).toBe('Minor 2nd');
    expect(earInterval(6).name).toBe('Tritone');
    expect(earInterval(12).name).toBe('Octave');
    expect(earInterval(16).name).toBe('Major 10th');
    expect(earInterval(24).name).toBe('Double octave');
  });

  it('builds the major and natural minor scale presets', () => {
    expect(SCALE_PRESETS.major.map((s) => earInterval(s).name)).toEqual([
      'Major 2nd', 'Major 3rd', 'Perfect 4th', 'Perfect 5th', 'Major 6th', 'Major 7th', 'Octave',
    ]);
    expect(SCALE_PRESETS.minor.map((s) => earInterval(s).name)).toEqual([
      'Major 2nd', 'Minor 3rd', 'Perfect 4th', 'Perfect 5th', 'Minor 6th', 'Minor 7th', 'Octave',
    ]);
  });

  it('names notes with their octave', () => {
    expect([60, 61, 69, 84].map(midiName)).toEqual(['C4', 'C♯4', 'A4', 'C6']);
  });
});

describe('answer buttons', () => {
  it('lists only the enabled intervals, plus their compounds with two octaves', () => {
    const s = settings({ enabledIntervals: [7, 3] });
    expect(answerIntervals(s).map((i) => i.semitones)).toEqual([3, 7]);
    expect(answerIntervals({ ...s, twoOctaves: true }).map((i) => i.semitones)).toEqual([3, 7, 15, 19]);
  });
});

describe('question generation', () => {
  it('keeps every note between C4 and C6 (261.6–1046.5 Hz)', () => {
    for (const twoOctaves of [false, true]) {
      for (const q of sample(settings({ twoOctaves, upwardOnly: false }))) {
        for (const m of [q.first, q.second]) {
          expect(m).toBeGreaterThanOrEqual(LOWEST_MIDI);
          expect(m).toBeLessThanOrEqual(HIGHEST_MIDI);
        }
      }
    }
    expect(midiToFrequency(LOWEST_MIDI)).toBeCloseTo(261.63, 1);
    expect(midiToFrequency(HIGHEST_MIDI)).toBeCloseTo(1046.5, 1);
  });

  it('plays the asked interval', () => {
    for (const q of sample(settings({ twoOctaves: true, upwardOnly: false }))) {
      expect(Math.abs(q.second - q.first)).toBe(q.semitones);
    }
  });

  it('only goes upward when upward only is on, and both ways when off', () => {
    expect(sample(settings()).every((q) => q.second > q.first)).toBe(true);
    const both = sample(settings({ upwardOnly: false }));
    expect(both.some((q) => q.second > q.first)).toBe(true);
    expect(both.some((q) => q.second < q.first)).toBe(true);
  });

  it('only asks enabled intervals, and stays within an octave unless two octaves is on', () => {
    const minor = settings({ enabledIntervals: [...SCALE_PRESETS.minor] });
    expect(new Set(sample(minor).map((q) => q.semitones))).toEqual(new Set(SCALE_PRESETS.minor));
    const wide = new Set(sample({ ...minor, twoOctaves: true }).map((q) => q.semitones));
    expect(wide).toEqual(new Set([...SCALE_PRESETS.minor, ...SCALE_PRESETS.minor.map((s) => s + 12)]));
  });

  it('does not repeat the same two notes back to back', () => {
    const qs = sample(settings({ enabledIntervals: [12] }), 500);
    qs.slice(1).forEach((q, i) => expect([q.first, q.second]).not.toEqual([qs[i].first, qs[i].second]));
  });

  it('still works when the only possible question is the double octave C4 → C6', () => {
    const q = generateEarQuestion(settings({ enabledIntervals: [12], twoOctaves: true }), () => 0.99);
    expect(q).toEqual({ semitones: 24, first: 60, second: 84 });
    // a repeat is unavoidable there, so it must not loop forever
    expect(generateEarQuestion(settings({ enabledIntervals: [12], twoOctaves: true }), () => 0.99, q)).toBeDefined();
  });
});
