import { formatChord } from "./lib/keys";

/** Static command metadata — run handlers are wired by the app shell. */
export type CommandId =
  | "palette"
  | "route"
  | "cheatsheet"
  | "scratch"
  | "next-note"
  | "prev-note"
  | "new-note"
  | "new-project"
  | "toggle-theme"
  | "sweep-routed"
  | "clear-scratch"
  | "delete-note";

export interface CommandDef {
  id: CommandId;
  label: string;
  /** Chord parts for formatChord, e.g. ["mod", "K"] */
  keys?: string[];
  /** Hide from palette command section (still in cheat sheet if keys set). */
  paletteHidden?: boolean;
}

export const COMMANDS: CommandDef[] = [
  { id: "palette", label: "Open notes and projects", keys: ["mod", "O"], paletteHidden: true },
  { id: "route", label: "Send selection to note", keys: ["mod", "S"], paletteHidden: true },
  { id: "cheatsheet", label: "Keyboard shortcuts", keys: ["mod", "Shift", "S"] },
  { id: "scratch", label: "Jump to scratch pad", keys: ["mod", "0"] },
  { id: "next-note", label: "Next note", keys: ["mod", "Shift", "]"] },
  { id: "prev-note", label: "Previous note", keys: ["mod", "Shift", "["] },
  { id: "new-note", label: "New note", keys: ["mod", "N"] },
  { id: "new-project", label: "New project", keys: ["mod", "Shift", "N"] },
  { id: "toggle-theme", label: "Toggle theme" },
  { id: "sweep-routed", label: "Sweep routed from scratch" },
  { id: "clear-scratch", label: "Clear scratch pad" },
  { id: "delete-note", label: "Delete current note" },
];

export function shortcutLabel(cmd: CommandDef): string | null {
  if (!cmd.keys?.length) return null;
  return formatChord(...cmd.keys);
}

/** Display chord for opening the shortcuts sheet. */
export function cheatsheetChord(): string {
  return formatChord("mod", "Shift", "S");
}
