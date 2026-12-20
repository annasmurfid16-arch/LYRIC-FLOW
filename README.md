# LYRIC FLOW

A cinematic music player concept that combines local audio playback, synchronized lyrics, and mood-driven visual storytelling.

## Current prototype (v0.1.0)

- React + Vite application.
- Local audio selection and playback (audio remains in the browser).
- Seek, skip, play/pause, and volume controls.
- Timestamp-driven **illustrative demo lyrics** to demonstrate synchronization.
- Mood presets: Dreamy, Melancholic, Romantic, and Electric.
- Animated visual orb and sound-bar motion.
- Responsive layout and fullscreen mode.

> Important: the included lyric lines are original placeholder copy. They are not fetched lyrics and do not automatically match the selected audio. Mood presets are manual in this prototype; automatic audio/AI mood analysis is not implemented yet.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Roadmap

1. Read and parse user-provided LRC files for accurate line timestamps.
2. Add an optional word-level timestamp format where licensed data is available.
3. Replace the placeholder visual orb with a Three.js scene system.
4. Add Web Audio API analysis for real amplitude and beat-reactive animation.
5. Add mood classification and scene selection; keep manual mood controls as overrides.
6. Add a rights-compliant lyrics provider and source attribution.
7. Evaluate backend needs before adding Supabase; local playback should remain private by default.

## Tech stack

- React 18
- Vite 6
- Lucide React
- Three.js (planned for the next visual scene iteration)

## Copyright and platform note

Only display lyrics that the user supplies or that are provided by a source whose terms permit the intended use. LYRIC FLOW is not a Spotify streaming client.