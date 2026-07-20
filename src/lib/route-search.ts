import { fuzzyFilter } from "./fuzzy";
import type { Collection, ID, Note, Project } from "../types";

export type RouteRow =
  | { kind: "note"; id: ID; label: string; sub: string; updatedAt: number }
  | { kind: "create-note"; label: string; title: string }
  | {
      kind: "create-path";
      label: string;
      projectId: ID;
      projectName: string;
      title: string;
    }
  | { kind: "pick-project"; id: ID; label: string; title: string };

/** Fuzzy rows for routing — notes + project/title create (same pattern as intro go). */
export function buildRouteRows(
  query: string,
  notes: Note[],
  projects: Project[],
  collections: Collection[],
  pendingTitle: string | null,
): RouteRow[] {
  const q = query.trim();

  if (pendingTitle) {
    const hits = fuzzyFilter(projects, q, (p) => p.name, 20);
    const list = (q ? hits.map((h) => h.item) : projects).slice(0, 20);
    return list.map((p) => ({
      kind: "pick-project" as const,
      id: p.id,
      label: p.name,
      title: pendingTitle,
    }));
  }

  const noteRows = notes.map((n) => {
    const proj = projects.find((p) => p.id === n.projectId);
    const coll = collections.find((c) => c.id === n.collectionId);
    const path = [proj?.name, coll?.name].filter(Boolean).join(" / ");
    return {
      kind: "note" as const,
      id: n.id,
      label: n.title || "Untitled",
      sub: path || "—",
      updatedAt: n.updatedAt,
    };
  });

  const pathMatch = q.match(/^([^/]+)\/\s*(.+)$/);
  if (pathMatch) {
    const [, projQ, titleRaw] = pathMatch;
    const title = titleRaw.trim();
    const projHits = fuzzyFilter(projects, projQ, (p) => p.name, 5);
    const out: RouteRow[] = [];
    if (projHits.length && title) {
      const p = projHits[0].item;
      out.push({
        kind: "create-path",
        label: `Create note “${title}” in ${p.name}`,
        projectId: p.id,
        projectName: p.name,
        title,
      });
    }
    out.push(
      ...fuzzyFilter(noteRows, q.replace(/\//g, " "), (r) => `${r.label} ${r.sub}`, 12).map(
        (h) => h.item,
      ),
    );
    return out;
  }

  const filtered = q
    ? fuzzyFilter(noteRows, q, (r) => `${r.label} ${r.sub}`, 24).map((h) => h.item)
    : [...noteRows].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 16);

  const createRow: RouteRow | null = q
    ? { kind: "create-note", label: `Create note “${q}”…`, title: q }
    : null;

  return createRow ? [...filtered, createRow] : filtered;
}
