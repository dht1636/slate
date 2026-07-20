/**
 * Slate logo sting — DOM setup and GSAP timeline builder.
 */
(function (global) {
  const SVG_NS = "http://www.w3.org/2000/svg";

  function parseSvg(markup) {
    const doc = new DOMParser().parseFromString(markup, "image/svg+xml");
    return doc.documentElement;
  }

  function wrapKeycap(svg) {
    const container = svg.querySelector("#slate-container");
    const badge = svg.querySelector("#slate-badge");
    if (!container || !badge || svg.querySelector("#slate-keycap")) return svg.querySelector("#slate-keycap");
    const g = document.createElementNS(SVG_NS, "g");
    g.setAttribute("id", "slate-keycap");
    container.parentNode.insertBefore(g, container);
    g.appendChild(container);
    g.appendChild(badge);
    return g;
  }

  function createTrace(svg, container) {
    if (svg.querySelector("#slate-trace")) return svg.querySelector("#slate-trace");
    const trace = document.createElementNS(SVG_NS, "rect");
    trace.id = "slate-trace";
    trace.setAttribute("fill", "none");
    trace.setAttribute("stroke", "currentColor");
    ["x", "y", "width", "height", "rx"].forEach((a) =>
      trace.setAttribute(a, container.getAttribute(a))
    );
    trace.setAttribute("stroke-width", container.getAttribute("stroke-width"));
    svg.appendChild(trace);
    return trace;
  }

  function computeRecenterXPercent(svg) {
    const container = svg.querySelector("#slate-container");
    if (!container) return 0;
    const box = container.getBBox();
    const totalW = svg.viewBox.baseVal.width || box.width;
    const keycapCenter = box.x + box.width / 2;
    const shiftSvg = totalW / 2 - keycapCenter;
    return (shiftSvg / totalW) * 100;
  }

  function recenterKeycap(tl, ctx, recenterBeat, tokens) {
    const { ms } = global.SlateMotion;
    const { lockupEl, scope } = ctx;
    const wordmark = scope.querySelector("#slate-wordmark");

    if (wordmark) {
      tl.set(wordmark, { opacity: 0 }, ms(recenterBeat.at));
    }

    tl.to(
      lockupEl,
      {
        xPercent: ctx.recenterXPercent,
        duration: ms(recenterBeat.dur),
        ease: tokens.easeEnter,
      },
      ms(recenterBeat.at)
    );
  }

  function ensureRevealLayer(sceneEl) {
    let reveal = sceneEl.querySelector("#slate-reveal");
    if (!reveal) {
      reveal = document.createElement("div");
      reveal.id = "slate-reveal";
      reveal.className = "slate-reveal";
      reveal.setAttribute("aria-hidden", "true");
      sceneEl.appendChild(reveal);
    }
    globalThis.gsap.set(reveal, { clipPath: "circle(0% at 50% 50%)", opacity: 0 });
    return reveal;
  }

  function mountLockup(lockupEl, variant, options) {
    const primary = parseSvg(global.SlateSvgAssets.primary);
    primary.classList.add("slate-lockup__primary");
    primary.setAttribute("role", "img");
    primary.setAttribute("aria-label", "Slate");

    const icon = parseSvg(global.SlateSvgAssets.iconmark);
    icon.classList.add("slate-lockup__icon");
    icon.setAttribute("aria-hidden", "true");

    lockupEl.innerHTML = "";
    lockupEl.appendChild(primary);
    if (variant === "outro") {
      lockupEl.appendChild(icon);
    }

    const keycap = wrapKeycap(primary);
    const container = primary.querySelector("#slate-container");
    const trace = createTrace(primary, container);

    const caret = document.createElement("div");
    caret.className = "slate-caret";
    caret.id = "slate-caret";
    lockupEl.appendChild(caret);

    const symbol = primary.querySelector("#slate-badge-symbol");
    if (symbol) symbol.setAttribute("pathLength", "100");

    const ctx = {
      scope: primary,
      primarySvg: primary,
      iconSvg: icon,
      lockupEl,
      keycapEl: keycap,
      containerEl: container,
      symbolEl: symbol,
      traceEl: trace,
      caretEl: caret,
      recenterXPercent: computeRecenterXPercent(primary),
      sceneEl: options.sceneEl || null,
      revealEl: options.revealEl || null,
      iconStageEl: null,
      transparent: options.transparent || false,
    };

    if (variant === "outro") {
      global.SlateComponents.wordmark.showAllLetters(primary);
      globalThis.gsap.set(caret, { opacity: 1 });
      const last = primary.querySelector("#slate-wm-4-e");
      if (last) global.SlateComponents.wordmark.positionCaret(caret, last, primary, lockupEl);
    } else {
      globalThis.gsap.set(keycap, { opacity: 0, scale: 0.97 });
      globalThis.gsap.set(primary.querySelector("#slate-badge-divider"), { scaleY: 0 });
      globalThis.gsap.set(primary.querySelector("#slate-badge-s"), { opacity: 0, y: 20 });
      if (symbol) {
        globalThis.gsap.set(symbol, { strokeDasharray: 100, strokeDashoffset: 100 });
      }
      global.SlateMotion.LETTER_IDS.forEach((sel) => {
        const el = primary.querySelector(sel);
        if (el) globalThis.gsap.set(el, { opacity: 0 });
      });
      globalThis.gsap.set(caret, { opacity: 0 });
    }

    return ctx;
  }

  function buildTimeline(variant, ctx) {
    const { TOKENS, BEATS, ms } = global.SlateMotion;
    const beats = BEATS[variant];
    const cmd = global.SlateComponents.commandSymbol;
    const key = global.SlateComponents.keyContainer;
    const wm = global.SlateComponents.wordmark;
    const reveal = global.SlateComponents.screenReveal;
    const tl = globalThis.gsap.timeline({ paused: true });

    if (variant === "boot") {
      key.containerIn(tl, ctx.keycapEl, beats.containerIn, TOKENS);
      cmd.drawOn(tl, "#slate-badge-symbol", beats.draw, TOKENS, ctx.scope);
      wm.dividerIn(tl, "#slate-badge-divider", beats.dividerIn, TOKENS, ctx.scope);
      wm.sIn(tl, "#slate-badge-s", beats.sIn, TOKENS, ctx.scope);
      wm.typeIn(tl, ctx, beats.wordmark, TOKENS);
      wm.caretHoldBlink(tl, ctx, beats.lockupHold, TOKENS);
    } else if (variant === "intro") {
      key.containerIn(tl, ctx.keycapEl, beats.containerIn, TOKENS);
      cmd.drawOn(tl, "#slate-badge-symbol", beats.draw, TOKENS, ctx.scope);
      wm.dividerIn(tl, "#slate-badge-divider", beats.dividerIn, TOKENS, ctx.scope);
      wm.sIn(tl, "#slate-badge-s", beats.sIn, TOKENS, ctx.scope);
      key.press(tl, ctx, beats.pressDown, beats.pressHold, beats.pressUp, TOKENS);
      key.trace(tl, ctx.traceEl, beats.trace, TOKENS);
      wm.typeIn(tl, ctx, beats.wordmark, TOKENS);
      wm.caretBlink(tl, ctx.caretEl, beats.caretBlink);
    }

    if (variant === "boot") {
      wm.backspace(tl, ctx, beats.backspace, TOKENS);
      wm.caretExit(tl, ctx.caretEl, beats.caretExit);
      recenterKeycap(tl, ctx, beats.recenter, TOKENS);
      key.press(tl, ctx, beats.pressDown, beats.pressHold, beats.pressUp, TOKENS);
      key.trace(tl, ctx.traceEl, beats.trace, TOKENS);
      reveal.reveal(tl, ctx, beats.screenReveal, TOKENS);
    }

    if (variant === "intro") {
      // intro ends on full lockup hold (video branding)
    }

    if (variant === "outro") {
      tl.to({}, { duration: ms(beats.hold.dur) }, ms(beats.hold.at));
      wm.backspace(tl, ctx, beats.backspace, TOKENS);
      wm.caretExit(tl, ctx.caretEl, beats.caretExit);
      tl.to(
        ctx.lockupEl,
        { xPercent: ctx.recenterXPercent, duration: ms(beats.recenter.dur), ease: TOKENS.easeEnter },
        ms(beats.recenter.at)
      );
      key.press(tl, ctx, beats.pressDown, beats.pressHold, beats.pressUp, TOKENS);
      key.iconResolve(tl, ctx, beats.iconResolve, TOKENS);
    }

    return tl;
  }

  function init(options) {
    const {
      compositionId,
      variant = "boot",
      theme = "light",
      transparent = false,
    } = options;

    const scene = document.querySelector(".slate-scene");
    if (scene) {
      scene.classList.remove("slate-scene--light", "slate-scene--dark", "slate-scene--transparent");
      if (transparent) scene.classList.add("slate-scene--transparent");
      scene.classList.add(theme === "dark" ? "slate-scene--dark" : "slate-scene--light");
    }

    const lockupEl = document.getElementById("slate-lockup");
    if (!lockupEl) throw new Error("Missing #slate-lockup");

    const revealEl = scene ? ensureRevealLayer(scene) : null;

    const ctx = mountLockup(lockupEl, variant, {
      sceneEl: scene,
      revealEl,
      transparent,
    });
    const tl = buildTimeline(variant, ctx);

    global.__timelines = global.__timelines || {};
    global.__timelines[compositionId] = tl;

    return { timeline: tl, ctx };
  }

  global.SlateSting = { init, mountLockup, buildTimeline };
})(typeof window !== "undefined" ? window : globalThis);
