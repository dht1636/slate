/**
 * Slate logo sting — motion tokens and beat schedules.
 * Source of truth: MOTION-SPEC.md §3 and §5.
 */
(function (global) {
  const TOKENS = {
    grid: 50,
    durDraw: 300,
    durDrawIntro: 350,
    durElementIn: 150,
    durPressDown: 100,
    durPressDownIntro: 150,
    durPressHold: 50,
    durPressHoldIntro: 100,
    durPressUp: 100,
    durTrace: 250,
    durTraceIntro: 300,
    durLetter: 50,
    durLetterDelete: 150,
    durCaretBlink: 300,
    durCaretBlinkHalf: 250,
    durIconResolve: 300,
    durRecenter: 250,
    durLockupHold: 300,
    durScreenReveal: 350,
    durRevealHold: 100,
    durContainerIn: 150,
    pressTravel: 0.035,
    pressScale: 0.95,
    pressInkGain: 1.08,
    overshootScale: 1.015,
    easeDraw: "cubic-bezier(0.65, 0, 0.35, 1)",
    easeEnter: "cubic-bezier(0.16, 1, 0.3, 1)",
    easeTravelDown: "cubic-bezier(0.7, 0, 0.84, 0)",
    easeSnapReturn: "cubic-bezier(0.34, 1.3, 0.3, 1)",
    easeTrace: "cubic-bezier(0.4, 0, 0.2, 1)",
    easeReveal: "cubic-bezier(0.22, 1, 0.36, 1)",
    traceOpacity: 0.4,
    inkLight: "#111111",
    inkDark: "#f5f5f5",
    geometry: {
      containerStroke: 24.56,
      iconSide: 660,
      iconRadius: 104.28,
      primaryRadius: 78,
      primaryHeight: 480,
      primaryContainerW: 780.35,
    },
  };

  /** Convert ms → seconds for GSAP / data-* attributes. */
  function ms(v) {
    return v / 1000;
  }

  const BEATS = {
    boot: {
      duration: 3.5,
      containerIn: { at: 0, dur: 150 },
      draw: { at: 50, dur: 400 },
      dividerIn: { at: 250, dur: 150 },
      sIn: { at: 300, dur: 150 },
      wordmark: { at: 450, dur: 50, count: 5 },
      lockupHold: { at: 800, dur: 400 },
      // Act II — retract, confirm, depart
      backspace: { at: 1300, dur: 50, count: 5 },
      caretExit: { at: 1600, dur: 100 },
      recenter: { at: 1700, dur: 350 },
      pressDown: { at: 2100, dur: 100 },
      pressHold: { at: 2200, dur: 50 },
      pressUp: { at: 2300, dur: 100 },
      trace: { at: 2400, dur: 350 },
      screenReveal: { at: 2800, dur: 600, hold: 100 },
    },
    intro: {
      duration: 1.9,
      containerIn: { at: 0, dur: 150 },
      draw: { at: 100, dur: 350 },
      dividerIn: { at: 300, dur: 150 },
      sIn: { at: 350, dur: 150 },
      pressDown: { at: 550, dur: 150 },
      pressHold: { at: 700, dur: 100 },
      pressUp: { at: 800, dur: 100 },
      trace: { at: 850, dur: 300 },
      wordmark: { at: 1150, dur: 50, count: 5 },
      caretBlink: { at: 1400, dur: 300 },
    },
    outro: {
      duration: 1.7,
      hold: { at: 0, dur: 200 },
      backspace: { at: 200, dur: 50, count: 5 },
      caretExit: { at: 500, dur: 150 },
      recenter: { at: 650, dur: 250 },
      pressDown: { at: 900, dur: 100 },
      pressHold: { at: 1000, dur: 50 },
      pressUp: { at: 1050, dur: 100 },
      iconResolve: { at: 1150, dur: 300 },
    },
  };

  const LETTER_IDS = [
    "#slate-wm-0-S",
    "#slate-wm-1-l",
    "#slate-wm-2-a",
    "#slate-wm-3-t",
    "#slate-wm-4-e",
  ];

  global.SlateMotion = { TOKENS, BEATS, LETTER_IDS, ms };
})(typeof window !== "undefined" ? window : globalThis);
