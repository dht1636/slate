# Product

## Register

product

## Users

A single power user — the developer/professional who owns this machine — juggling many concurrent work projects. They live in a keyboard-driven, multi-window desktop environment (editors, terminals, IDEs) and switch context between projects constantly. When they reach for Slate they are mid-task: capturing a decision, drafting a spec, pasting a code snippet, or pulling up an existing note for reference. Speed of capture and speed of retrieval matter more than onboarding or discoverability. They are fluent in tools like Obsidian, Linear, and their IDE, and expect the same fluency here.

## Product Purpose

Slate is a lightweight, native desktop notes app for developers and power users who juggle many projects. It exists because general note apps force you to file before you write — Notion is heavy, wikis are sterile, and neither feels fast when you're mid-task.

**Identity:** type anywhere, press one key, and the app does the filing, finding, and switching for you.

Two first-class surfaces:

1. **Intelligent scratch pad** — the default capture surface, not attached to any project. Write freely; **highlight a selection** and press `⌘S` / `Ctrl+S` to send it to a project note (compact fuzzy picker — note or `project/title` to create). Routing from scratch **copies** and leaves a clickable mono stamp (`→ project / note`); routing note-to-note **moves**. Erase with **Sweep routed** or **Clear all** — filed copies stay in their homes.
2. **Open overlay (`⌘O` / `Ctrl+O`)** — fuzzy entry for notes, projects, collections, and commands. The dock is a minimal context strip; the overlay is the teleporter. Shortcuts display in IBM Plex Mono so the UI teaches the keyboard map.

Success is when capturing or finding a note is faster than reaching for any alternative, without taking hands off the keyboard.

## Brand Personality

Precise, engineered, quietly confident. Three words: **focused, fast, deliberate.** The voice is a sharp tool, not a friendly assistant — no hand-holding, no decoration for its own sake. Dark by default, the way a developer's environment is. Power-user energy: keyboard-first, dense where density earns its place, calm where the writing surface needs to breathe. One restrained signature detail carries the identity; everything else gets out of the way.

## Anti-references

- **Corporate / sterile** — Microsoft Office, Confluence, SharePoint. Gray, joyless, enterprise-committee design. Slate should never feel like software someone was forced to use.
- **Generic AI / SaaS** — the default purple-gradient, rounded-card, cream-background, hero-metric look that could be any startup. No gradient text, no glassmorphism-for-flavor, no identical card grids.
- Maximalist clutter (every toolbar and badge visible at once) and toy-like over-animation are also out, though they were secondary concerns.

## Design Principles

1. **The tool disappears into the task.** Chrome recedes; the note is the subject. Toolbars and panels earn their pixels or hide. Earned familiarity over invented affordances.
2. **Keyboard-first, fast.** Every primary action has a shortcut; the palette shows chords in mono. Motion is 150–250ms and conveys state, never choreography.
3. **Write first, file after.** Capture never waits on a destination. Routing is a second beat, not a gate.
4. **One signature, applied sparingly.** Monospaced metadata (IBM Plex Mono) and a single cool-blue accent. Distinctiveness lives in restraint.
5. **Density where it helps, calm where it counts.** Palette lists can be dense; the writing surface stays quiet and generous.
6. **Native and snappy.** Instant launch, instant switch, respects system conventions — not a website in a window.

## Accessibility & Inclusion

WCAG AA as the floor: body text ≥4.5:1, large text ≥3:1, including in both dark and light themes. Full keyboard navigation with visible focus states (a keyboard-first product cannot have keyboard-inaccessible controls). Respect `prefers-reduced-motion` with a crossfade/instant fallback for every animation. No known individual accommodations beyond standard best practice.
