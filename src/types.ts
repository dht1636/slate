export type ID = string;

export interface Project {
  id: ID;
  name: string;
}

/** An optional grouping of notes within a project. */
export interface Collection {
  id: ID;
  projectId: ID;
  name: string;
}

export interface Note {
  id: ID;
  projectId: ID;
  /** null = loose note directly under the project. */
  collectionId: ID | null;
  title: string;
  /** TipTap HTML. Serialized to Markdown when file persistence lands. */
  body: string;
  createdAt: number;
  updatedAt: number;
}

/** What the note list / editor is currently scoped to. */
export type Selection =
  | { kind: "scratch" }
  | { kind: "project"; projectId: ID }
  | { kind: "collection"; projectId: ID; collectionId: ID };

export interface RouteCreate {
  projectId: ID;
  collectionId?: ID | null;
  title: string;
}

export interface RouteBlockArgs {
  html: string;
  /** Existing note to append into. */
  targetNoteId?: ID;
  /** Create a new note and append. */
  create?: RouteCreate;
  mode: "copy" | "move";
  /** Provenance label source, e.g. "scratch" or a note title. */
  sourceLabel: string;
}
