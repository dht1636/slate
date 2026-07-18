import { useEffect, useState, useCallback } from "react";
import { AnimatePresence } from "motion/react";
import { Moon, NotebookPen, Sun } from "lucide-react";
import { EditorPane, ScratchEditor } from "./components/Editor";
import { FloatNav } from "./components/FloatNav";
import { Intro } from "./components/Intro";
import { Palette, usePaletteCommands } from "./components/Palette";
import {
  CheatSheet,
  maybeShowFirstLaunchCheatSheet,
} from "./components/CheatSheet";
import { useStore } from "./store";
import { useTheme } from "./theme";
import { usePalette } from "./palette-context";
import { isMod } from "./lib/keys";
import type { CommandId } from "./commands";

function EditorEmpty() {
  const { projects, createProject, openScratch } = useStore();
  const hasProjects = projects.length > 0;

  return (
    <div className="editor-empty">
      <NotebookPen size={28} strokeWidth={1.5} />
      {hasProjects ? (
        <>
          <h2>Nothing open</h2>
          <p>Open notes and projects, or jump to the scratch pad.</p>
          <div className="empty-actions">
            <button className="primary-btn" onClick={openScratch}>
              Scratch pad
            </button>
          </div>
        </>
      ) : (
        <>
          <h2>Welcome to Slate</h2>
          <p>Create a project, or start on the scratch pad.</p>
          <div className="empty-actions">
            <button className="primary-btn" onClick={createProject}>
              New project
            </button>
            <button className="ghost-btn" onClick={openScratch}>
              Scratch pad
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      className="theme-toggle"
      onClick={toggle}
      title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      aria-label="Toggle theme"
    >
      {theme === "dark" ? (
        <Sun size={16} strokeWidth={1.75} />
      ) : (
        <Moon size={16} strokeWidth={1.75} />
      )}
    </button>
  );
}

export default function App() {
  const {
    notes,
    activeNoteId,
    selection,
    openScratch,
    createNote,
    createProject,
    scopedNotes,
    openNote,
  } = useStore();
  const [intro, setIntro] = useState(true);
  const [cheatOpen, setCheatOpen] = useState(false);
  const { openPalette, closePalette, open } = usePalette();
  const { run } = usePaletteCommands();

  const active = notes.find((n) => n.id === activeNoteId) ?? null;
  const onScratch = selection?.kind === "scratch";

  const onRunCommand = useCallback(
    (id: CommandId) => {
      void run(id);
    },
    [run],
  );

  useEffect(() => {
    if (intro) return;
    if (maybeShowFirstLaunchCheatSheet()) {
      const t = setTimeout(() => setCheatOpen(true), 600);
      return () => clearTimeout(t);
    }
  }, [intro]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!isMod(e)) return;
      const k = e.key.toLowerCase();
      // Prefer physical key — some hosts remap e.key under Shift
      const isS = k === "s" || e.code === "KeyS";

      // Open notes & projects
      if ((k === "o" || e.code === "KeyO") && !e.shiftKey) {
        e.preventDefault();
        if (open) closePalette();
        else openPalette();
        return;
      }

      // Cheat sheet — Mod+Shift+S (capture beats TipTap / WebView defaults)
      if (isS && e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        setCheatOpen((v) => !v);
        return;
      }

      // Scratch
      if ((k === "0" || e.code === "Digit0") && !e.shiftKey) {
        e.preventDefault();
        openScratch();
        return;
      }

      // Next / prev note
      if (e.shiftKey && (k === "]" || e.key === "]")) {
        e.preventDefault();
        const list = scopedNotes;
        if (!list.length) return;
        const idx = list.findIndex((n) => n.id === activeNoteId);
        const next = list[Math.min(list.length - 1, Math.max(0, idx + 1))];
        if (next) openNote(next.id);
        return;
      }
      if (e.shiftKey && (k === "[" || e.key === "[")) {
        e.preventDefault();
        const list = scopedNotes;
        if (!list.length) return;
        const idx = list.findIndex((n) => n.id === activeNoteId);
        const prev = list[Math.max(0, idx <= 0 ? 0 : idx - 1)];
        if (prev) openNote(prev.id);
        return;
      }

      if ((k === "n" || e.code === "KeyN") && e.shiftKey) {
        e.preventDefault();
        createProject();
      } else if ((k === "n" || e.code === "KeyN") && !e.shiftKey) {
        e.preventDefault();
        createNote();
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [
    open,
    openPalette,
    closePalette,
    openScratch,
    createNote,
    createProject,
    scopedNotes,
    activeNoteId,
    openNote,
  ]);

  return (
    <div className="app">
      <ThemeToggle />
      <main className="main">
        {onScratch ? (
          <ScratchEditor onOpenShortcuts={() => setCheatOpen((v) => !v)} />
        ) : active ? (
          <EditorPane
            note={active}
            onOpenShortcuts={() => setCheatOpen((v) => !v)}
          />
        ) : (
          <EditorEmpty />
        )}
      </main>
      <FloatNav />
      <Palette
        onOpenCheatSheet={() => setCheatOpen(true)}
        onRunCommand={onRunCommand}
      />
      <CheatSheet open={cheatOpen} onClose={() => setCheatOpen(false)} />
      <AnimatePresence>
        {intro && <Intro onDone={() => setIntro(false)} />}
      </AnimatePresence>
    </div>
  );
}
