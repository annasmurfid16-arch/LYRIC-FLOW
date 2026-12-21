# LYRIC-FLOW Desktop (Windows)

LYRIC-FLOW now includes an Electron desktop shell with a floating desktop widget.

## Run locally

1. Install Node.js 20 or newer.
2. Clone this repository and open its folder in a terminal.
3. Run `npm install`.
4. Run `npm run desktop:dev`.

The desktop app opens its main player and a floating widget. The widget stays above other windows, starts at the lower-right of the primary display, and becomes compact after 8 seconds without pointer interaction.

## Build a Windows installer

Run:

```bash
npm run desktop:build
```

The installer is generated under `release/`.

A Windows installer is also built by the **Build LYRIC-FLOW for Windows** GitHub Actions workflow. Open the workflow run and download the `LYRIC-FLOW-Windows-Installer` artifact.

## Shortcuts

- `Ctrl + Shift + F`: open the full floating window.
- `Ctrl + Shift + W`: show the desktop widget.
- `Ctrl + Shift + M`: hide or show the widget.

The desktop widget receives the active song, playback position, mood, and current lyric from the main LYRIC-FLOW player. Audio remains owned by the main player window; the widget sends playback commands to it.
