import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { Project } from "../types";

/* First-paint intro, three acts:
   1. "brand"  — the Slate mark assembles over a rising amber orb (sunrise).
   2. "pick"   — holds on that view and asks which project to start in.
   3. exit     — the chosen project's name flares, the whole overlay dives
                 forward to reveal the app already sitting in that folder.
   Plays once per launch. If there are no projects yet, the picker is skipped
   and we reveal straight into the first-run welcome. */
export function Intro({
  projects,
  onChoose,
}: {
  projects: Project[];
  onChoose: (projectId: string | null) => void;
}) {
  const [phase, setPhase] = useState<"brand" | "pick">("brand");

  // Hold the brand ~1.6s (through the mark assembling), then reveal the
  // picker — or, with nothing to pick, dive straight into the app.
  useEffect(() => {
    const t = setTimeout(() => {
      if (projects.length === 0) onChoose(null);
      else setPhase("pick");
    }, 1600);
    return () => clearTimeout(t);
  }, [projects.length, onChoose]);

  return (
    <motion.div
      className="intro"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.12, filter: "blur(6px)" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Amber sunrise orb — prominent, but sits behind everything. */}
      <motion.div
        className="intro-orb"
        aria-hidden="true"
        initial={{ opacity: 0, y: 160, scale: 0.85 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
      />

      <div className="intro-mark" aria-hidden="true">
        <motion.span
          className="intro-s"
          initial={{ opacity: 0, y: 14, scale: 0.82 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 22, delay: 0.15 }}
        >
          S
        </motion.span>
        <motion.span
          className="intro-dot"
          initial={{ opacity: 0, scale: 0, rotate: -90 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 340, damping: 16, delay: 0.42 }}
        >
          ◆
        </motion.span>
      </div>

      <AnimatePresence mode="wait">
        {phase === "brand" ? (
          <motion.span
            key="word"
            className="intro-word"
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, y: -8 }}
            variants={{
              visible: { transition: { staggerChildren: 0.11, delayChildren: 0.62 } },
            }}
          >
            {"slate".split("").map((c, i) => (
              <motion.span
                key={i}
                variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}
                transition={{ duration: 0 }}
              >
                {c}
              </motion.span>
            ))}
            <span className="intro-caret" aria-hidden="true" />
          </motion.span>
        ) : (
          <motion.div
            key="pick"
            className="intro-pick"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="intro-prompt">Choose a project to start in</span>
            <div className="intro-projects">
              {projects.map((p, i) => (
                <motion.button
                  key={p.id}
                  className="intro-project"
                  onClick={() => onChoose(p.id)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.08 * i }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                >
                  {p.name}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
