# CHRONOS

A cinematic, distraction-light 24-hour clock and focus space, built with plain HTML, CSS, and JavaScript.

## Included

- Large live 24-hour clock with local date and timezone detection.
- Fullscreen mode and keyboard shortcuts.
- Six low-distraction environments: Midnight Lake, Quiet Universe, Last Light, Rain Window, Aurora Field, and Forest Mist. The scenes use slow CSS motion and remain lightweight.
- Five browser-generated ambient soundscapes: Rain Room, Night Air, Deep Space, Ocean Swell, and Ember Room.
- Focus sessions with 15 / 25 / 45 / 60 / 90-minute presets, custom 5–180-minute durations, deep-focus view, pause, reset, completion state, and local daily totals.
- A private Time Capsule journal with dated entries, recent history, individual deletion, and JSON export.
- Optional Spotify shortcut and local audio-file playback (audio files stay on your device).
- Responsive desktop/mobile layout, saved preferences, and installable Chrome PWA support.
- Static Vercel configuration; no backend, database, API keys, or paid services.

## Run locally

The simplest option is to extract the ZIP and double-click `index.html` to open it in Chrome. For service-worker caching and the installable Chrome app experience, use the local server: on Windows, double-click `START-CHRONOS.bat`.

Or start the server with Python 3:

```bash
python3 -m http.server 4173
```

Open <http://localhost:4173>.

Or use the included npm script:

```bash
npm run dev
```

## Deploy to Vercel

Import the GitHub repository into Vercel. Framework preset: **Other**. Build command: leave empty. Output directory: `.`. Install command: leave empty.

The app is entirely static. Every push to `main` can trigger a Vercel deployment once Git integration is connected.

## Chrome

Open the HTTPS deployment in Chrome. Use the browser's install icon or menu → **Cast, save, and share → Install page as app** (menu wording varies by Chrome version). Fullscreen is also available from the top-right control or the `F` key.

## Shortcuts

- `F` — toggle fullscreen
- `Space` — start/pause focus timer
- `M` — toggle ambient sound
- `S` — open settings
- `D` — toggle deep-focus view
- `Esc` — close panels

## Privacy and storage

- Journal entries, focus totals, and preferences are stored locally in the browser. They are not sent to a server.
- Use **Export your time capsule** in the journal panel to save a portable JSON backup. Clearing browser site data will remove the local copy.

## Notes

- Audio begins only after a user gesture, as required by browser autoplay policies.
- Spotify opens in a separate tab; a Spotify OAuth/API integration is not configured in this first version.
- Preferences are stored in the current browser using local storage.
