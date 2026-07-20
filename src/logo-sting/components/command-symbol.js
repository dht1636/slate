/**
 * ⌘ symbol draw-on (stroke centerline).
 */
(function (global) {
  const { ms } = global.SlateMotion;

  function drawOn(tl, selector, beat, tokens, scope) {
    const path = scope.querySelector(selector);
    if (!path) return;
    path.setAttribute("pathLength", "100");
    const baseStroke = parseFloat(path.getAttribute("stroke-width") || tokens.geometry.containerStroke);
    globalThis.gsap.set(path, {
      strokeDasharray: 100,
      strokeDashoffset: 100,
      strokeWidth: baseStroke,
    });
    tl.to(
      path,
      {
        strokeDashoffset: 0,
        duration: ms(beat.dur),
        ease: tokens.easeDraw,
      },
      ms(beat.at)
    );
  }

  global.SlateComponents = global.SlateComponents || {};
  global.SlateComponents.commandSymbol = { drawOn };
})(typeof window !== "undefined" ? window : globalThis);
