# Guitar Practice
A mobile-first web app with practice modes and games for guitar.

<p align="center">
  <img src=".assets/home.jpg" alt="Home screen with the With Guitar and Without Guitar game sections" height="520" />
  &nbsp;
  <img src=".assets/play-note-on-clef.jpg" alt="Play Note on Clef: a note on the treble clef to play on the guitar" height="520" />
  &nbsp;
  <img src=".assets/identify-note-on-fretboard.jpg" alt="Identify Note on Fretboard in vertical mode, with a dot on the B string, 3rd fret" height="520" />
</p>


## Modes
### With Guitar
These listen to your guitar through the microphone.

- **Play Note by String**: Play the named note on the given string, for example B♭ on the A string.
- **Play Note on Clef**: Play the note shown on the treble clef staff. It has to be the exact octave, from the open low E up to the 12th fret on the high E.

### Without Guitar
- **Identify Note on Fretboard**: Name the note marked by a dot on the fretboard. The neck can be shown vertically, horizontally, or just as text.
- **Identify Note on Clef**: Name the note shown on the treble clef staff.
- **Interval Training**: Name the note an interval above a starting note, for example "Minor 3rd of C" is E♭.
- **Interval Ear Training**: Hear two notes and name the interval between them. Choose which of the 12 intervals to include (with quick picks for the major and natural minor scales), whether they only go upward, and whether they can span two octaves. Notes stay between C4 and C6.

### Study
- **Learn the Fretboard**: See every note on the neck up to the 12th fret. Show natural notes only, or color the notes by scale degree from a root note you pick.


## Getting started
```sh
npm install
npm run dev        # http://localhost:5173 (localhost counts as secure, so the mic works)
npm run dev:phone  # HTTPS on your LAN for testing on a phone
npm test           # unit tests (Vitest)
npm run build      # type-check + production build
```

Browsers only allow microphone access over HTTPS or on localhost. `npm run dev:phone` serves the app over HTTPS with a self-signed certificate. On the phone, open the `https://<your-ip>:5173` address that the command prints, accept the certificate warning, and then tap **Start listening**.
