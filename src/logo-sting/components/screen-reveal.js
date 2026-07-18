/**
 * Cinematic screen reveal — iris opens from centered icon to hand off
 * to the next screen (auth, etc.). Auth UI is not part of this animation.
 */
(function (global) {
  const { ms } = global.SlateMotion;

  function reveal(tl, ctx, beat, tokens) {
    const { revealEl, sceneEl, transparent } = ctx;
    if (!revealEl) return;

    const start = ms(beat.at);
    const dur = ms(beat.dur);
    const hold = ms(beat.hold || 100);
    const revealStart = start + hold;

    globalThis.gsap.set(revealEl, {
      clipPath: "circle(0% at 50% 50%)",
      opacity: 1,
    });

    const breatheTarget = ctx.lockupEl;
    if (breatheTarget) {
      tl.to(
        breatheTarget,
        { scale: 1.05, duration: hold * 0.8, ease: tokens.easeEnter },
        start
      );
    }

    tl.to(
      revealEl,
      {
        clipPath: "circle(150% at 50% 50%)",
        duration: dur * 0.72,
        ease: tokens.easeReveal,
      },
      revealStart
    );

    if (ctx.lockupEl) {
      tl.to(
        ctx.lockupEl,
        { opacity: 0, duration: dur * 0.28, ease: "none" },
        revealStart + dur * 0.45
      );
    }

    // Transparent splash (Tauri): fade scene so auth underneath can show through.
    if (transparent && sceneEl) {
      tl.to(
        sceneEl,
        { opacity: 0, duration: dur * 0.2, ease: "none" },
        revealStart + dur * 0.8
      );
    }
  }

  global.SlateComponents = global.SlateComponents || {};
  global.SlateComponents.screenReveal = { reveal };
})(typeof window !== "undefined" ? window : globalThis);
