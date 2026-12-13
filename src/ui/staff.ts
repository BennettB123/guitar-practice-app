import { keySignaturePosition, type KeySignature } from '../music/keySignature';
import type { StaffNote } from '../music/staff';

/** Half the distance between two staff lines, in SVG units. */
const STEP = 5;
const TOP_LINE_Y = 50;
const WIDTH = 150;
const HEIGHT = 140;
const NOTE_X = 98;
const STEM_LENGTH = 35;
/** x of the first key-signature symbol, and the gap between symbols. */
const KEY_X = 40;
const KEY_GAP = 8;
/** Note x when room is kept for a full seven-symbol key signature, clear of the note's ledger lines. */
const KEY_NOTE_X = KEY_X + 7 * KEY_GAP + 20;

/** y coordinate for a staff position (0 = bottom line, 8 = top line). */
const yFor = (position: number) => TOP_LINE_Y + (8 - position) * STEP;

/** Treble clef drawn as one stroke, sized to sit on the 50–90 staff with its curl around the G line. */
const TREBLE_CLEF = `
  <g class="clef">
    <path d="M25 83 C18 83 17 74 24 73 C32 72 34 84 27 88 C17 93 8 85 11 74
             C14 64 28 58 30 44 C31 34 26 28 23 34 C19 42 21 60 23 75
             C25 90 26 100 25 106 C24 113 14 113 15 106" />
    <circle cx="18" cy="106" r="3.2" />
    <text x="21" y="125" text-anchor="middle">8</text>
  </g>`;

const ACCIDENTAL_GLYPH = { '#': '♯', b: '♭', '': '' } as const;

/** Sharp drawn as lines, centred on (x, y) so it sits exactly on its line or space. */
const sharpGlyph = (x: number, y: number) => `
  <g class="key-sharp">
    <line x1="${x - 2}" y1="${y - 9}" x2="${x - 2}" y2="${y + 8}" />
    <line x1="${x + 2}" y1="${y - 10}" x2="${x + 2}" y2="${y + 7}" />
    <line class="bar" x1="${x - 4.2}" y1="${y - 1.8}" x2="${x + 4.2}" y2="${y - 4.2}" />
    <line class="bar" x1="${x - 4.2}" y1="${y + 4.2}" x2="${x + 4.2}" y2="${y + 1.8}" />
  </g>`;

/** Flat drawn as a stem and bowl, with the bowl centred on its line or space. */
const flatGlyph = (x: number, y: number) => `
  <path class="key-flat" d="M${x - 3} ${y - 13} V${y + 4.5} C${x + 2} ${y + 2} ${x + 5.5} ${y - 1.5} ${x + 3.5} ${y - 3.5}
    C${x + 2} ${y - 5} ${x - 1} ${y - 3.5} ${x - 3} ${y - 0.5}" />`;

function keySignatureMarkup(key: KeySignature): string {
  return `<g class="key-signature">${key.letters
    .map((letter, i) => {
      const x = KEY_X + i * KEY_GAP;
      const y = yFor(keySignaturePosition(key.type, letter));
      return key.type === '#' ? sharpGlyph(x, y) : flatGlyph(x, y);
    })
    .join('')}</g>`;
}

export interface StaffOptions {
  /**
   * Show the note's sharp or flat in a key signature by the clef instead of beside the note.
   * The staff keeps room for seven symbols so it stays the same size from note to note.
   */
  keySignature?: KeySignature | null;
}

/** SVG markup for a guitar (octave-down treble) staff showing one quarter note. */
export function staffSvg(note: StaffNote | null, label = 'Treble clef staff', options: StaffOptions = {}): string {
  const useKey = 'keySignature' in options;
  const noteX = useKey ? KEY_NOTE_X : NOTE_X;
  const width = noteX + (WIDTH - NOTE_X);
  const lines = [0, 2, 4, 6, 8]
    .map((p) => `<line x1="4" y1="${yFor(p)}" x2="${width - 4}" y2="${yFor(p)}" />`)
    .join('');
  return `
    <svg class="staff" viewBox="0 0 ${width} ${HEIGHT}" role="img" aria-label="${label}">
      <g class="staff-lines">${lines}</g>
      ${TREBLE_CLEF}
      ${options.keySignature ? keySignatureMarkup(options.keySignature) : ''}
      ${note ? noteMarkup(note, noteX, !useKey) : ''}
    </svg>`;
}

function noteMarkup(note: StaffNote, NOTE_X: number, showAccidental: boolean): string {
  const p = note.staffPosition;
  const y = yFor(p);
  const ledgers: number[] = [];
  for (let l = -2; l >= p; l -= 2) ledgers.push(l);
  for (let l = 10; l <= p; l += 2) ledgers.push(l);

  // Stems point up for notes below the middle line, down from it and above.
  const stemUp = p < 4;
  const stem = stemUp
    ? `<line class="stem" x1="${NOTE_X + 5.6}" y1="${y - 1}" x2="${NOTE_X + 5.6}" y2="${y - STEM_LENGTH}" />`
    : `<line class="stem" x1="${NOTE_X - 5.6}" y1="${y + 1}" x2="${NOTE_X - 5.6}" y2="${y + STEM_LENGTH}" />`;

  return `
    <g class="note">
      ${ledgers.map((l) => `<line class="ledger" x1="${NOTE_X - 11}" y1="${yFor(l)}" x2="${NOTE_X + 11}" y2="${yFor(l)}" />`).join('')}
      ${showAccidental && note.accidental ? `<text class="accidental" x="${NOTE_X - 16}" y="${y}">${ACCIDENTAL_GLYPH[note.accidental]}</text>` : ''}
      <ellipse class="notehead" cx="${NOTE_X}" cy="${y}" rx="6.2" ry="4.6" transform="rotate(-20 ${NOTE_X} ${y})" />
      ${stem}
    </g>`;
}
