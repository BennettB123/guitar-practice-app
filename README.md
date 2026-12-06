# Guitar Practice
A mobile-first web app with practice modes and games for guitar.


## Modes
### With Guitar
These listen to your guitar through the microphone.

- **Play Note by String**: Play the named note on the given string, for example B♭ on the A string.
- **Play Note on Clef**: Play the note shown on the treble clef staff. It has to be the exact octave, from the open low E up to the 12th fret on the high E.

### Without Guitar
- **Identify Note on Fretboard**: Name the note marked by a dot on the fretboard. The neck can be shown vertically, horizontally, or just as text.
- **Identify Note on Clef**: Name the note shown on the treble clef staff.
- **Interval Training**: Name the note an interval above a starting note, for example "Minor 3rd of C" is E♭.


## Getting started
```sh
npm install
npm run dev        # http://localhost:5173 (localhost counts as secure, so the mic works)
npm run dev:phone  # HTTPS on your LAN for testing on a phone
npm test           # unit tests (Vitest)
npm run build      # type-check + production build
```

Browsers only allow microphone access over HTTPS or on localhost. `npm run dev:phone` serves the app over HTTPS with a self-signed certificate. On the phone, open the `https://<your-ip>:5173` address that the command prints, accept the certificate warning, and then tap **Start listening**.
