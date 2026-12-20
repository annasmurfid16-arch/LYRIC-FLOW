# LYRIC FLOW

A cinematic music player concept that combines local audio playback, timestamped lyrics, and mood-driven visual storytelling.

## Current prototype (v0.2.0)

- React + Vite application.
- Local audio selection and playback; audio stays in the browser.
- Seek, skip, play/pause, and volume controls.
- Load a user-provided `.lrc` file and synchronize lyric lines against the audio playhead.
- Illustrative demo lyrics when no LRC file is loaded.
- Web Audio API analyser drives the orb scale and visualizer intensity from the actual audio signal.
- Mood presets: Dreamy, Melancholic, Romantic, and Electric.
- Responsive layout and fullscreen mode.

> Important: demo lyric lines are original placeholder copy, not lyrics detected from the selected audio. Accurate lyric sync requires a matching timestamped LRC file. Mood selection is still manual; AI mood analysis and cinematic scene changes are not implemented yet.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## How to test lyric sync

1. Select a local audio file.
2. Select **Load .LRC lyrics** and choose a timestamped LRC file for that exact recording.
3. Press play. The active lyric line follows the audio timestamp.
4. Use the seek bar to test synchronization at different points.

The parser supports standard line-level LRC timestamps such as `[00:12.50]Lyric line`. Word-level karaoke timestamps are not implemented yet.

## Roadmap

1. Add enhanced LRC word-level timestamp support where available and permitted.
2. Replace the abstract orb with Three.js cinematic scenes.
3. Map audio features (energy, spectral balance, beat/onsets) to scene movement and transitions.
4. Add mood classification and scene selection; retain manual mood controls as overrides.
5. Add a rights-compliant lyrics provider and source attribution.
6. Evaluate backend needs before adding Supabase; local playback should remain private by default.

## Tech stack

- React 18 + Vite 6
- Lucide React
- Web Audio API (active audio analysis)
- Three.js (dependency included; cinematic scene implementation planned)

## Copyright and platform note

Only display lyrics that the user supplies or that are provided by a source whose terms permit the intended use. LYRIC FLOW is not a Spotify streaming client.
