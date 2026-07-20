/**
 * Side-effect loader for the vendored logo-sting IIFE modules.
 * GSAP is attached to `window` for those scripts; they only call it at init/play time.
 */
import gsap from "gsap";
import "./slate-sting.css";
import "./motion-tokens.js";
import "./svg-assets.js";
import "./components/command-symbol.js";
import "./components/key-container.js";
import "./components/wordmark.js";
import "./components/screen-reveal.js";
import "./slate-sting.js";

declare global {
  interface Window {
    gsap: typeof gsap;
    SlateSting?: {
      init: (options: {
        compositionId: string;
        variant?: "boot" | "intro" | "outro";
        theme?: "light" | "dark";
        transparent?: boolean;
      }) => { timeline: gsap.core.Timeline; ctx: unknown };
    };
    SlateSvgAssets?: { primary: string; iconmark: string };
    SlateMotion?: {
      BEATS: { boot: { trace: { at: number; dur: number } } };
    };
    __timelines?: Record<string, gsap.core.Timeline>;
  }
}

window.gsap = gsap;

export {};
