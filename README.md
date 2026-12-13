# CHRONOS

A cinematic, distraction-light 24-hour clock and focus space, built with plain HTML, CSS, and JavaScript.

## Included

- Large live 24-hour clock with local date and timezone detection.
- Fullscreen mode and keyboard shortcuts.
- Three low-distraction scenes: Midnight Lake, Quiet Universe, and Last Light.
- Browser-generated ambient soundscapes: Rain Room, Night Air, and Deep Space.
- 25 / 45 / 60 / 15-minute focus timer with pause, reset, and completion state.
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
- `Esc` — close panels

## Notes

- Audio begins only after a user gesture, as required by browser autoplay policies.
- Spotify opens in a separate tab; a Spotify OAuth/API integration is not configured in this first version.
- Preferences are stored in the current browser using local storage.
