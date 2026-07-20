import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  Collection,
  ID,
  Note,
  Project,
  RouteBlockArgs,
  Selection,
} from "./types";
import { seedCollections, seedNotes, seedProjects } from "./seed";
import { loadVault, saveVault, vaultExistsOnDisk } from "./persist";

const uid = () => crypto.randomUUID();

function formatProvenanceDate(ts = Date.now()): string {
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

/** TipTap HTML for a route / provenance stamp atom. */
export function stampHtml(
  variant: "route" | "provenance",
  label: string,
  targetNoteId = "",
): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return `<div data-type="routeStamp" data-variant="${variant}" data-label="${esc(label)}" data-target-note-id="${esc(targetNoteId)}"></div>`;
}

/** Remove routed blocks (content immediately before a route stamp) + those stamps. */
export function sweepRoutedHtml(html: string): string {
  if (typeof DOMParser === "undefined") return html;
  const doc = new DOMParser().parseFromString(`<div id="root">${html}</div>`, "text/html");
  const root = doc.getElementById("root");
  if (!root) return html;
  const stamps = [...root.querySelectorAll('[data-type="routeStamp"][data-variant="route"]')];
  for (const stamp of stamps) {
    const prev = stamp.previousElementSibling;
    if (prev) prev.remove();
    stamp.remove();
  }
  return root.innerHTML;
}

interface Store {
  projects: Project[];
  collections: Collection[];
  notes: Note[];
  scratch: string;
  selection: Selection | null;
  activeNoteId: ID | null;
  expanded: Set<ID>;
  editingId: ID | null;

  select: (s: Selection) => void;
  openNote: (id: ID) => void;
  openScratch: () => void;
  toggleExpanded: (projectId: ID) => void;
  setEditingId: (id: ID | null) => void;

  createProject: () => void;
  /** Create a project with a given name (no inline rename). */
  createProjectNamed: (name: string) => ID;
  createCollection: (projectId: ID) => void;
  createNote: () => ID | null;
  createNoteIn: (
    projectId: ID,
    title: string,
    collectionId?: ID | null,
  ) => ID;
  updateNote: (id: ID, patch: Partial<Pick<Note, "title" | "body">>) => void;
  updateScratch: (body: string) => void;
  deleteNote: (id: ID) => void;
  renameProject: (id: ID, name: string) => void;
  renameCollection: (id: ID, name: string) => void;
  deleteProject: (id: ID) => void;
  deleteCollection: (id: ID) => void;

  routeBlock: (args: RouteBlockArgs) => ID | null;
  sweepRouted: () => void;
  clearScratch: () => void;

  /** Notes scoped to current project/collection selection (empty on scratch). */
  scopedNotes: Note[];
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [scratch, setScratch] = useState("");
  const [selection, setSelection] = useState<Selection | null>(null);
  const [activeNoteId, setActiveNoteId] = useState<ID | null>(null);
  const [editingId, setEditingId] = useState<ID | null>(null);
  const [expanded, setExpanded] = useState<Set<ID>>(() => new Set());
  const [loaded, setLoaded] = useState(false);
  const persistReady = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const vaultExists = await vaultExistsOnDisk();
      let data = await loadVault().catch((err) => {
        console.error("Slate: load failed", err);
        return null;
      });

      const empty =
        !data ||
        (data.projects.length === 0 && data.notes.length === 0 && !data.scratch);
      const useSeed = empty && !vaultExists;

      if (useSeed) {
        data = {
          projects: seedProjects,
          collections: seedCollections,
          notes: seedNotes,
          scratch: "",
        };
      } else if (empty) {
        console.error(
          "Slate: vault exists on disk but could not be loaded; refusing to overwrite with sample data",
        );
        data = { projects: [], collections: [], notes: [], scratch: "" };
      }

      const vault = data ?? { projects: [], collections: [], notes: [], scratch: "" };

      if (cancelled) return;
      persistReady.current = useSeed || !empty;
      setProjects(vault.projects);
      setCollections(vault.collections);
      setNotes(vault.notes);
      setScratch(vault.scratch ?? "");

      const lastScratch = localStorage.getItem("slate-last-was-scratch") === "1";
      if (lastScratch) {
        setSelection({ kind: "scratch" });
        setActiveNoteId(null);
      } else {
        const last = vault.notes.reduce<Note | null>(
          (m, n) => (!m || n.updatedAt > m.updatedAt ? n : m),
          null,
        );
        if (last) {
          setSelection(
            last.collectionId
              ? {
                  kind: "collection",
                  projectId: last.projectId,
                  collectionId: last.collectionId,
                }
              : { kind: "project", projectId: last.projectId },
          );
          setActiveNoteId(last.id);
        } else {
          setSelection(
            vault.projects[0]
              ? { kind: "project", projectId: vault.projects[0].id }
              : { kind: "scratch" },
          );
        }
      }
      setExpanded(new Set(vault.projects.map((p) => p.id)));
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!loaded || !persistReady.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveVault({ projects, collections, notes, scratch }).catch((e) =>
        console.error("Slate: save failed", e),
      );
    }, 700);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [loaded, projects, collections, notes, scratch]);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(
      "slate-last-was-scratch",
      selection?.kind === "scratch" ? "1" : "0",
    );
  }, [loaded, selection]);

  const select = useCallback(
    (s: Selection) => {
      setSelection(s);
      if (s.kind === "scratch") {
        setActiveNoteId(null);
        return;
      }
      const first = notes
        .filter((n) =>
          s.kind === "collection"
            ? n.collectionId === s.collectionId
            : n.projectId === s.projectId && !n.collectionId,
        )
        .sort((a, b) => b.updatedAt - a.updatedAt)[0];
      // Prefer any note in project when selecting project (including collection notes)
      const scoped =
        s.kind === "collection"
          ? notes.filter((n) => n.collectionId === s.collectionId)
          : notes.filter((n) => n.projectId === s.projectId);
      const pick = [...scoped].sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? first;
      setActiveNoteId(pick?.id ?? null);
    },
    [notes],
  );

  const openNote = useCallback(
    (id: ID) => {
      const note = notes.find((n) => n.id === id);
      if (!note) return;
      setActiveNoteId(id);
      setSelection(
        note.collectionId
          ? {
              kind: "collection",
              projectId: note.projectId,
              collectionId: note.collectionId,
            }
          : { kind: "project", projectId: note.projectId },
      );
    },
    [notes],
  );

  const openScratch = useCallback(() => {
    setSelection({ kind: "scratch" });
    setActiveNoteId(null);
  }, []);

  const toggleExpanded = useCallback((projectId: ID) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(projectId) ? next.delete(projectId) : next.add(projectId);
      return next;
    });
  }, []);

  const createProject = useCallback(() => {
    const id = uid();
    setProjects((p) => [...p, { id, name: "New Project" }]);
    setExpanded((e) => new Set(e).add(id));
    setSelection({ kind: "project", projectId: id });
    setActiveNoteId(null);
    setEditingId(id);
  }, []);

  const createProjectNamed = useCallback((name: string): ID => {
    const id = uid();
    const trimmed = name.trim() || "New Project";
    setProjects((p) => [...p, { id, name: trimmed }]);
    setExpanded((e) => new Set(e).add(id));
    setSelection({ kind: "project", projectId: id });
    setActiveNoteId(null);
    return id;
  }, []);

  const createCollection = useCallback((projectId: ID) => {
    const id = uid();
    setCollections((c) => [...c, { id, projectId, name: "New Collection" }]);
    setExpanded((e) => new Set(e).add(projectId));
    setSelection({ kind: "collection", projectId, collectionId: id });
    setEditingId(id);
  }, []);

  const createNote = useCallback((): ID | null => {
    if (!selection || selection.kind === "scratch") return null;
    const ts = Date.now();
    const note: Note = {
      id: uid(),
      projectId: selection.projectId,
      collectionId: selection.kind === "collection" ? selection.collectionId : null,
      title: "",
      body: "",
      createdAt: ts,
      updatedAt: ts,
    };
    setNotes((n) => [note, ...n]);
    setExpanded((e) => new Set(e).add(selection.projectId));
    setActiveNoteId(note.id);
    return note.id;
  }, [selection]);

  const createNoteIn = useCallback(
    (projectId: ID, title: string, collectionId: ID | null = null): ID => {
      const ts = Date.now();
      const id = uid();
      const note: Note = {
        id,
        projectId,
        collectionId,
        title,
        body: "",
        createdAt: ts,
        updatedAt: ts,
      };
      setNotes((n) => [note, ...n]);
      setExpanded((e) => new Set(e).add(projectId));
      return id;
    },
    [],
  );

  const updateNote = useCallback(
    (id: ID, patch: Partial<Pick<Note, "title" | "body">>) => {
      setNotes((n) =>
        n.map((note) =>
          note.id === id ? { ...note, ...patch, updatedAt: Date.now() } : note,
        ),
      );
    },
    [],
  );

  const updateScratch = useCallback((body: string) => {
    setScratch(body);
  }, []);

  const deleteNote = useCallback((id: ID) => {
    setNotes((n) => n.filter((note) => note.id !== id));
    setActiveNoteId((cur) => (cur === id ? null : cur));
  }, []);

  const renameProject = useCallback((id: ID, name: string) => {
    setProjects((p) => p.map((proj) => (proj.id === id ? { ...proj, name } : proj)));
  }, []);

  const renameCollection = useCallback((id: ID, name: string) => {
    setCollections((c) => c.map((coll) => (coll.id === id ? { ...coll, name } : coll)));
  }, []);

  const deleteProject = useCallback(
    (id: ID) => {
      setActiveNoteId((cur) =>
        cur && notes.find((n) => n.id === cur)?.projectId === id ? null : cur,
      );
      setSelection((sel) => {
        if (!sel || sel.kind === "scratch" || sel.projectId !== id) return sel;
        const next = projects.find((p) => p.id !== id);
        return next ? { kind: "project", projectId: next.id } : { kind: "scratch" };
      });
      setNotes((n) => n.filter((note) => note.projectId !== id));
      setCollections((c) => c.filter((coll) => coll.projectId !== id));
      setProjects((p) => p.filter((proj) => proj.id !== id));
    },
    [notes, projects],
  );

  const deleteCollection = useCallback(
    (id: ID) => {
      const coll = collections.find((c) => c.id === id);
      setActiveNoteId((cur) =>
        cur && notes.find((n) => n.id === cur)?.collectionId === id ? null : cur,
      );
      setSelection((sel) =>
        sel && sel.kind === "collection" && sel.collectionId === id
          ? { kind: "project", projectId: coll?.projectId ?? sel.projectId }
          : sel,
      );
      setNotes((n) => n.filter((note) => note.collectionId !== id));
      setCollections((c) => c.filter((c2) => c2.id !== id));
    },
    [collections, notes],
  );

  const routeBlock = useCallback((args: RouteBlockArgs): ID | null => {
    let targetId = args.targetNoteId ?? null;
    const date = formatProvenanceDate();
    const prov = stampHtml("provenance", `← ${args.sourceLabel} · ${date}`);
    const chunk = `${prov}${args.html}`;

    if (!targetId && args.create) {
      targetId = uid();
      const ts = Date.now();
      const created: Note = {
        id: targetId,
        projectId: args.create.projectId,
        collectionId: args.create.collectionId ?? null,
        title: args.create.title,
        body: chunk,
        createdAt: ts,
        updatedAt: ts,
      };
      setNotes((n) => [created, ...n]);
      setExpanded((e) => new Set(e).add(args.create!.projectId));
      return targetId;
    }

    if (!targetId) return null;

    setNotes((n) =>
      n.map((note) => {
        if (note.id !== targetId) return note;
        const body = note.body?.trim() ? `${note.body}<hr>${chunk}` : chunk;
        return { ...note, body, updatedAt: Date.now() };
      }),
    );
    return targetId;
  }, []);

  const sweepRouted = useCallback(() => {
    setScratch((s) => sweepRoutedHtml(s));
  }, []);

  const clearScratch = useCallback(() => {
    setScratch("");
  }, []);

  const scopedNotes = useMemo(() => {
    if (!selection || selection.kind === "scratch") return [];
    return notes
      .filter((n) =>
        selection.kind === "collection"
          ? n.collectionId === selection.collectionId
          : n.projectId === selection.projectId,
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, selection]);

  const value = useMemo<Store>(
    () => ({
      projects,
      collections,
      notes,
      scratch,
      selection,
      activeNoteId,
      expanded,
      editingId,
      select,
      openNote,
      openScratch,
      toggleExpanded,
      setEditingId,
      createProject,
      createProjectNamed,
      createCollection,
      createNote,
      createNoteIn,
      updateNote,
      updateScratch,
      deleteNote,
      renameProject,
      renameCollection,
      deleteProject,
      deleteCollection,
      routeBlock,
      sweepRouted,
      clearScratch,
      scopedNotes,
    }),
    [
      projects,
      collections,
      notes,
      scratch,
      selection,
      activeNoteId,
      expanded,
      editingId,
      select,
      openNote,
      openScratch,
      toggleExpanded,
      createProject,
      createProjectNamed,
      createCollection,
      createNote,
      createNoteIn,
      updateNote,
      updateScratch,
      deleteNote,
      renameProject,
      renameCollection,
      deleteProject,
      deleteCollection,
      routeBlock,
      sweepRouted,
      clearScratch,
      scopedNotes,
    ],
  );

  return (
    <StoreContext.Provider value={value}>
      {loaded ? children : <div style={{ height: "100%" }} />}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
