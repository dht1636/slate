# Logo sting intro — design

**Status:** Approved (2026-07-17)

## Goal

Replace the filler brand beat in `Intro` with the official `logo-sting` boot composition (~3.5s), then show the existing “Where to start” pick UI.

## Approach

Copy `logo-sting/src/*` into `src/logo-sting/`, add `gsap`, run via a React `BootSting` wrapper. No HyperFrames rebuild.

## Behavior

- **Theme:** Follow app light/dark (`useTheme` / `data-theme`). Transparent scene over intro `--bg`.
- **Reduced motion:** Skip to final lockup (or advance immediately), then pick UI.
- **Handoff:** On timeline complete (`slate-boot-complete` / callback) → `phase: "pick"`.
- **Scope:** Brand phase only; pick UI unchanged.

## Fixes while vendoring

- Restore missing `.slate-lockup__icon` selector in CSS.
- Ensure transparent + light sets light ink explicitly.
