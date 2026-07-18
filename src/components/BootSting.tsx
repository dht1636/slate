import { useEffect, useRef } from "react";
import "../logo-sting/load";

type Theme = "dark" | "light";

type Props = {
  theme: Theme;
  /** rect = final on-screen box of the keycap, for the shared-element handoff */
  onComplete: (keycapRect: DOMRect | null) => void;
};

const COMPOSITION_ID = "slate-boot";

/** Official boot sting — stops before the screen reveal; the keycap hands off to the pick UI. */
export function BootSting({ theme, onComplete }: Props) {
  const done = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    done.current = false;
    const finish = (rect: DOMRect | null) => {
      if (done.current) return;
      done.current = true;
      onCompleteRef.current(rect);
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!window.SlateSting || reduced) {
      finish(null);
      return;
    }

    window.SlateSting.init({
      compositionId: COMPOSITION_ID,
      variant: "boot",
      theme,
      transparent: true,
    });

    const tl = window.__timelines?.[COMPOSITION_ID];
    if (!tl) {
      finish(null);
      return;
    }

    // End on the settled keycap (after press + trace), skipping the iris reveal.
    const boot = window.SlateMotion?.BEATS.boot;
    const stopAt = boot ? (boot.trace.at + boot.trace.dur) / 1000 : 2.75;
    const tween = tl.tweenFromTo(0, stopAt, {
      onComplete: () => {
        const rect =
          document.querySelector("#slate-keycap")?.getBoundingClientRect() ??
          null;
        finish(rect);
      },
    });

    return () => {
      tween.kill();
      tl.kill();
      done.current = true;
    };
  }, [theme]);

  return (
    <section
      className={`slate-scene slate-scene--transparent slate-scene--${theme}`}
      aria-hidden="true"
    >
      <div className="slate-stage">
        <div id="slate-lockup" className="slate-lockup" />
      </div>
    </section>
  );
}
