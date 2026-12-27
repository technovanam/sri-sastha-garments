import React, { useEffect, useRef, useState } from "react";
import { Garment } from "./Garment.jsx";

let webgl;
export const hasWebGL = () => {
  if (webgl === undefined) { try { const c = document.createElement("canvas"), g = c.getContext("webgl2"); webgl = !!g; g?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { webgl = false; } }
  return webgl;
};
let lib;
const load = async () => (lib ||= import("../three/index.js").then(async (m) => { await m.ready; return m; }));

/* Full 3D scene. Loads just before it scrolls into view; falls back to the flat drawing. */
export function Scene({ name, options, apiRef, className, label, fallback, onReady }) {
  const canvas = useRef(null), [state, setState] = useState(hasWebGL() ? "wait" : "off");
  useEffect(() => {
    if (state === "off") return;
    let api, dead = false;
    const el = canvas.current;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      load().then((m) => { if (dead) return; api = m[name](el, options); if (apiRef) apiRef.current = api; setState("on"); onReady?.(api); })
        .catch((err) => { console.error("3D scene failed:", err); if (!dead) setState("off"); });
    }, { rootMargin: "700px" });
    io.observe(el);
    return () => { dead = true; io.disconnect(); if (apiRef) apiRef.current = null; api?.dispose(); };
  }, []); // options are read once; live changes go through apiRef
  return (
    <div className={"scene is-" + state + " " + (className || "")}>
      {state === "off" ? fallback : <canvas ref={canvas} role="img" aria-label={label} />}
    </div>
  );
}

/* Small garment or fabric picture, rendered in 3D. It turns (or ripples) while hovered. */
export function Shot({ type, weave, color, className, rot = 0.42, live = false }) {
  const ref = useRef(null), box = useRef(null), s = useRef({ rot, amp: 0 }), [ok, setOk] = useState(hasWebGL()), [drawn, setDrawn] = useState(false);
  const spec = weave ? { kind: "cloth", weave, color } : { kind: "garment", type, color };
  const latest = useRef(spec); latest.current = spec;
  const seen = useRef(false), run = useRef(null);
  const paint = () => load().then((m) => { const el = ref.current; if (el) m.enqueue(el, () => { if (ref.current && m.draw(el, latest.current, s.current)) setDrawn(true); }); }).catch(() => setOk(false));
  useEffect(() => {
    if (!ok) return;
    const el = box.current, still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, hover = false, vis = false, last = 0, mod = null, dead = false;
    const frame = (now) => {
      raf = 0; if (dead || !vis || !mod) return;
      const dt = Math.min(0.05, (now - (last || now)) / 1000), on = hover || live, st = s.current; last = now;
      st.amp += ((on ? 1 : 0) - st.amp) * (1 - Math.exp(-dt * 5));
      if (!weave) { if (hover) st.rot += dt * 1.5 * st.amp; else if (live) { const goal = rot + Math.sin(now / 1900) * 0.38 + Math.round((st.rot - rot) / 6.2832) * 6.2832; st.rot += (goal - st.rot) * (1 - Math.exp(-dt * 3)); } else { const back = rot + Math.round((st.rot - rot) / 6.2832) * 6.2832; st.rot += (back - st.rot) * (1 - Math.exp(-dt * 5)); } }
      mod.tick(now); mod.draw(ref.current, latest.current, st);
      if (on || st.amp > 0.01) raf = requestAnimationFrame(frame); else last = 0;
    };
    const go = () => { if (!still && !raf && mod && vis) { last = 0; raf = requestAnimationFrame(frame); } };
    run.current = () => { if (!raf) paint(); };
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); seen.current = true; load().then((m) => { mod = m; paint(); if (live) go(); }).catch(() => setOk(false)); } }, { rootMargin: "500px" });
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && live) go(); });
    const zone = el.closest("[data-spin]") || el;
    const inn = (e) => { if (e.pointerType === "mouse") { hover = true; go(); } }, out = () => { hover = false; };
    zone.addEventListener("pointerenter", inn); zone.addEventListener("pointerleave", out);
    const ro = new ResizeObserver(() => seen.current && run.current()); ro.observe(el);
    near.observe(el); io.observe(el);
    return () => { dead = true; cancelAnimationFrame(raf); near.disconnect(); io.disconnect(); ro.disconnect(); zone.removeEventListener("pointerenter", inn); zone.removeEventListener("pointerleave", out); const c = ref.current; lib?.then((m) => m.cancel(c)); };
  }, [ok]);
  useEffect(() => { if (seen.current) run.current?.(); }, [color, type, weave]);
  if (!ok) return weave ? <div className={"shot fabric fabric-" + weave + " " + (className || "")} style={{ "--c": color }} /> : <div className={"shot " + (className || "")}><Garment type={type} color={color} /></div>;
  return <div ref={box} className={"shot" + (drawn ? " is-drawn" : "") + " " + (className || "")} aria-hidden="true"><canvas ref={ref} /></div>;
}
