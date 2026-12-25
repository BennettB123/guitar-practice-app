import type { GameOptions } from '../shared/gameOptions';
import { createNoteOptions } from '../shared/noteOptions';

export const CLEF_IDENTIFIER_SETTINGS_KEY = 'guitar-practice.clef-identifier.settings';

export const clefIdentifierOptions: GameOptions = {
  mount: createNoteOptions({
    storageKey: CLEF_IDENTIFIER_SETTINGS_KEY,
    keySignatureOption: true,
  }),
  answerButtons: true,
};
