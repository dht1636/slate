import { useEffect, useRef, useState, useCallback } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import { Extension } from "@tiptap/core";
import { BubbleMenu } from "@tiptap/react/menus";
import { StarterKit } from "@tiptap/starter-kit";
import { Highlight } from "@tiptap/extension-highlight";
import { TextStyle, Color } from "@tiptap/extension-text-style";
import { Image } from "@tiptap/extension-image";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { Placeholder } from "@tiptap/extension-placeholder";
import { DOMSerializer } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";
import { createLowlight, common } from "lowlight";
import {
  Bold,
  Italic,
  Highlighter,
  Code,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  SquareCode,
  Image as ImageIcon,
  Trash2,
} from "lucide-react";
import type { Note } from "../types";
import { useStore, stampHtml } from "../store";
import { useConfirm } from "../confirm";
import { formatWhen, countWords } from "../lib/format";
import { RouteStamp } from "../extensions/RouteStamp";
import { RoutePicker } from "./RoutePicker";

const lowlight = createLowlight(common);

const COLORS: { label: string; value: string | null }[] = [
  { label: "Default", value: null },
  { label: "Amber", value: "#d99a2b" },
  { label: "Red", value: "#e0604e" },
  { label: "Green", value: "#4fae83" },
  { label: "Blue", value: "#5795d4" },
  { label: "Violet", value: "#a386d6" },
];

function ToolButton({
  onClick,
  active,
  label,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      className="tool-btn"
      data-active={active || undefined}
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      type="button"
    >
      {children}
    </button>
  );
}

export function EditorPane({
  note,
  onOpenShortcuts,
}: {
  note: Note;
  onOpenShortcuts: () => void;
}) {
  return (
    <RichEditor mode="note" note={note} onOpenShortcuts={onOpenShortcuts} />
  );
}

export function ScratchEditor({
  onOpenShortcuts,
}: {
  onOpenShortcuts: () => void;
}) {
  return <RichEditor mode="scratch" onOpenShortcuts={onOpenShortcuts} />;
}

function RichEditor({
  mode,
  note,
  onOpenShortcuts,
}: {
  mode: "note" | "scratch";
  note?: Note;
  onOpenShortcuts: () => void;
}) {
  const {
    updateNote,
    updateScratch,
    projects,
    collections,
    deleteNote,
    openNote,
    scratch,
  } = useStore();
  const confirm = useConfirm();
  const body = mode === "scratch" ? scratch : note!.body;
  const docId = mode === "scratch" ? "__scratch__" : note!.id;

  const [words, setWords] = useState(() =>
    countWords((body || "").replace(/<[^>]+>/g, " ")),
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const loadedId = useRef<string>(docId);
  const ready = useRef(false);
  const editorRef = useRef<Editor | null>(null);
  const openNoteRef = useRef(openNote);
  openNoteRef.current = openNote;
  const persistRef = useRef<(html: string) => void>(() => {});
  const unitRef = useRef<{ from: number; to: number } | null>(null);
  const [routePick, setRoutePick] = useState<{
    html: string;
    from: number;
    to: number;
  } | null>(null);

  const persist = useCallback(
    (html: string) => {
      if (mode === "scratch") updateScratch(html);
      else if (note) updateNote(note.id, { body: html });
    },
    [mode, note, updateNote, updateScratch],
  );
  persistRef.current = persist;

  /** Open the send picker from the live view state (selection required). */
  const beginRouteFromState = useCallback(
    (state: EditorState) => {
      const { from, to, empty } = state.selection;
      if (empty) return;
      const slice = state.doc.slice(from, to);
      const ser = DOMSerializer.fromSchema(state.schema);
      const div = document.createElement("div");
      div.appendChild(ser.serializeFragment(slice.content));
      const html = div.innerHTML;
      if (!html.trim()) return;
      unitRef.current = { from, to };
      setRoutePick({ html, from, to });
    },
    [],
  );

  const beginRouteRef = useRef(beginRouteFromState);
  beginRouteRef.current = beginRouteFromState;

  // TipTap keymap for Ctrl+S — refs stay fresh under frozen useEditor([])
  const slateKeys = useRef(
    Extension.create({
      name: "slateKeys",
      addKeyboardShortcuts() {
        return {
          "Mod-s": () => {
            beginRouteRef.current(this.editor.state);
            return true;
          },
        };
      },
    }),
  );

  const applyRouteResult = useCallback(
    ({
      targetNoteId,
      projectName,
      noteTitle,
      from,
      to,
    }: {
      targetNoteId: string;
      projectName: string;
      noteTitle: string;
      from: number;
      to: number;
    }) => {
      const ed = editorRef.current;
      if (!ed || ed.isDestroyed || !ed.view) return;

      try {
        if (mode === "scratch") {
          const label = `→ ${projectName} / ${noteTitle}`;
          const ok = ed
            .chain()
            .focus()
            .insertContentAt(to, {
              type: "routeStamp",
              attrs: {
                variant: "route",
                label,
                targetNoteId,
              },
            })
            .run();
          if (!ok) {
            // Fallback: HTML stamp if the node insert is rejected
            ed.commands.insertContentAt(to, stampHtml("route", label, targetNoteId));
          }
        } else {
          ed.chain().focus().deleteRange({ from, to }).run();
        }
        persistRef.current(ed.getHTML());
        setWords(countWords(ed.getText()));
      } catch {
        // Editor may be mid-remount; destination note is already saved.
      }
    },
    [mode],
  );

  const onRouteRouted = useCallback(
    (result: {
      targetNoteId: string;
      projectName: string;
      noteTitle: string;
    }) => {
      const range = unitRef.current;
      unitRef.current = null;
      setRoutePick(null);
      if (!range) return;
      // Let the picker unmount / focus settle before touching TipTap.
      requestAnimationFrame(() => {
        applyRouteResult({ ...result, from: range.from, to: range.to });
      });
    },
    [applyRouteResult],
  );

  const editor = useEditor(
    {
      immediatelyRender: false,
      shouldRerenderOnTransaction: true,
      extensions: [
        StarterKit.configure({ codeBlock: false }),
        TextStyle,
        Color,
        Highlight,
        CodeBlockLowlight.configure({ lowlight }),
        Image.configure({ inline: false }),
        Placeholder.configure({
          placeholder:
            mode === "scratch"
              ? "Scratch freely — highlight text, then Ctrl+S to send it…"
              : "Start writing…",
        }),
        RouteStamp.configure({
          onOpenNote: (id) => openNoteRef.current(id),
        }),
        slateKeys.current,
      ],
      content: body || "",
      autofocus: false,
      editorProps: {
        attributes: { class: "prose", spellcheck: "true" },
      },
      onUpdate: ({ editor: ed }) => {
        if (!ready.current) return;
        persistRef.current(ed.getHTML());
        setWords(countWords(ed.getText()));
      },
      onCreate: ({ editor: ed }) => {
        editorRef.current = ed;
      },
    },
    [],
  );

  useEffect(() => {
    editorRef.current = editor ?? null;
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    const t = setTimeout(() => (ready.current = true), 0);
    return () => clearTimeout(t);
  }, [editor]);

  useEffect(() => {
    if (!editor || loadedId.current === docId) return;
    ready.current = false;
    editor.commands.setContent(body || "", { emitUpdate: false });
    setWords(countWords(editor.getText()));
    loadedId.current = docId;
    const t = setTimeout(() => (ready.current = true), 0);
    return () => clearTimeout(t);
  }, [editor, docId, body]);

  useEffect(() => {
    if (!editor || loadedId.current !== docId || !ready.current) return;
    const current = editor.getHTML();
    const norm = (s: string) => s.replace(/\s+/g, " ").trim();
    if (norm(body || "") !== norm(current)) {
      ready.current = false;
      editor.commands.setContent(body || "", { emitUpdate: false });
      setWords(countWords(editor.getText()));
      setTimeout(() => (ready.current = true), 0);
    }
  }, [body, editor, docId]);

  function pickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    const reader = new FileReader();
    reader.onload = () =>
      editor.chain().focus().setImage({ src: reader.result as string }).run();
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  const project =
    mode === "note" ? projects.find((p) => p.id === note!.projectId) : null;
  const collection =
    mode === "note"
      ? collections.find((c) => c.id === note!.collectionId)
      : null;

  const swapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = swapRef.current;
    if (!el) return;
    el.classList.remove("swap");
    void el.offsetWidth;
    el.classList.add("swap");
  }, [docId]);

  async function onDelete() {
    if (mode !== "note" || !note) return;
    const ok = await confirm({
      title: "Delete note?",
      message: `"${note.title || "Untitled"}" will be permanently deleted. This can't be undone.`,
      confirmLabel: "Delete note",
      tone: "danger",
    });
    if (ok) deleteNote(note.id);
  }

  return (
    <div className="editor" ref={swapRef}>
      <div className="editor-actions">
        <button
          type="button"
          className="editor-shortcuts-link"
          onClick={onOpenShortcuts}
          aria-label="Keyboard shortcuts"
        >
          Hotkeys
        </button>
        {mode === "note" && (
          <button
            className="editor-del"
            onClick={onDelete}
            title="Delete note"
            aria-label="Delete note"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
      <header className="editor-head">
        {mode === "scratch" ? (
          <>
            <h1 className="note-title scratch-title">Scratch</h1>
            <div className="note-meta mono">
              <span>Intelligent scratch pad</span>
              <span className="sep">·</span>
              <span>{words} words</span>
            </div>
          </>
        ) : (
          <>
            <input
              className="note-title"
              value={note!.title}
              onChange={(e) => updateNote(note!.id, { title: e.target.value })}
              placeholder="Untitled"
              aria-label="Note title"
            />
            <div className="note-meta mono">
              <span>{project?.name ?? "—"}</span>
              {collection && (
                <>
                  <span className="sep">/</span>
                  <span>{collection.name}</span>
                </>
              )}
              <span className="sep">·</span>
              <span>{formatWhen(note!.updatedAt)}</span>
              <span className="sep">·</span>
              <span>{words} words</span>
            </div>
          </>
        )}
      </header>

      {editor && (
        <div className="toolbar" role="toolbar" aria-label="Block formatting">
          <ToolButton
            label="Heading"
            active={editor.isActive("heading", { level: 2 })}
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 2 }).run()
            }
          >
            <Heading2 size={16} />
          </ToolButton>
          <ToolButton
            label="Subheading"
            active={editor.isActive("heading", { level: 3 })}
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 3 }).run()
            }
          >
            <Heading3 size={16} />
          </ToolButton>
          <span className="tool-div" />
          <ToolButton
            label="Bullet list"
            active={editor.isActive("bulletList")}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <List size={16} />
          </ToolButton>
          <ToolButton
            label="Numbered list"
            active={editor.isActive("orderedList")}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered size={16} />
          </ToolButton>
          <ToolButton
            label="Quote"
            active={editor.isActive("blockquote")}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote size={16} />
          </ToolButton>
          <ToolButton
            label="Code block"
            active={editor.isActive("codeBlock")}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          >
            <SquareCode size={16} />
          </ToolButton>
          <span className="tool-div" />
          <ToolButton
            label="Insert image"
            onClick={() => fileRef.current?.click()}
          >
            <ImageIcon size={16} />
          </ToolButton>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={pickImage}
          />
        </div>
      )}

      {editor && (
        <BubbleMenu editor={editor} className="bubble">
          <ToolButton
            label="Bold"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold size={15} />
          </ToolButton>
          <ToolButton
            label="Italic"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic size={15} />
          </ToolButton>
          <ToolButton
            label="Highlight"
            active={editor.isActive("highlight")}
            onClick={() => editor.chain().focus().toggleHighlight().run()}
          >
            <Highlighter size={15} />
          </ToolButton>
          <ToolButton
            label="Inline code"
            active={editor.isActive("code")}
            onClick={() => editor.chain().focus().toggleCode().run()}
          >
            <Code size={15} />
          </ToolButton>
          <span className="tool-div" />
          <div className="swatches" role="group" aria-label="Text color">
            {COLORS.map((c) => (
              <button
                key={c.label}
                className="swatch"
                title={c.label}
                aria-label={c.label}
                style={c.value ? { background: c.value } : undefined}
                data-default={c.value === null || undefined}
                onClick={() =>
                  c.value
                    ? editor.chain().focus().setColor(c.value).run()
                    : editor.chain().focus().unsetColor().run()
                }
              />
            ))}
          </div>
        </BubbleMenu>
      )}

      <EditorContent editor={editor as Editor} className="editor-scroll" />

      <RoutePicker
        open={routePick !== null}
        html={routePick?.html ?? ""}
        fromScratch={mode === "scratch"}
        sourceLabel={mode === "scratch" ? "scratch" : note?.title || "Untitled"}
        onClose={() => {
          setRoutePick(null);
          unitRef.current = null;
        }}
        onRouted={onRouteRouted}
      />
    </div>
  );
}
