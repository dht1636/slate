import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useStore } from "../store";
import { usePalette } from "../palette-context";

const QUIET_OPACITY = 0.28;
const QUIET_IN_MS = 450;
const IDLE_WAKE_MS = 2200;

/** Minimal context strip — click opens the command palette. */
export function FloatNav() {
  const {
    projects,
    collections,
    notes,
    selection,
    activeNoteId,
    scopedNotes,
  } = useStore();
  const { openPalette } = usePalette();
  const [quiet, setQuiet] = useState(false);
  const quietRef = useRef(false);
  const reduceMotion = useReducedMotion();
  const quietTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (quietTimer.current) clearTimeout(quietTimer.current);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    quietTimer.current = null;
    idleTimer.current = null;
  };

  const wake = () => {
    clearTimers();
    quietRef.current = false;
    setQuiet(false);
  };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1) {
        if (idleTimer.current) clearTimeout(idleTimer.current);
        idleTimer.current = setTimeout(wake, IDLE_WAKE_MS);
        if (!quietTimer.current && !quietRef.current) {
          quietTimer.current = setTimeout(() => {
            quietTimer.current = null;
            quietRef.current = true;
            setQuiet(true);
          }, QUIET_IN_MS);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimers();
    };
  }, []);

  const isScratch = selection?.kind === "scratch";
  const active = notes.find((n) => n.id === activeNoteId) ?? null;
  const project =
    selection && selection.kind !== "scratch"
      ? projects.find((p) => p.id === selection.projectId)
      : null;
  const collection =
    selection?.kind === "collection"
      ? collections.find((c) => c.id === selection.collectionId)
      : null;

  const idx = scopedNotes.findIndex((n) => n.id === activeNoteId);
  let label = "Jump to";
  if (!isScratch) {
    const parts = [
      project?.name,
      collection?.name,
      active ? active.title || "Untitled" : null,
    ].filter(Boolean);
    label = parts.join(" / ") || "Select a note";
    if (scopedNotes.length > 0) {
      label += ` · ${idx >= 0 ? idx + 1 : "–"}/${scopedNotes.length}`;
    }
  }

  const barQuiet = quiet && !reduceMotion;

  return (
    <motion.button
      type="button"
      className="context-strip glass"
      aria-label="Open notes and projects"
      title="Open notes and projects (Ctrl+O)"
      onClick={() => openPalette()}
      onMouseEnter={wake}
      onFocusCapture={wake}
      initial={false}
      animate={{ opacity: barQuiet ? QUIET_OPACITY : 1 }}
      transition={
        barQuiet
          ? { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
          : { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
      }
    >
      <span className="context-strip-label mono">{label}</span>
    </motion.button>
  );
}
