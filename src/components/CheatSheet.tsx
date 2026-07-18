import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { COMMANDS, shortcutLabel } from "../commands";
import { formatChord } from "../lib/keys";

const HINT_KEY = "slate-cheatsheet-hinted";

export function CheatSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const rows = COMMANDS.filter((c) => c.keys?.length);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            type="button"
            className="palette-scrim"
            aria-label="Close shortcuts"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="cheatsheet"
            role="dialog"
            aria-label="Keyboard shortcuts"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="cheatsheet-head">
              <h2>Keyboard shortcuts</h2>
              <kbd className="mono">{formatChord("mod", "Shift", "S")}</kbd>
            </header>
            <ul className="cheatsheet-list">
              {rows.map((c) => (
                <li key={c.id} className="cheatsheet-row">
                  <span>{c.label}</span>
                  <kbd className="mono">{shortcutLabel(c)}</kbd>
                </li>
              ))}
            </ul>
            <p className="cheatsheet-foot mono">
              Tip: highlight text on the scratch pad, then {formatChord("mod", "S")} to send it
              to a note.
            </p>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function maybeShowFirstLaunchCheatSheet(): boolean {
  if (localStorage.getItem(HINT_KEY)) return false;
  localStorage.setItem(HINT_KEY, "1");
  return true;
}
