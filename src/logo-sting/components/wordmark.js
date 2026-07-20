/**
 * Wordmark type-in, caret, and backspace.
 */
(function (global) {
  const { ms, LETTER_IDS } = global.SlateMotion;

  function dividerIn(tl, selector, beat, tokens, scope) {
    const el = scope.querySelector(selector);
    if (!el) return;
    globalThis.gsap.set(el, { scaleY: 0, transformOrigin: "50% 50%", opacity: 1 });
    tl.to(
      el,
      { scaleY: 1, duration: ms(beat.dur), ease: tokens.easeEnter },
      ms(beat.at)
    );
  }

  function sIn(tl, selector, beat, tokens, scope) {
    const el = scope.querySelector(selector);
    if (!el) return;
    const cap = tokens.geometry.primaryHeight * 0.08;
    globalThis.gsap.set(el, { opacity: 0, y: cap, transformOrigin: "50% 50%" });
    tl.to(
      el,
      { opacity: 1, y: 0, duration: ms(beat.dur), ease: tokens.easeEnter },
      ms(beat.at)
    );
  }

  function positionCaret(caretEl, letterEl, svgEl, lockupEl) {
    if (!caretEl || !letterEl || !svgEl || !lockupEl) return;
    const letterBox = letterEl.getBBox();
    const pt = svgEl.createSVGPoint();
    pt.x = letterBox.x;
    pt.y = letterBox.y;
    const ctm = letterEl.getScreenCTM();
    const root = lockupEl.getBoundingClientRect();
    const screen = pt.matrixTransform(ctm);
    const scale = root.width / svgEl.viewBox.baseVal.width;
    caretEl.style.left = `${screen.x - root.left - 2}px`;
    caretEl.style.top = `${screen.y - root.top}px`;
    caretEl.style.height = `${letterBox.height * scale}px`;
    caretEl.style.width = `${Math.max(2, 14.4 * scale)}px`;
  }

  function positionCaretAfter(caretEl, letterEl, svgEl, lockupEl) {
    if (!caretEl || !letterEl || !svgEl || !lockupEl) return;
    const letterBox = letterEl.getBBox();
    const pt = svgEl.createSVGPoint();
    pt.x = letterBox.x + letterBox.width;
    pt.y = letterBox.y;
    const ctm = letterEl.getScreenCTM();
    const root = lockupEl.getBoundingClientRect();
    const screen = pt.matrixTransform(ctm);
    const scale = root.width / svgEl.viewBox.baseVal.width;
    caretEl.style.left = `${screen.x - root.left}px`;
    caretEl.style.top = `${screen.y - root.top}px`;
    caretEl.style.height = `${letterBox.height * scale}px`;
    caretEl.style.width = `${Math.max(2, 14.4 * scale)}px`;
  }

  /** Square-wave caret blink between two timestamps (ms). */
  function caretBlinkWindow(tl, caretEl, fromMs, toMs, tokens) {
    if (!caretEl) return;
    const half = ms(tokens.durCaretBlinkHalf || 250);
    let t = ms(fromMs);
    const end = ms(toMs);
    while (t < end) {
      tl.set(caretEl, { opacity: 1 }, t);
      tl.to(caretEl, { opacity: 0, duration: half, ease: "steps(1)" }, t);
      t += half;
      if (t >= end) break;
      tl.to(caretEl, { opacity: 1, duration: half, ease: "steps(1)" }, t);
      t += half;
    }
  }

  function typeIn(tl, ctx, beat, tokens) {
    const { scope, caretEl, svgEl, lockupEl } = ctx;
    const letters = LETTER_IDS.map((id) => scope.querySelector(id)).filter(Boolean);
    letters.forEach((el) => globalThis.gsap.set(el, { opacity: 0 }));

    const start = ms(beat.at);
    const step = ms(beat.dur);
    const endMs = beat.at + beat.dur * letters.length;

    tl.call(
      () => {
        positionCaret(caretEl, letters[0], svgEl, lockupEl);
        globalThis.gsap.set(caretEl, { opacity: 1 });
      },
      null,
      start - 0.08
    );

    caretBlinkWindow(tl, caretEl, beat.at - 50, endMs, tokens);

    letters.forEach((letterEl, i) => {
      const t = start + step * i;
      tl.call(() => positionCaret(caretEl, letterEl, svgEl, lockupEl), null, t);
      tl.set(letterEl, { opacity: 1 }, t);
    });

    if (letters.length) {
      const last = letters[letters.length - 1];
      tl.call(
        () => positionCaretAfter(caretEl, last, svgEl, lockupEl),
        null,
        start + step * letters.length
      );
    }
  }

  function caretBlink(tl, caretEl, beat) {
    if (!caretEl) return;
    caretBlinkWindow(tl, caretEl, beat.at, beat.at + beat.dur, global.SlateMotion.TOKENS);
    tl.set(caretEl, { opacity: 0 }, ms(beat.at + beat.dur));
  }

  function caretHoldBlink(tl, ctx, beat, tokens) {
    const { caretEl } = ctx;
    if (!caretEl) return;
    globalThis.gsap.set(caretEl, { opacity: 1 });
    caretBlinkWindow(tl, caretEl, beat.at, beat.at + beat.dur, tokens);
  }

  function caretExit(tl, caretEl, beat) {
    if (!caretEl) return;
    const start = ms(beat.at);
    const half = ms(beat.dur) / 2;
    tl.set(caretEl, { opacity: 1 }, start);
    tl.to(caretEl, { opacity: 0, duration: half, ease: "steps(1)" }, start);
    tl.set(caretEl, { opacity: 0 }, start + ms(beat.dur));
  }

  function backspace(tl, ctx, beat, tokens) {
    const { scope, caretEl, svgEl, lockupEl } = ctx;
    const letters = LETTER_IDS.map((id) => scope.querySelector(id)).filter(Boolean);
    const order = [...letters].reverse();
    const start = ms(beat.at);
    const step = ms(beat.dur);
    const endMs = beat.at + beat.dur * order.length;

    if (letters.length) {
      tl.call(
        () => {
          positionCaretAfter(caretEl, letters[letters.length - 1], svgEl, lockupEl);
          globalThis.gsap.set(caretEl, { opacity: 1 });
        },
        null,
        start - 0.08
      );
    }

    caretBlinkWindow(tl, caretEl, beat.at - 30, endMs, tokens);

    order.forEach((letterEl, i) => {
      const t = start + step * i;
      tl.call(() => positionCaretAfter(caretEl, letterEl, svgEl, lockupEl), null, t);
      tl.set(letterEl, { opacity: 0 }, t);
      const remaining = order[i + 1];
      if (remaining) {
        tl.call(
          () => positionCaretAfter(caretEl, remaining, svgEl, lockupEl),
          null,
          t + step * 0.5
        );
      }
    });
  }

  function showAllLetters(scope) {
    LETTER_IDS.forEach((sel) => {
      const el = scope.querySelector(sel);
      if (el) globalThis.gsap.set(el, { opacity: 1, x: 0 });
    });
  }

  global.SlateComponents = global.SlateComponents || {};
  global.SlateComponents.wordmark = {
    dividerIn,
    sIn,
    typeIn,
    caretBlink,
    caretHoldBlink,
    caretExit,
    backspace,
    showAllLetters,
    positionCaret,
    positionCaretAfter,
  };
})(typeof window !== "undefined" ? window : globalThis);
