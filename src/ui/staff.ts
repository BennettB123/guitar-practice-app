import type { StaffNote } from '../music/staff';

/** Half the distance between two staff lines, in SVG units. */
const STEP = 5;
const TOP_LINE_Y = 50;
const WIDTH = 150;
const HEIGHT = 140;
const NOTE_X = 98;
const STEM_LENGTH = 35;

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

/** SVG markup for a guitar (octave-down treble) staff showing one quarter note. */
export function staffSvg(note: StaffNote | null, label = 'Treble clef staff'): string {
  const lines = [0, 2, 4, 6, 8]
    .map((p) => `<line x1="4" y1="${yFor(p)}" x2="${WIDTH - 4}" y2="${yFor(p)}" />`)
    .join('');
  return `
    <svg class="staff" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${label}">
      <g class="staff-lines">${lines}</g>
      ${TREBLE_CLEF}
      ${note ? noteMarkup(note) : ''}
    </svg>`;
}

function noteMarkup(note: StaffNote): string {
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
      ${note.accidental ? `<text class="accidental" x="${NOTE_X - 16}" y="${y}">${ACCIDENTAL_GLYPH[note.accidental]}</text>` : ''}
      <ellipse class="notehead" cx="${NOTE_X}" cy="${y}" rx="6.2" ry="4.6" transform="rotate(-20 ${NOTE_X} ${y})" />
      ${stem}
    </g>`;
}
