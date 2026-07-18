# Design

Visual system for **Slate**. Monochrome, typography-first — closer to iA Writer than to Obsidian/Linear.

## Theme & Mood

Dark by default, with a paper-white light mode that gets equal care. Surfaces are **pure grayscale** — no cool cast, no warm tint, no ambient glow. One living color: a **cool blue** reserved for the caret, the active-item tick, focus rings, and selection wash. Syntax highlighting in code blocks is the only other intentional color on the page.

**Scene sentence:** a developer mid-task, IDE open, dropping a decision into Slate without looking up — the app must vanish into the writing, never announce itself with chrome or glow.

**Reference:** iA Writer — typography is the interface; materials are flat; one tiny color pulse; everything else is ink hierarchy.

## Signature

**Monospaced metadata in IBM Plex Mono.** Project tags, note counts, timestamps, keyboard hints — all Plex Mono. UI and prose use the system sans. In a monochrome system this signature carries more weight (nothing competes with it). The blue accent is a 2px caret and a 2px active-item left tick — never large fills.

## Color

OKLCH throughout. Tokens flip by `[data-theme]`. Dark is `:root` default.

### Accent usage rule

Blue appears **only** at:

1. Writing caret (`caret-color`)
2. Active-item left tick (sidebar / note list)
3. `:focus-visible` ring
4. Selection / highlight wash (`--accent-wash`)
5. Clickable route stamps on the scratch pad

Primary buttons and filled CTAs use **ink-on-bg** (high contrast), not accent fill. Links in prose may use accent for scanability.

### Dark (default)

| Token | OKLCH | Role |
|---|---|---|
| `--bg` | `oklch(0.15 0 0)` | App background |
| `--surface` | `oklch(0.19 0 0)` | Panels, hover, code chrome |
| `--elevated` | `oklch(0.23 0 0)` | Popovers, floatbar, dialogs |
| `--border` | `oklch(0.30 0 0)` | Hairline dividers |
| `--border-strong` | `oklch(0.38 0 0)` | Emphasized edges |
| `--ink` | `oklch(0.94 0 0)` | Primary text |
| `--ink-muted` | `oklch(0.68 0 0)` | Secondary / metadata |
| `--ink-faint` | `oklch(0.52 0 0)` | Disabled, placeholders |
| `--accent` | `oklch(0.72 0.14 250)` | Cool blue — caret / tick / focus |
| `--accent-hover` | `oklch(0.78 0.13 250)` | Accent hover |
| `--accent-wash` | `oklch(0.72 0.14 250 / 0.14)` | Selection / mark |

### Light (paper)

| Token | OKLCH | Role |
|---|---|---|
| `--bg` | `oklch(0.99 0 0)` | Paper white |
| `--surface` | `oklch(0.97 0 0)` | Panels |
| `--elevated` | `oklch(1 0 0)` | Popovers |
| `--border` | `oklch(0.90 0 0)` | Hairlines |
| `--border-strong` | `oklch(0.80 0 0)` | Emphasized edges |
| `--ink` | `oklch(0.18 0 0)` | Primary text |
| `--ink-muted` | `oklch(0.42 0 0)` | Secondary |
| `--ink-faint` | `oklch(0.58 0 0)` | Disabled |
| `--accent` | `oklch(0.55 0.16 250)` | Cool blue (AA on paper) |
| `--accent-hover` | `oklch(0.48 0.17 250)` | Accent hover |
| `--accent-wash` | `oklch(0.55 0.16 250 / 0.12)` | Selection / mark |

Elevation: `--elev-shadow` — one small layered shadow + hairline for popovers and dialogs. No glow tokens. No glass tokens. No ambient gradients.

### Semantic

`--success`, `--warning`, `--danger` for status only — icons/text/borders, never large fills.

## Typography

- **Sans:** system stack (`-apple-system`, SF Pro, `system-ui`).
- **Mono (signature + code):** IBM Plex Mono via `@fontsource`.
- Prose: `--text-prose` 1.125rem, line-height ~1.75.
- Column: `--editor-col: min(92vw, 46rem)` — a true reading measure.

| Step | Size | Use |
|---|---|---|
| `--text-xs` | 0.75rem | Metadata, mono labels |
| `--text-sm` | 0.8125rem | Dense UI |
| `--text-base` | 0.9375rem | UI default |
| `--text-lg` | 1.125rem | Section headers |
| `--text-xl` | 1.375rem | Empty-state titles |
| `--text-2xl` | 1.75rem | Note title |

## Spacing & Radius

- Spacing: 4px base — `4, 8, 12, 16, 24, 32, 48`.
- Radius: `--r-sm 4px`, `--r-md 6px`, `--r-lg 10px`. Prefer `--r-md` for chrome; avoid pill shapes.
- Separators: 1px hairlines. Active state: **2px blue left tick**, not side-stripe washes.

## Motion

- 120–250ms; `cubic-bezier(0.22, 1, 0.36, 1)`. No bounce.
- State only: palette open/close, note crossfade, list enter. No page-load choreography, no glow pulses.
- **Context strip quiet mode:** fades to ~28% opacity while typing (Motion-driven); returns on strip hover/focus or after idle. Disabled under `prefers-reduced-motion` (always visible).
- Intro: short brand beat (~900ms), then **Open scratch pad** (with Mod+0) as the primary path and a fuzzy go/create field for projects or `project/note` — fade exit, no orb/blur/scale dive.

## Components

- **Buttons:** primary = ink fill on bg; secondary = hairline; ghost = transparent → surface hover.
- **Editor-first shell + context strip.** Bottom-center mono readout of current location (`project / note · 2/7` or `scratch`); click opens the command palette. Theme toggle lives top-left.
- **Open overlay (`⌘O` / `Ctrl+O`):** fuzzy entry for notes, projects, collections, and commands. Empty query shows recents. Commands display shortcut chords in Plex Mono.
- **Send selection (`⌘S` / `Ctrl+S`):** highlight text, then a compact go/create picker (same pattern as intro) — note, or `project/title` to create.
- **Route stamps:** mono receipts on scratch (`→ project / note`, clickable) and provenance on arrival (`← scratch · Jul 17`). Accent only on clickable route stamps.
- **Cheat sheet (`⌘⇧S` / `Ctrl+Shift+S`):** full keymap from the command registry; hinted once on first launch after intro. Also available as a quiet text link in the editor corner.
- Confirms: `--elevated` + `--elev-shadow` + hairline. No backdrop blur.
- Empty states teach (shortcut + action), never blank.

## Z-index

`--z-dropdown: 100`, `--z-sticky: 200`, `--z-scrim: 240`, `--z-floatbar: 250`, `--z-pop: 260`, `--z-modal-backdrop: 300`, `--z-modal: 400`, `--z-toast: 500`, `--z-tooltip: 600`, `--z-intro: 700`.

## Bans (enforced)

- Glassmorphism, backdrop-blur materials, sheen/specular overlays
- Ambient radial glows, accent glows, drop-shadow blooms
- Amber/warm accent fills; accent as large button fills
- Gradient text, cream body backgrounds, identical card grids
- Decorative motion (bounce, elastic, blur-scale exits)
- Corporate-sterile gray *without* typographic personality — the mono voice is mandatory
- Separate browse popovers that duplicate palette behavior
