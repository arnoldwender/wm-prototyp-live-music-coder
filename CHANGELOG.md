# Changelog

Notable changes to [Live Music Coder](https://live-music-coder.pro).

Coverage gap: releases v1.0.3 ("Piano Roll, MIDI & Fixes") and v1.1.0 ("Security
hardening, a11y, type safety") shipped without entries in the source library, so
they are absent below. The header used to claim every notable change was
documented here; it does not, and inventing entries after the fact would be
worse than saying so.

This file is auto-generated from `src/data/changelog-library.ts` — do not edit manually.
Run `npx tsx scripts/sync-changelog.ts` to regenerate.

The format follows [Keep a Changelog](https://keepachangelog.com/).

## [1.4.1] - 2026-12-08

### Security

- **Desktop IPC and storage hardening, web security headers, WCAG 2.2 reflow fixes, and faster catalog pages** — Hardened the macOS Electron desktop app with atomic `0600` config storage and schema

## [1.4.0] - 2026-11-19

### Release

- **First-party FluidR3 GM SoundFonts, unified synth audio bus, persistent graph, and phase Clock Sync** — All 125 General MIDI SoundFont instruments (`gm_*`) now load through the first-party

## [1.3.3] - 2026-11-16

### Security

- **Gist uploads ask before they send, dialogs keep the keyboard, and a new app icon** ([#109](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/109)) — The desktop app asks before it sends anything to GitHub, and the question

## [1.3.2] - 2026-11-15

### Security

- **Credential isolation, Electron fuses, WCAG 2.2 AA, and first-party sample proxy** ([#105](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/105)) — GitHub Personal Access Tokens are no longer stored in browser Web Storage.

## [1.3.1] - 2026-08-17

### Fixed

- **A failed update always says so now** — 1.3.0 added a dialog for updates that fail after being announced, but it

## [1.3.0] - 2026-08-17

### Added

- **Named parameters are live, MIDI Learn drives them, and Strudel gets a real graph** — createParams() returned a plain number snapshotted at evaluation time, so

## [1.2.0] - 2026-08-17

### Security

- **Security release — arbitrary file write, navigation and permission guards** — SECURITY: every previous desktop build could be made to write an attacker-

### Added

- **Synth UI Phase 2 — Knob, FilterCurve, FilterControl** ([#46](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/46)) — Added three new components: a Knob atom (SVG 270° arc, pointer-drag coarse,
- **Synth UI Phase 1 — VirtualKeyboard, OscillatorSelector, SynthPanel** ([#45](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/45)) — Added an on-screen virtual keyboard and synth controls panel.

## [1.0.2] - 2026-04-11

### Added

- **MIDI keyboard input via @strudel/midi CDN** ([#43](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/43)) — Added full MIDI keyboard support through `@strudel/midi` loaded via CDN.
- **Full Strudel feature parity** ([#27](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/27)) — Complete Strudel parity: slider with `sliderWithID` exposed globally,
- **DAW-quality piano roll rewrite** ([#17](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/17)) — Rewrote the piano roll from scratch to match DAW standards.
- **Solo/mute keyboard shortcuts** ([#25](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/25)) — Solo and mute shortcuts wired into the editor.
- **Clock sync for multi-tab jam sessions** ([#27](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/27)) — Strudel `createParams` and clock sync allow multiple browser
- **Live mode 150ms, download code, MIDI CC monitor** ([#31](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/31)) — Live evaluation debounce reduced to 150ms for near-instant
- **7 visualizers: punchcard, spiral, pitchwheel added** ([#21](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/21)) — The visualizer dashboard now has 7 Canvas 2D renderers:
- **Settings panel with 4 themes, vim mode, zen mode** ([#22](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/22)) — New settings panel with 4 editor themes, configurable font size,
- **Console panel, sample import, gamepad API** ([#20](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/20)) — Added three new modules: a console panel for `console.log` output
- **i18n: Sessions pages translated to DE/EN/ES** — All hardcoded strings in the Sessions listing and detail pages

### Content

- **190+ code examples across all engines** ([#34](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/34)) — The example library now contains over 190 patterns: 7 MIDI input,
- **43 curated sessions across 10 genres** ([#16](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/16)) — Built a library of 43 AI-composed live coding sessions spanning

### Fixed

- **CSP fix for AudioWorklet and inline widgets** ([#30](https://github.com/arnoldwender/wm-prototyp-live-music-coder/pull/30)) — Fixed Content Security Policy to allow `data:` URIs required by
- **Editor handoff fix — router state replaces URL hash** — HashRouter was clobbering the code fragment when navigating from

### Release

- **v1.0.2 — Sessions, i18n, Electron UX fixes** — Sessions collection with curated AI-composed live coding pieces.

## [1.0.1] - 2026-04-09

### Release

- **v1.0.1 — Electron 41, security hardening** — Upgraded Electron 33 to 41 (fixes 17 CVEs). Fixed 11 production

### Fixed

- **Electron 33 to 41 upgrade — 17 CVEs fixed** — Security upgrade from Electron 33 to 41, resolving 17 known

## [1.0.0] - 2026-04-09

### Release

- **v1.0.0 — Initial public release** — First public release of Live Music Coder: a browser-based and

---

Copyright (c) 2026 [Arnold Wender](https://arnoldwender.com) / [Wender Media](https://www.wendermedia.com)
