import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import type { ReactNodeViewProps } from "@tiptap/react";

function StampView({ node, extension }: ReactNodeViewProps) {
  const variant = (node.attrs.variant as string) || "route";
  const label = (node.attrs.label as string) || "";
  const targetNoteId = (node.attrs.targetNoteId as string) || "";
  const onOpen = extension.options.onOpenNote as
    | ((id: string) => void)
    | undefined;

  const clickable = variant === "route" && !!targetNoteId && !!onOpen;

  return (
    <NodeViewWrapper
      as="p"
      className={`route-stamp mono${clickable ? " is-clickable" : ""}`}
      data-variant={variant}
      contentEditable={false}
      onClick={() => {
        if (clickable) onOpen?.(targetNoteId);
      }}
    >
      {label}
    </NodeViewWrapper>
  );
}

export interface RouteStampOptions {
  onOpenNote?: (id: string) => void;
}

export const RouteStamp = Node.create<RouteStampOptions>({
  name: "routeStamp",
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,

  addOptions() {
    return { onOpenNote: undefined };
  },

  addAttributes() {
    return {
      variant: { default: "route" },
      label: { default: "" },
      targetNoteId: { default: "" },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="routeStamp"]',
        getAttrs: (el) => {
          if (!(el instanceof HTMLElement)) return false;
          return {
            variant: el.getAttribute("data-variant") || "route",
            label: el.getAttribute("data-label") || el.textContent || "",
            targetNoteId: el.getAttribute("data-target-note-id") || "",
          };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "routeStamp",
        "data-variant": HTMLAttributes.variant,
        "data-label": HTMLAttributes.label,
        "data-target-note-id": HTMLAttributes.targetNoteId,
      }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(StampView);
  },
});
