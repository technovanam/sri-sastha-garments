import React, { useLayoutEffect, useRef } from "react";

/* One line of very large type that always fills its box: it grows until it reaches the
   height limit, then the letters get wider, the way knitted cloth stretches. */
const NARROW = 62, WIDE = 125;
export function FitText({ text, className = "", max = 0.4 }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current, ink = el.firstChild;
    let dead = false;
    const fit = () => {
      const W = el.clientWidth; if (dead || !W) return;
      const width = (wdth) => { ink.style.fontStretch = wdth + "%"; return ink.getBoundingClientRect().width / 100; };
      ink.style.fontSize = "100px";
      const narrow = width(NARROW), size = Math.min(W / narrow, window.innerHeight * max);
      let lo = NARROW, hi = WIDE;
      if (width(WIDE) * size <= W) lo = WIDE; else for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; width(m) * size <= W ? (lo = m) : (hi = m); }
      ink.style.fontStretch = lo + "%"; ink.style.fontSize = (size * 0.985).toFixed(1) + "px";
    };
    fit(); document.fonts?.ready.then(fit); document.fonts?.addEventListener?.("loadingdone", fit);
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => { dead = true; ro.disconnect(); document.fonts?.removeEventListener?.("loadingdone", fit); };
  }, [text, max]);
  return <span ref={ref} className={"fit " + className} aria-hidden="true"><span className="fit-ink">{[...text].map((l, i) => <i key={i} style={{ "--i": i }}>{l === " " ? "\u00a0" : l}</i>)}</span></span>;
}
