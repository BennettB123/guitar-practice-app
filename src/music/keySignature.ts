import type { Rng, StaffNote } from './staff';

export type KeySignatureStyle = 'single' | 'random';

/** Sharps or flats shown next to the clef, in the order they are written. */
export interface KeySignature {
  type: '#' | 'b';
  letters: string[];
}

export const SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
export const FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];

/**
 * Standard treble-clef placement of each key-signature symbol, as a staff position
 * (0 = bottom line E4, 8 = top line F5). Every spot is on the staff or in the space
 * just above it (G5), so a key signature never needs a ledger line.
 */
const SHARP_POSITIONS: Record<string, number> = { F: 8, C: 5, G: 9, D: 6, A: 3, E: 7, B: 4 };
const FLAT_POSITIONS: Record<string, number> = { B: 4, E: 7, A: 3, D: 6, G: 2, C: 5, F: 1 };

export function keySignaturePosition(type: KeySignature['type'], letter: string): number {
  return (type === '#' ? SHARP_POSITIONS : FLAT_POSITIONS)[letter];
}

/** Every real key signature: none, then 1–7 sharps and 1–7 flats. */
function allKeySignatures(): (KeySignature | null)[] {
  const out: (KeySignature | null)[] = [null];
  for (let n = 1; n <= 7; n++) {
    out.push({ type: '#', letters: SHARP_ORDER.slice(0, n) });
    out.push({ type: 'b', letters: FLAT_ORDER.slice(0, n) });
  }
  return out;
}
const ALL = allKeySignatures();

/**
 * Key signature that carries the note's sharp or flat, so the note itself is drawn without one.
 * - single: just the note's own symbol (none for a natural note).
 * - random: any real key signature that gives the note's letter the right accidental, or
 *   for a natural note one that leaves its letter alone.
 */
export function keySignatureFor(note: StaffNote, style: KeySignatureStyle, rng: Rng = Math.random): KeySignature | null {
  if (style === 'single') return note.accidental ? { type: note.accidental, letters: [note.letter] } : null;
  const fits = ALL.filter((k) =>
    note.accidental ? k?.type === note.accidental && k.letters.includes(note.letter) : !k || !k.letters.includes(note.letter),
  );
  return fits[Math.floor(rng() * fits.length)];
}

export function describeKeySignature(key: KeySignature | null): string {
  if (!key) return 'no key signature';
  const n = key.letters.length;
  const kind = key.type === '#' ? 'sharp' : 'flat';
  return `key signature of ${n} ${kind}${n === 1 ? '' : 's'} (${key.letters.map((l) => l + (key.type === '#' ? '♯' : '♭')).join(' ')})`;
}
