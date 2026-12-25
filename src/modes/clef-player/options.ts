import type { GameOptions } from '../shared/gameOptions';
import { createNoteOptions } from '../shared/noteOptions';

export const CLEF_PLAYER_SETTINGS_KEY = 'guitar-practice.clef-player.settings';

export const clefPlayerOptions: GameOptions = {
  mount: createNoteOptions({
    storageKey: CLEF_PLAYER_SETTINGS_KEY,
  }),
  answerButtons: false,
};
