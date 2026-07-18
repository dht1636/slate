import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FileText, Folder, CornerDownLeft, Command } from "lucide-react";
import { COMMANDS, shortcutLabel, type CommandId } from "../commands";
import { fuzzyFilter } from "../lib/fuzzy";
import { useStore } from "../store";
import { usePalette } from "../palette-context";
import { useTheme } from "../theme";
import { useConfirm } from "../confirm";
import type { ID } from "../types";

type Row =
  | {
      kind: "note";
      id: ID;
      label: string;
      sub: string;
      updatedAt: number;
    }
  | {
      kind: "project";
      id: ID;
      label: string;
      sub: string;
    }
  | {
      kind: "collection";
      id: ID;
      projectId: ID;
      label: string;
      sub: string;
    }
  | {
      kind: "command";
      id: CommandId;
      label: string;
      shortcut: string | null;
    };

interface PaletteProps {
  onOpenCheatSheet: () => void;
  onRunCommand: (id: CommandId) => void;
}

export function Palette({ onOpenCheatSheet, onRunCommand }: PaletteProps) {
  const { open, filter, closePalette } = usePalette();
  const { projects, collections, notes, openNote, openScratch, select } =
    useStore();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActive(0);
      return;
    }
    const t = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(t);
  }, [open]);

  const rows = useMemo((): Row[] => {
    const q = query.trim();
    const out: Row[] = [];

    if (filter !== "projects") {
      const noteRows = notes.map((n) => {
        const proj = projects.find((p) => p.id === n.projectId);
        return {
          kind: "note" as const,
          id: n.id,
          label: n.title || "Untitled",
          sub: proj?.name ?? "—",
          updatedAt: n.updatedAt,
        };
      });
      const picked = q
        ? fuzzyFilter(noteRows, q, (r) => `${r.label} ${r.sub}`, 16).map(
            (h) => h.item,
          )
        : [...noteRows].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 8);
      out.push(...picked);
    }

    if (filter !== "notes") {
      const projRows: Row[] = [
        {
          kind: "project",
          id: "__scratch__",
          label: "Scratch pad",
          sub: "Capture surface",
        },
        ...projects.map((p) => ({
          kind: "project" as const,
          id: p.id,
          label: p.name,
          sub: "Project",
        })),
        ...collections.map((c) => {
          const proj = projects.find((p) => p.id === c.projectId);
          return {
            kind: "collection" as const,
            id: c.id,
            projectId: c.projectId,
            label: c.name,
            sub: proj?.name ?? "Collection",
          };
        }),
      ];
      const picked = q
        ? fuzzyFilter(projRows, q, (r) => `${r.label} ${"sub" in r ? r.sub : ""}`, 12).map(
            (h) => h.item,
          )
        : projRows.slice(0, 10);
      out.push(...picked);
    }

    if (filter === "all") {
      const cmds = COMMANDS.filter((c) => !c.paletteHidden).map((c) => ({
        kind: "command" as const,
        id: c.id,
        label: c.label,
        shortcut: shortcutLabel(c),
      }));
      const picked = q
        ? fuzzyFilter(cmds, q, (r) => r.label, 10).map((h) => h.item)
        : cmds;
      out.push(...picked);
    }

    return out;
  }, [filter, query, notes, projects, collections]);

  useEffect(() => {
    setActive(0);
  }, [query, open]);

  function commit(row: Row) {
    if (row.kind === "note") {
      openNote(row.id);
      closePalette();
      return;
    }
    if (row.kind === "project") {
      if (row.id === "__scratch__") openScratch();
      else select({ kind: "project", projectId: row.id });
      closePalette();
      return;
    }
    if (row.kind === "collection") {
      select({
        kind: "collection",
        projectId: row.projectId,
        collectionId: row.id,
      });
      closePalette();
      return;
    }
    if (row.kind === "command") {
      closePalette();
      if (row.id === "cheatsheet") onOpenCheatSheet();
      else onRunCommand(row.id);
    }
  }

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        closePalette();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((i) => Math.min(i + 1, Math.max(0, rows.length - 1)));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        const row = rows[active];
        if (row) commit(row);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            type="button"
            className="palette-scrim"
            aria-label="Close palette"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            onClick={closePalette}
          />
          <motion.div
            className="palette"
            role="dialog"
            aria-label="Open notes and projects"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="palette-input-row">
              <Command size={16} strokeWidth={1.75} className="palette-icon" />
              <input
                ref={inputRef}
                className="palette-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Go to note, project, or run a command…"
                aria-autocomplete="list"
                aria-controls="palette-list"
              />
              <kbd className="mono palette-esc">Esc</kbd>
            </div>
            <ul id="palette-list" className="palette-list" role="listbox">
              {rows.length === 0 && (
                <li className="palette-empty mono">No matches</li>
              )}
              {rows.map((row, i) => (
                <li
                  key={`${row.kind}-${
                    row.kind === "command" ? row.id : row.id
                  }-${i}`}
                >
                  <button
                    type="button"
                    className="palette-row"
                    role="option"
                    aria-selected={i === active}
                    data-active={i === active || undefined}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => commit(row)}
                  >
                    <span className="palette-row-icon">
                      {row.kind === "command" ? (
                        <CornerDownLeft size={15} strokeWidth={1.75} />
                      ) : row.kind === "note" ? (
                        <FileText size={15} strokeWidth={1.75} />
                      ) : (
                        <Folder size={15} strokeWidth={1.75} />
                      )}
                    </span>
                    <span className="palette-row-text">
                      <span className="palette-row-label">{row.label}</span>
                      {"sub" in row && row.sub && (
                        <span className="palette-row-sub mono">{row.sub}</span>
                      )}
                    </span>
                    {"shortcut" in row && row.shortcut && (
                      <kbd className="mono palette-row-keys">{row.shortcut}</kbd>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/** Thin wrappers kept for App command wiring without circular imports. */
export function usePaletteCommands() {
  const store = useStore();
  const { toggle } = useTheme();
  const { openPalette } = usePalette();
  const confirm = useConfirm();

  return {
    async run(id: CommandId) {
      switch (id) {
        case "palette":
          openPalette({ filter: "all" });
          break;
        case "scratch":
          store.openScratch();
          break;
        case "new-note":
          store.createNote();
          break;
        case "new-project":
          store.createProject();
          break;
        case "toggle-theme":
          toggle();
          break;
        case "sweep-routed":
          store.sweepRouted();
          break;
        case "clear-scratch": {
          const ok = await confirm({
            title: "Clear scratch pad?",
            message: "Everything on the scratch pad will be erased. Routed copies in notes are kept.",
            confirmLabel: "Clear all",
            tone: "danger",
          });
          if (ok) store.clearScratch();
          break;
        }
        case "delete-note": {
          if (!store.activeNoteId) return;
          const note = store.notes.find((n) => n.id === store.activeNoteId);
          const ok = await confirm({
            title: "Delete note?",
            message: `"${note?.title || "Untitled"}" will be permanently deleted.`,
            confirmLabel: "Delete note",
            tone: "danger",
          });
          if (ok && store.activeNoteId) store.deleteNote(store.activeNoteId);
          break;
        }
        case "next-note":
        case "prev-note": {
          const list = store.scopedNotes;
          if (!list.length || !store.activeNoteId) return;
          const idx = list.findIndex((n) => n.id === store.activeNoteId);
          const next =
            id === "next-note"
              ? list[Math.min(list.length - 1, Math.max(0, idx + 1))]
              : list[Math.max(0, idx - 1)];
          if (next) store.openNote(next.id);
          break;
        }
        default:
          break;
      }
    },
  };
}
