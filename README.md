# Phosphor Pad & Key-Click

A quiet, tactile CRT-style monospace pad with optional synthesized key-clicks, amber/green phosphor modes, and local-only saving.

**Live site:** https://calliedaduck.github.io/callie-phosphor-pad/

## Features

- **Zero dependencies:** Plain HTML, CSS, and JavaScript with no build step.
- **Local-only storage:** Notes and display preferences are saved automatically in your browser's `localStorage`.
- **Synthesized key-clicks:** Optional Web Audio API mechanical switch sounds (no external audio files).
- **CRT display modes:** Switch between warm amber and classic green phosphor, with toggleable scanlines.
- **Plain-text export:** Download your current note as a `.txt` file at any time.

## Controls

All controls sit on the monitor chin below the screen:

- **Phosphor (`Amber` / `Green`):** Toggles the screen phosphor color.
- **Scanlines (`On` / `Off`):** Toggles the subtle CRT scanline overlay.
- **Key-Click (`On` / `Off`):** Enables or mutes synthesized mechanical key-clicks.
- **Export `.txt`:** Downloads the current pad contents as `phosphor-pad-YYYY-MM-DD.txt`.
- **Clear:** Clears the pad after a confirmation prompt.

## Keyboard & Saving

- **Auto-save:** Typing saves automatically to `localStorage` after a brief pause. The status indicator in the top-right of the screen shows `LOCAL READY` / `SAVED LOCAL`.
- **Standard editing:** Uses native browser textarea editing, selection, and clipboard shortcuts (`Ctrl`/`Cmd` + `C`, `V`, `X`, `Z`, `A`).
- **Audio activation:** Browser audio initializes on your first keypress or button click when Key-Click is enabled.

## GitHub Pages Usage

This project is ready for static hosting with `index.html` at the repository root:

1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch** and choose `main` (`/ (root)`).
4. Save and wait a moment for the site to publish at `https://<username>.github.io/<repo-name>/`.

## Files

- `index.html` — Monitor frame, screen layout, and control bar.
- `style.css` — Beige plastic bezel, phosphor themes, scanlines, and responsive layout.
- `app.js` — Web Audio key-click synthesis, `localStorage` persistence, counters, and `.txt` export.
