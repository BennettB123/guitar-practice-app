import type { GameOptions } from '../shared/gameOptions';
import { createNoteOptions } from '../shared/noteOptions';

export const NOTE_FINDER_SETTINGS_KEY = 'guitar-practice.note-finder.settings';

export const noteFinderOptions: GameOptions = {
  mount: createNoteOptions({
    storageKey: NOTE_FINDER_SETTINGS_KEY,
    stringSelection: true,
  }),
  answerButtons: false,
};
