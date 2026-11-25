import { describe, expect, it } from 'vitest';
import { detectPitch } from '../src/audio/pitchDetector';
import { frequencyToNote, midiToFrequency } from '../src/music/notes';

const SAMPLE_RATE = 44100;
const BUFFER_SIZE = 4096;

/** Guitar-like tone: fundamental plus decaying harmonics, with a little noise. */
function tone(frequency: number, { harmonics = [1, 0.6, 0.4, 0.25, 0.15], noise = 0.01, phase = 0.3 } = {}) {
  const buf = new Float32Array(BUFFER_SIZE);
  let seed = 12345;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31) * 2 - 1;
  for (let i = 0; i < BUFFER_SIZE; i++) {
    let v = 0;
    harmonics.forEach((amp, h) => {
      v += amp * Math.sin(2 * Math.PI * frequency * (h + 1) * (i / SAMPLE_RATE) + phase * h);
    });
    buf[i] = 0.3 * v + noise * rand();
  }
  return buf;
}

const centsOff = (a: number, b: number) => 1200 * Math.log2(a / b);

describe('detectPitch', () => {
  // Open strings plus high-fret notes across the guitar's range (E2 … E6).
  const midis = [40, 45, 50, 55, 59, 64, 69, 76, 81, 88];

  it.each(midis)('detects pure sine MIDI %i within 5 cents', (midi) => {
    const f = midiToFrequency(midi);
    const result = detectPitch(tone(f, { harmonics: [1], noise: 0 }), SAMPLE_RATE);
    expect(result).not.toBeNull();
    expect(Math.abs(centsOff(result!.frequency, f))).toBeLessThan(5);
  });

  it.each(midis)('detects harmonic-rich MIDI %i as the right note (no octave errors)', (midi) => {
    const result = detectPitch(tone(midiToFrequency(midi)), SAMPLE_RATE);
    expect(result).not.toBeNull();
    expect(frequencyToNote(result!.frequency).midi).toBe(midi);
  });

  it('finds the fundamental even when it is weaker than the 2nd harmonic', () => {
    const f = midiToFrequency(40); // low E
    const result = detectPitch(tone(f, { harmonics: [0.4, 1, 0.5, 0.3] }), SAMPLE_RATE);
    expect(frequencyToNote(result!.frequency).midi).toBe(40);
  });

  it('returns null for silence', () => {
    expect(detectPitch(new Float32Array(BUFFER_SIZE), SAMPLE_RATE)).toBeNull();
  });

  it('returns null for quiet noise', () => {
    expect(detectPitch(tone(440, { harmonics: [0], noise: 0.005 }), SAMPLE_RATE)).toBeNull();
  });

  it('returns null for loud white noise (unpitched)', () => {
    expect(detectPitch(tone(440, { harmonics: [0], noise: 0.5 }), SAMPLE_RATE)).toBeNull();
  });

  it('works at 48 kHz', () => {
    const f = midiToFrequency(57);
    const buf = new Float32Array(BUFFER_SIZE);
    for (let i = 0; i < buf.length; i++) buf[i] = 0.3 * Math.sin((2 * Math.PI * f * i) / 48000);
    const result = detectPitch(buf, 48000);
    expect(frequencyToNote(result!.frequency).midi).toBe(57);
  });
});
