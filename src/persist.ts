import { isTauri } from "@tauri-apps/api/core";
import {
  BaseDirectory,
  exists,
  mkdir,
  readDir,
  readTextFile,
  remove,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import { marked } from "marked";
import type { Collection, Note, Project } from "./types";

/* ============================================================
   Persistence — the disk side of the data-layer seam.
   Vault layout under ~/Documents/Slate:
     .scratch.md
     <Project>/<note>.md
     <Project>/<Collection>/<note>.md
   ============================================================ */

/** Runtime check — do not cache at module load; the shell may not be ready yet. */
export function hasTauri(): boolean {
  return (
    isTauri() ||
    (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window)
  );
}

const ROOT = "Slate";
const SCRATCH_PATH = `${ROOT}/.scratch.md`;
const DIR = { baseDir: BaseDirectory.Document } as const;
const uid = () => crypto.randomUUID();

const td = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
  bulletListMarker: "-",
  emDelimiter: "*",
});
td.use(gfm);
td.keep(["mark", "span"]);

function htmlToMarkdown(html: string): string {
  return td.turndown(html || "").trim();
}

function markdownToHtml(md: string): string {
  try {
    return marked.parse(md || "", { async: false }) as string;
  } catch {
    return md || "";
  }
}

function sanitize(name: string): string {
  return (
    name
      .replace(/[\/\\:*?"<>|\u0000-\u001f]/g, "-")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\.+$/, "")
      .slice(0, 120) || ""
  );
}

function dedupe(name: string, used: Set<string>): string {
  let candidate = name;
  let i = 2;
  while (used.has(candidate.toLowerCase())) candidate = `${name} ${i++}`;
  used.add(candidate.toLowerCase());
  return candidate;
}

function basename(path: string): string {
  return path.split("/").pop() ?? path;
}

function serializeNote(n: Note): string {
  const fm = [
    "---",
    `title: ${JSON.stringify(n.title || "Untitled")}`,
    `created: ${new Date(n.createdAt).toISOString()}`,
    `updated: ${new Date(n.updatedAt).toISOString()}`,
    "---",
    "",
    htmlToMarkdown(n.body),
    "",
  ];
  return fm.join("\n");
}

function parseFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  if (!raw.startsWith("---")) return { meta: {}, body: raw };
  const end = raw.indexOf("\n---", 3);
  if (end === -1) return { meta: {}, body: raw };
  const block = raw.slice(3, end).trim();
  const body = raw.slice(end + 4).replace(/^\s*\n/, "");
  const meta: Record<string, string> = {};
  for (const line of block.split("\n")) {
    const i = line.indexOf(":");
    if (i === -1) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (val.startsWith('"')) {
      try {
        val = JSON.parse(val);
      } catch {
        /* leave as-is */
      }
    }
    meta[key] = val;
  }
  return { meta, body };
}

export interface VaultData {
  projects: Project[];
  collections: Collection[];
  notes: Note[];
  /** Persistent scratch pad HTML (outside projects). */
  scratch: string;
}

async function readNote(
  path: string,
  projectId: string,
  collectionId: string | null,
): Promise<Note> {
  const raw = await readTextFile(path, DIR);
  const { meta, body } = parseFrontmatter(raw);
  const created = meta.created ? Date.parse(meta.created) : Date.now();
  const updated = meta.updated ? Date.parse(meta.updated) : created;
  return {
    id: uid(),
    projectId,
    collectionId,
    title: meta.title ?? basename(path).replace(/\.md$/, ""),
    body: markdownToHtml(body),
    createdAt: created,
    updatedAt: updated,
  };
}

export async function vaultExistsOnDisk(): Promise<boolean> {
  if (!hasTauri()) return false;
  try {
    return await exists(ROOT, DIR);
  } catch {
    return false;
  }
}

export async function loadVault(): Promise<VaultData | null> {
  if (!hasTauri()) return null;
  if (!(await vaultExistsOnDisk())) return null;

  const projects: Project[] = [];
  const collections: Collection[] = [];
  const notes: Note[] = [];
  const seenFiles = new Set<string>();
  const seenDirs = new Set<string>();

  let scratch = "";
  try {
    if (await exists(SCRATCH_PATH, DIR)) {
      const raw = await readTextFile(SCRATCH_PATH, DIR);
      const { body } = parseFrontmatter(raw);
      scratch = markdownToHtml(body);
      seenFiles.add(SCRATCH_PATH);
    }
  } catch (err) {
    console.error("Slate: failed to read scratch pad", err);
  }

  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name);

  let top;
  try {
    top = (await readDir(ROOT, DIR)).filter((e) => e.isDirectory).sort(byName);
  } catch (err) {
    console.error("Slate: failed to read vault root", err);
    throw err;
  }

  for (const pe of top) {
    const pid = uid();
    const pPath = `${ROOT}/${pe.name}`;
    projects.push({ id: pid, name: pe.name });
    seenDirs.add(pPath);

    let entries;
    try {
      entries = (await readDir(pPath, DIR)).sort(byName);
    } catch (err) {
      console.error(`Slate: failed to read project "${pe.name}"`, err);
      continue;
    }

    for (const e of entries) {
      if (e.isDirectory) {
        const cid = uid();
        const cPath = `${pPath}/${e.name}`;
        collections.push({ id: cid, projectId: pid, name: e.name });
        seenDirs.add(cPath);

        let cEntries;
        try {
          cEntries = (await readDir(cPath, DIR)).sort(byName);
        } catch (err) {
          console.error(`Slate: failed to read collection "${pe.name}/${e.name}"`, err);
          continue;
        }

        for (const f of cEntries) {
          if (f.isFile && f.name.endsWith(".md")) {
            const fp = `${cPath}/${f.name}`;
            try {
              notes.push(await readNote(fp, pid, cid));
              seenFiles.add(fp);
            } catch (err) {
              console.error(`Slate: failed to read note "${fp}"`, err);
            }
          }
        }
      } else if (e.isFile && e.name.endsWith(".md")) {
        const fp = `${pPath}/${e.name}`;
        try {
          notes.push(await readNote(fp, pid, null));
          seenFiles.add(fp);
        } catch (err) {
          console.error(`Slate: failed to read note "${fp}"`, err);
        }
      }
    }
  }

  prevFiles = seenFiles;
  prevDirs = seenDirs;
  return { projects, collections, notes, scratch };
}

let prevFiles = new Set<string>();
let prevDirs = new Set<string>();
const writtenContent = new Map<string, string>();

export async function saveVault(data: VaultData): Promise<void> {
  if (!hasTauri()) return;
  await mkdir(ROOT, { ...DIR, recursive: true });

  const dirs = new Set<string>([ROOT]);
  const files = new Map<string, string>();

  const scratchBody = [
    "---",
    'title: "Scratch"',
    "---",
    "",
    htmlToMarkdown(data.scratch || ""),
    "",
  ].join("\n");
  files.set(SCRATCH_PATH, scratchBody);

  const projDir = new Map<string, string>();
  const usedTop = new Set<string>();
  for (const p of data.projects) {
    const name = dedupe(sanitize(p.name) || "Untitled Project", usedTop);
    const path = `${ROOT}/${name}`;
    projDir.set(p.id, path);
    dirs.add(path);
  }

  const collDir = new Map<string, string>();
  const usedInProj = new Map<string, Set<string>>();
  for (const c of data.collections) {
    const parent = projDir.get(c.projectId);
    if (!parent) continue;
    const used = usedInProj.get(c.projectId) ?? new Set<string>();
    usedInProj.set(c.projectId, used);
    const name = dedupe(sanitize(c.name) || "Untitled Collection", used);
    const path = `${parent}/${name}`;
    collDir.set(c.id, path);
    dirs.add(path);
  }

  const usedInDir = new Map<string, Set<string>>();
  for (const n of data.notes) {
    const dir = n.collectionId ? collDir.get(n.collectionId) : projDir.get(n.projectId);
    if (!dir) continue;
    const used = usedInDir.get(dir) ?? new Set<string>();
    usedInDir.set(dir, used);
    const base = dedupe(sanitize(n.title) || "Untitled", used);
    files.set(`${dir}/${base}.md`, serializeNote(n));
  }

  for (const d of [...dirs].sort((a, b) => a.length - b.length)) {
    await mkdir(d, { ...DIR, recursive: true });
  }

  for (const [path, content] of files) {
    if (writtenContent.get(path) !== content) {
      await writeTextFile(path, content, DIR);
      writtenContent.set(path, content);
    }
  }

  for (const old of prevFiles) {
    if (!files.has(old)) {
      await remove(old, DIR).catch(() => {});
      writtenContent.delete(old);
    }
  }

  const staleDirs = [...prevDirs].filter((d) => !dirs.has(d));
  for (const d of staleDirs.sort((a, b) => b.length - a.length)) {
    await remove(d, DIR).catch(() => {});
  }

  prevFiles = new Set(files.keys());
  prevDirs = dirs;
}
