import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import gsap from "gsap";
import { FileText, Folder, NotebookPen, Plus, Search } from "lucide-react";
import { BootSting } from "./BootSting";
import { SlateIconMark } from "./SlateIconMark";
import { useStore } from "../store";
import { fuzzyFilter } from "../lib/fuzzy";
import { formatChord, isMod } from "../lib/keys";
import { useTheme } from "../theme";
import type { ID } from "../types";

type GoRow =
  | { kind: "project"; id: ID; label: string; sub: string }
  | { kind: "note"; id: ID; label: string; sub: string; updatedAt: number }
  | { kind: "create-project"; label: string; name: string }
  | {
      kind: "create-note";
      label: string;
      projectId: ID;
      projectName: string;
      title: string;
    };

/* Official sting → two paths: scratch (chord) or fuzzy go/create. */
export function Intro({ onDone }: { onDone: () => void }) {
  const {
    projects,
    notes,
    openScratch,
    openNote,
    select,
    createNoteIn,
    createProjectNamed,
  } = useStore();
  const { theme } = useTheme();
  const [phase, setPhase] = useState<"brand" | "pick">("brand");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const stingRect = useRef<DOMRect | null>(null);

  useEffect(() => {
    if (phase !== "pick") return;
    const t = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(t);
  }, [phase]);

  /* Shared element: fly the keycap from the sting's final box to its resting spot. */
  useLayoutEffect(() => {
    if (phase !== "pick") return;
    const el = markRef.current;
    const from = stingRect.current;
    if (!el || !from) return;
    const to = el.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const scale = from.width / to.width;
    const tween = gsap.fromTo(
      el,
      { x: dx, y: dy, scale, transformOrigin: "50% 50%" },
      {
        x: 0,
        y: 0,
        scale: 1,
        duration: 0.9,
        ease: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    );
    return () => {
      tween.kill();
    };
  }, [phase]);

  const rows = useMemo((): GoRow[] => {
    const q = query.trim();

    const projectRows: GoRow[] = projects.map((p) => ({
      kind: "project" as const,
      id: p.id,
      label: p.name,
      sub: "Project",
    }));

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

    // Path: project/title → create note in matched project
    const pathMatch = q.match(/^([^/]+)\/\s*(.*)$/);
    if (pathMatch) {
      const [, projQ, titleRaw] = pathMatch;
      const title = titleRaw.trim();
      const projHits = fuzzyFilter(projects, projQ, (p) => p.name, 5);
      const out: GoRow[] = [];
      if (projHits.length && title) {
        const p = projHits[0].item;
        out.push({
          kind: "create-note",
          label: `Create note “${title}” in ${p.name}`,
          projectId: p.id,
          projectName: p.name,
          title,
        });
      }
      const noteHits = fuzzyFilter(
        noteRows,
        q.replace(/\//g, " "),
        (r) => `${r.sub} ${r.label}`,
        12,
      ).map((h) => h.item);
      const projList = fuzzyFilter(projectRows, projQ, (r) => r.label, 8).map(
        (h) => h.item,
      );
      return [...out, ...noteHits, ...projList];
    }

    if (!q) {
      const recentNotes = [...noteRows]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 6);
      return [...projectRows.slice(0, 6), ...recentNotes];
    }

    const matchedNotes = fuzzyFilter(
      noteRows,
      q,
      (r) => `${r.sub} ${r.label}`,
      10,
    ).map((h) => h.item);
    const matchedProjects = fuzzyFilter(projectRows, q, (r) => r.label, 8).map(
      (h) => h.item,
    );

    const exactProject = projects.some(
      (p) => p.name.toLowerCase() === q.toLowerCase(),
    );
    const createRow: GoRow | null = exactProject
      ? null
      : {
          kind: "create-project",
          label: `Create project “${q}”`,
          name: q,
        };

    return createRow
      ? [...matchedProjects, ...matchedNotes, createRow]
      : [...matchedProjects, ...matchedNotes];
  }, [query, projects, notes]);

  useEffect(() => {
    setActive(0);
  }, [query, phase]);

  function goScratch() {
    openScratch();
    onDone();
  }

  function commit(row: GoRow) {
    if (row.kind === "project") {
      select({ kind: "project", projectId: row.id });
      onDone();
      return;
    }
    if (row.kind === "note") {
      openNote(row.id);
      onDone();
      return;
    }
    if (row.kind === "create-project") {
      createProjectNamed(row.name);
      onDone();
      return;
    }
    if (row.kind === "create-note") {
      const id = createNoteIn(row.projectId, row.title);
      openNote(id);
      onDone();
    }
  }

  useEffect(() => {
    if (phase !== "pick") return;
    function onKey(e: KeyboardEvent) {
      // Scratch chord — works even while typing in search
      if (isMod(e) && e.key === "0" && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        goScratch();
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
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  const scratchChord = formatChord("mod", "0");

  /* Sting handoff — easeEnter + letter-cadence stagger from motion-tokens */
  const stingEase = [0.16, 1, 0.3, 1] as const;
  const cascade = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.12, delayChildren: 0.9 } },
  };
  const typeIn = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.3, ease: stingEase },
    },
  };

  return (
    <motion.div
      className="intro"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      {phase === "brand" ? (
        <div className="intro-sting">
          <BootSting
            theme={theme}
            onComplete={(rect) => {
              stingRect.current = rect;
              setPhase("pick");
            }}
          />
        </div>
      ) : (
        <motion.div
          key="pick"
          className="intro-pick"
          variants={cascade}
          initial="hidden"
          animate="visible"
        >
          <div ref={markRef} className="intro-mark" aria-hidden="true">
            <SlateIconMark className="intro-logo" variant="keycap" />
          </div>

            <motion.span className="intro-prompt" variants={typeIn}>
              Jump to
            </motion.span>

            <motion.div className="intro-go" variants={typeIn}>
              <button
                type="button"
                className="intro-scratch-btn"
                onClick={goScratch}
              >
                <span className="intro-go-row-icon">
                  <NotebookPen size={15} strokeWidth={1.75} />
                </span>
                <span className="intro-go-row-text">
                  <span className="intro-go-row-label">Scratch pad</span>
                  <span className="intro-go-row-sub mono">Capture surface</span>
                </span>
                <kbd className="mono">{scratchChord}</kbd>
              </button>
              <div className="intro-go-input-row">
                <Search size={15} strokeWidth={1.75} className="intro-go-icon" />
                <input
                  ref={inputRef}
                  className="intro-go-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Existing project or note"
                  aria-label="Go to project or note"
                  aria-autocomplete="list"
                  aria-controls="intro-go-list"
                />
              </div>
              <ul id="intro-go-list" className="intro-go-list" role="listbox">
                {rows.length === 0 && (
                  <li className="intro-go-empty mono">
                    Type a name to create a project
                  </li>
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
                        ) : row.kind === "create-project" ||
                          row.kind === "create-note" ? (
                          <Plus size={15} strokeWidth={1.75} />
                        ) : (
                          <Folder size={15} strokeWidth={1.75} />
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
            </motion.div>
        </motion.div>
      )}
    </motion.div>
  );
}
