import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FileText, Plus, Search } from "lucide-react";
import { buildRouteRows, type RouteRow } from "../lib/route-search";
import { useStore } from "../store";

export interface RoutePickerProps {
  open: boolean;
  html: string;
  fromScratch: boolean;
  sourceLabel: string;
  onClose: () => void;
  onRouted: (result: {
    targetNoteId: string;
    projectName: string;
    noteTitle: string;
  }) => void;
}

/** Compact fuzzy picker — same go/create pattern as the intro screen. */
export function RoutePicker({
  open,
  html,
  fromScratch,
  sourceLabel,
  onClose,
  onRouted,
}: RoutePickerProps) {
  const { projects, collections, notes, routeBlock } = useStore();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pendingTitle, setPendingTitle] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActive(0);
      setPendingTitle(null);
      return;
    }
    const t = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(t);
  }, [open]);

  const rows = useMemo(
    () => buildRouteRows(query, notes, projects, collections, pendingTitle),
    [query, notes, projects, collections, pendingTitle],
  );

  useEffect(() => {
    setActive(0);
  }, [query, pendingTitle, open]);

  function finish(
    targetId: string,
    projectName: string,
    noteTitle: string,
  ) {
    try {
      onRouted({ targetNoteId: targetId, projectName, noteTitle });
    } finally {
      onClose();
    }
  }

  function commit(row: RouteRow) {
    if (row.kind === "note") {
      const note = notes.find((n) => n.id === row.id);
      const proj = projects.find((p) => p.id === note?.projectId);
      const targetId = routeBlock({
        html,
        targetNoteId: row.id,
        mode: fromScratch ? "copy" : "move",
        sourceLabel,
      });
      if (targetId) {
        finish(targetId, proj?.name ?? "", note?.title || "Untitled");
      }
      return;
    }
    if (row.kind === "create-note") {
      setPendingTitle(row.title);
      setQuery("");
      return;
    }
    if (row.kind === "create-path" || row.kind === "pick-project") {
      const projectId = row.kind === "create-path" ? row.projectId : row.id;
      const title = row.kind === "create-path" ? row.title : row.title;
      const proj = projects.find((p) => p.id === projectId);
      const targetId = routeBlock({
        html,
        create: { projectId, title },
        mode: fromScratch ? "copy" : "move",
        sourceLabel,
      });
      if (targetId) {
        finish(targetId, proj?.name ?? "", title);
      }
    }
  }

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        if (pendingTitle) {
          setPendingTitle(null);
          return;
        }
        onClose();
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
            aria-label="Close send picker"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            onClick={onClose}
          />
          <div className="route-picker-wrap">
            <motion.div
              className="route-picker"
              role="dialog"
              aria-label="Send selection to note"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
            <p className="route-picker-prompt mono">Send selection to</p>
            <div className="intro-go">
              <div className="intro-go-input-row">
                <Search size={15} strokeWidth={1.75} className="intro-go-icon" />
                <input
                  ref={inputRef}
                  className="intro-go-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    pendingTitle
                      ? `Project for “${pendingTitle}”…`
                      : "Note, or project/title…"
                  }
                  aria-label="Route to note or project and title"
                  aria-autocomplete="list"
                  aria-controls="route-picker-list"
                />
                <kbd className="mono palette-esc">Esc</kbd>
              </div>
              <ul id="route-picker-list" className="intro-go-list" role="listbox">
                {rows.length === 0 && (
                  <li className="intro-go-empty mono">No matches — try project/title</li>
                )}
                {rows.map((row, i) => (
                  <li key={`${row.kind}-${"id" in row ? row.id : row.label}-${i}`}>
                    <button
                      type="button"
                      className="intro-go-row"
                      role="option"
                      aria-selected={i === active}
                      data-active={i === active || undefined}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => commit(row)}
                    >
                      <span className="intro-go-row-icon">
                        {row.kind === "note" ? (
                          <FileText size={15} strokeWidth={1.75} />
                        ) : (
                          <Plus size={15} strokeWidth={1.75} />
                        )}
                      </span>
                      <span className="intro-go-row-text">
                        <span className="intro-go-row-label">{row.label}</span>
                        {"sub" in row && (
                          <span className="intro-go-row-sub mono">{row.sub}</span>
                        )}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
