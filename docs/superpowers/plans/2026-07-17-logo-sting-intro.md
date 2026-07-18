# Logo Sting Intro Implementation Plan

> **For agentic workers:** Tasks below were executed in-session after design approval.

**Goal:** Replace filler Intro brand beat with official logo-sting boot animation, themed to app light/dark.

**Architecture:** Vendor `logo-sting/src` into `src/logo-sting/`, load via GSAP npm + React `BootSting`, hand off to existing pick UI.

**Tech Stack:** React, GSAP 3.14, vendored IIFE sting modules.

## Global Constraints

- Follow app theme (light/dark), transparent over intro `--bg`
- Prefer reduced-motion skip
- No HyperFrames rebuild

---

### Task 1: Vendor sources + GSAP

- [x] Copy `logo-sting/src/*` → `src/logo-sting/`
- [x] `npm install gsap@3.14.2`
- [x] Fix CSS icon selector + transparent light ink
- [x] Init always applies light/dark class with transparent
- [x] Use `globalThis.gsap` for Vite ES module scope

### Task 2: BootSting + Intro wire

- [x] `src/logo-sting/load.ts` side-effect loader
- [x] `src/components/BootSting.tsx`
- [x] `Intro.tsx` brand phase → BootSting → pick
- [x] Intro CSS for full-bleed sting; remove filler mark styles

### Task 3: Verify

- [x] `tsc --noEmit`
- [ ] Manual: launch app, watch sting → “Where to start”; toggle theme and relaunch
