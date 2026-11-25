# Guitar Practice

A mobile-first web app with practice modes and games for guitar. It also works on desktop.

## Modes

- **Play the Note**: The app asks you to play a note on a specific string, for example "Play B♭ on the A string". It listens through the microphone and plays a chime with a green ✓ when you play the right note, or a buzz with a red ✗ when you play the wrong one. With **Natural notes only** turned on, it asks only for A–G. With it off, it can also ask for sharps and flats, and it may write the same note either way (A♯ or B♭). Enharmonic equivalents match, and octave doesn't matter.
- **Note Identifier**: The app shows a 12-fret, 6-string fretboard with a blue dot on a random string and fret. Tap the note's name in the buttons at the bottom of the screen. A right answer plays a chime with a green ✓ and moves to a new position. A wrong answer plays a buzz with a red ✗ and you can try again. With **Natural notes only** turned on, the dot lands only on A–G. With it off, the dot can land on a sharp or flat too, and a second row of buttons appears (A♯/B♭, C♯/D♭, …). Any spelling of the note counts as correct.
## Getting started

```sh
npm install
npm run dev        # http://localhost:5173 (localhost counts as secure, so the mic works)
npm run dev:phone  # HTTPS on your LAN for testing on a phone
npm test           # unit tests (Vitest)
npm run build      # type-check + production build
```

Browsers only allow microphone access over HTTPS or on localhost. `npm run dev:phone` serves the app over HTTPS with a self-signed certificate. On the phone, open the `https://<your-ip>:5173` address that the command prints, accept the certificate warning, and then tap **Start listening**.

## Project structure

```
src/
  main.ts, router.ts, home.ts   app shell, hash router, home screen grid
  audio/                        pitch detection (YIN), note listener, mic engine, sounds
  music/notes.ts                note names, pitch classes, frequency↔note, guitar strings
  modes/registry.ts             list of modes shown on the home grid
  modes/shared/                 settings page and settings store shared by modes
  modes/note-finder/            Play the Note game and prompt generator
  modes/note-identifier/        Note Identifier game and fretboard position generator
  ui/feedback.ts                shared ✓/✗ feedback overlay
tests/                          Vitest unit tests
```

### Adding a new mode

1. Create `src/modes/<your-mode>/index.ts` that exports a `PracticeMode` (title, tagline, icon, entry path and routes).
2. Add the mode to `MODES` in `src/modes/registry.ts`. The home grid and router pick it up automatically.
