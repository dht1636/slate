/**
 * Keycap container: entrance, pronounced press, focus-ring trace.
 */
(function (global) {
  const { ms } = global.SlateMotion;

  function containerIn(tl, keycapEl, beat, tokens) {
    globalThis.gsap.set(keycapEl, { opacity: 0, scale: 0.97, transformOrigin: "50% 100%" });
    tl.to(
      keycapEl,
      {
        opacity: 1,
        scale: 1,
        duration: ms(beat.dur),
        ease: tokens.easeEnter,
      },
      ms(beat.at)
    );
  }

  function press(tl, ctx, downBeat, holdBeat, upBeat, tokens) {
    const { keycapEl, symbolEl, containerEl } = ctx;
    const baseStroke = tokens.geometry.containerStroke;
    const travel = tokens.pressTravel * tokens.geometry.primaryHeight;
    const press = { sw: baseStroke };

    const applyStroke = (w) => {
      if (symbolEl) symbolEl.setAttribute("stroke-width", w);
      if (containerEl) containerEl.setAttribute("stroke-width", w);
    };

    tl.to(
      keycapEl,
      {
        y: travel,
        scale: tokens.pressScale,
        duration: ms(downBeat.dur),
        ease: tokens.easeTravelDown,
        transformOrigin: "50% 100%",
      },
      ms(downBeat.at)
    );

    tl.to(
      press,
      {
        sw: baseStroke * tokens.pressInkGain,
        duration: ms(downBeat.dur),
        ease: tokens.easeTravelDown,
        onUpdate: () => applyStroke(press.sw),
      },
      ms(downBeat.at)
    );

    tl.to({}, { duration: ms(holdBeat.dur) }, ms(holdBeat.at));

    tl.to(
      keycapEl,
      {
        y: 0,
        scale: tokens.overshootScale,
        duration: ms(upBeat.dur) * 0.55,
        ease: tokens.easeSnapReturn,
        transformOrigin: "50% 100%",
      },
      ms(upBeat.at)
    );
    tl.to(
      keycapEl,
      {
        scale: 1,
        duration: ms(upBeat.dur) * 0.45,
        ease: tokens.easeSnapReturn,
      },
      ms(upBeat.at) + ms(upBeat.dur) * 0.55
    );

    tl.to(
      press,
      {
        sw: baseStroke,
        duration: ms(upBeat.dur),
        ease: tokens.easeSnapReturn,
        onUpdate: () => applyStroke(press.sw),
      },
      ms(upBeat.at)
    );
  }

  function trace(tl, traceEl, beat, tokens) {
    if (!traceEl) return;
    traceEl.setAttribute("pathLength", "100");
    globalThis.gsap.set(traceEl, {
      strokeDasharray: 100,
      strokeDashoffset: 100,
      opacity: tokens.traceOpacity,
    });
    tl.to(
      traceEl,
      {
        strokeDashoffset: 0,
        duration: ms(beat.dur),
        ease: tokens.easeTrace,
      },
      ms(beat.at)
    );
    tl.to(traceEl, { opacity: 0, duration: 0.08 }, ms(beat.at) + ms(beat.dur) - 0.08);
  }

  function recenter(tl, lockupEl, beat, tokens) {
    tl.to(
      lockupEl,
      {
        x: 0,
        duration: ms(beat.dur),
        ease: tokens.easeEnter,
      },
      ms(beat.at)
    );
  }

  /**
   * Morph keycap into solid app icon at lockup center.
   */
  function iconResolve(tl, ctx, beat, tokens) {
    const { primarySvg, iconSvg, keycapEl } = ctx;
    const start = ms(beat.at);
    const dur = ms(beat.dur);

    tl.to(
      keycapEl,
      {
        scale: 0.88,
        opacity: 0,
        duration: dur * 0.55,
        ease: tokens.easeDraw,
        transformOrigin: "50% 50%",
      },
      start
    );

    if (primarySvg) {
      tl.to(primarySvg, { opacity: 0, duration: dur * 0.15, ease: "none" }, start + dur * 0.45);
    }

    if (iconSvg) {
      tl.set(iconSvg, { opacity: 0, scale: 0.9 }, start);
      tl.to(
        iconSvg,
        {
          opacity: 1,
          scale: 1,
          duration: dur * 0.45,
          ease: tokens.easeSnapReturn,
        },
        start + dur * 0.55
      );
    }
  }

  global.SlateComponents = global.SlateComponents || {};
  global.SlateComponents.keyContainer = {
    containerIn,
    press,
    trace,
    recenter,
    iconResolve,
  };
})(typeof window !== "undefined" ? window : globalThis);
