import { useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { NotebookPen } from "lucide-react";
import { EditorPane } from "./components/Editor";
import { FloatNav } from "./components/FloatNav";
import { Intro } from "./components/Intro";
import { useStore } from "./store";

function EditorEmpty() {
  const { projects, createProject } = useStore();
  const hasProjects = projects.length > 0;

  return (
    <div className="editor-empty">
      <NotebookPen size={28} strokeWidth={1.5} />
      {hasProjects ? (
        <>
          <h2>Nothing open</h2>
          <p>Pick a note from the list, or add one with the + button.</p>
        </>
      ) : (
        <>
          <h2>Welcome to Slate</h2>
          <p>Create a project to start taking notes.</p>
          <div className="empty-actions">
            <button className="primary-btn" onClick={createProject}>
              New project
            </button>
            <kbd className="mono">⌘⇧N</kbd>
          </div>
        </>
      )}
    </div>
  );
}

export default function App() {
  const { projects, notes, activeNoteId, select, createNote, createProject } = useStore();
  const [intro, setIntro] = useState(true);

  const active = notes.find((n) => n.id === activeNoteId) ?? null;

  // Intro drives its own timing now (brand → project picker). It hands back the
  // chosen project so we land in that folder before the overlay dives away.
  const chooseProject = (projectId: string | null) => {
    if (projectId) select({ kind: "project", projectId });
    setIntro(false);
  };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey)) return;
      const k = e.key.toLowerCase();
      if (k === "n" && e.shiftKey) {
        e.preventDefault();
        createProject();
      } else if (k === "n") {
        e.preventDefault();
        createNote();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [createNote, createProject]);

  return (
    <div className="app">
      <main className="main">
        {active ? <EditorPane note={active} /> : <EditorEmpty />}
      </main>
      <FloatNav />
      <AnimatePresence>
        {intro && <Intro projects={projects} onChoose={chooseProject} />}
      </AnimatePresence>
    </div>
  );
}
