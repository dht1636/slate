/** Per-OS modifier labels for shortcuts and cheat sheet. */

export const isMac =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

export const modSymbol = isMac ? "⌘" : "Ctrl";
export const altSymbol = isMac ? "⌥" : "Alt";
export const shiftSymbol = isMac ? "⇧" : "Shift";

/** Format a chord for display, e.g. formatChord("mod", "Shift", "K") → "⌘⇧K" / "Ctrl+Shift+K" */
export function formatChord(...parts: string[]): string {
  const mapped = parts.map((p) => {
    const lower = p.toLowerCase();
    if (lower === "mod" || lower === "meta" || lower === "cmd") return modSymbol;
    if (lower === "shift") return shiftSymbol;
    if (lower === "alt" || lower === "option") return altSymbol;
    if (lower === "escape" || lower === "esc") return "Esc";
    return p.length === 1 ? p.toUpperCase() : p;
  });
  if (isMac) return mapped.join("");
  return mapped.join("+");
}

/** True when the event's primary modifier matches the platform (⌘ on Mac, Ctrl elsewhere). */
export function isMod(e: {
  metaKey: boolean;
  ctrlKey: boolean;
}): boolean {
  return isMac ? e.metaKey : e.ctrlKey;
}
