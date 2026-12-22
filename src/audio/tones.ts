import { midiToFrequency } from '../music/notes';

/** Partials of a plucked string: relative level and how fast each dies away (seconds). */
const PARTIALS: [number, number][] = [
  [1, 0.9],
  [0.55, 0.6],
  [0.32, 0.45],
  [0.2, 0.32],
  [0.12, 0.25],
  [0.07, 0.18],
];

/** Gap between the two notes' starts, and how long the second one rings. */
export const NOTE_GAP_S = 1;
const LAST_NOTE_S = 1.6;

function pluck(ctx: AudioContext, out: AudioNode, midi: number, start: number, length: number): void {
  const freq = midiToFrequency(midi);
  const note = ctx.createGain();
  note.gain.setValueAtTime(1, start);
  note.gain.setTargetAtTime(0, start + length - 0.08, 0.025); // fade out so notes don't overlap
  note.connect(out);
  PARTIALS.forEach(([level, decay], i) => {
    const harmonic = i + 1;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq * harmonic;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level * 0.22, start + 0.006);
    gain.gain.setTargetAtTime(0.0001, start + 0.006, decay);
    osc.connect(gain).connect(note);
    osc.start(start);
    osc.stop(start + length + 0.1);
  });
}

/**
 * Plays two notes one after the other with a guitar-like pluck. Starting a new
 * playback cuts off the one still ringing.
 */
export class IntervalPlayer {
  private bus: GainNode | null = null;

  constructor(private readonly ctx: AudioContext) {}

  /** Plays the notes and returns how long until the second one has finished, in ms. */
  play(first: number, second: number): number {
    this.stop();
    const bus = this.ctx.createGain();
    bus.connect(this.ctx.destination);
    this.bus = bus;
    const t = this.ctx.currentTime + 0.05;
    pluck(this.ctx, bus, first, t, NOTE_GAP_S);
    pluck(this.ctx, bus, second, t + NOTE_GAP_S, LAST_NOTE_S);
    return (0.05 + NOTE_GAP_S + LAST_NOTE_S) * 1000;
  }

  stop(): void {
    if (!this.bus) return;
    const bus = this.bus;
    bus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.015);
    window.setTimeout(() => bus.disconnect(), 150);
    this.bus = null;
  }
}

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

/**
 * On iPhone, web audio is silenced by the ring/silent switch unless the page asks for
 * "playback" audio (Safari 16.4+). Returns a function that restores the previous setting.
 */
export function playEvenInSilentMode(): () => void {
  const session = (navigator as AudioSessionNavigator).audioSession;
  if (!session) return () => {};
  const previous = session.type;
  session.type = 'playback';
  return () => {
    session.type = previous;
  };
}
