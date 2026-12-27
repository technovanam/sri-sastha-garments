import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Pause, Play, Plus } from "lucide-react";
import { PRODUCTS } from "../data.js";
import { paperOf } from "../theme.js";
import { reduceMotion, isSmall } from "../motion.js";
import { wornSrc } from "./Worn.jsx";
import { walkSrc, createWalker } from "./Walker.jsx";
import { FitText } from "./FitText.jsx";
import { wantsIntro } from "./Intro.jsx";

const N = PRODUCTS.length, WALK = 2600, STAY = 3000;
const mod = (i) => ((i % N) + N) % N;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* Where a model stands. d = 0 is the front of the ramp, 1, 2, 3 wait behind, -1 has walked past.
   [distance to the side, height above the floor line, size, visibility] */
const SPOTS = {
  wide: { "-1": [-0.8, -0.3, 1.5, 0], 0: [0, 0, 1, 1], 1: [0.25, 0.15, 0.62, 1], 2: [0.385, 0.215, 0.43, 1], 3: [0.47, 0.25, 0.32, 0] },
  tall: { "-1": [-1.3, -0.2, 1.45, 0], 0: [-0.04, 0, 1, 1], 1: [0.33, 0.15, 0.56, 1], 2: [0.5, 0.2, 0.4, 0], 3: [0.6, 0.22, 0.3, 0] },
};
const spot = (d, set) => {
  const c = Math.max(-1, Math.min(3, d)), lo = Math.min(2, Math.floor(c)), t = c - lo, a = set[lo], b = set[lo + 1];
  return a.map((v, k) => mix(v, b[k], t));
};

/* Homepage opening: the models walk up the ramp one after another. */
export function Ramp({ list, toggle, children }) {
  const box = useRef(null), els = useRef([]), s = useRef({ pos: 0, to: 0, raf: 0 });
  const cans = useRef([]), walkers = useRef([]);
  const [i, setI] = useState(0), [prev, setPrev] = useState(0), [play, setPlay] = useState(!reduceMotion()), [more, setMore] = useState(false), [nudge, setNudge] = useState(0);
  const p = PRODUCTS[i], inList = list.includes(p.id);

  const place = (moving = 0) => {
    const el = box.current; if (!el) return;
    const W = el.clientWidth, H = el.clientHeight, set = isSmall() ? SPOTS.tall : SPOTS.wide, { pos } = s.current;
    els.current.forEach((m, k) => {
      if (!m) return;
      let d = mod(k - pos); if (d > N - 1.001) d -= N; // the one that has just walked past
      const [x, y, z, o] = spot(d, set), film = m.classList.contains("has-film");
      const step = moving && !film ? Math.floor(moving * 8) : -1, bob = moving && !film ? Math.abs(Math.sin(moving * 8 * Math.PI)) * 0.009 * H * z : 0;
      m.style.transform = `translate3d(${(x * W).toFixed(1)}px,${(-(y * H) - bob).toFixed(1)}px,0) scale(${z.toFixed(4)})`;
      m.style.opacity = d < 0 ? 1 : o; m.style.visibility = d <= -0.999 || (o < 0.01 && d > 0) ? "hidden" : "visible"; m.style.zIndex = d < -0.02 ? 70 : Math.round(50 - d * 10); // leaving: in front of the text
      m.dataset.step = step < 0 || step > 7 ? "stand" : step % 2 ? "right" : "left";
    });
  };
  const go = (d) => {
    const st = s.current; st.to = Math.round(st.to) + d;
    const next = mod(st.to), show = () => setI((was) => { if (was !== next) setPrev(was); return next; });
    cancelAnimationFrame(st.raf);
    if (reduceMotion()) { st.pos = st.to; place(); show(); return; }
    const a = st.pos, t0 = performance.now(); let told = false;
    box.current?.classList.add("is-walking");
    const run = (now) => {
      const t = Math.min(1, Math.max(0, (now - t0) / WALK)); st.pos = mix(a, st.to, ease(t));
      if (t > 0.3 && !told) { told = true; show(); }
      place(t < 1 ? Math.max(0.001, t) : 0);
      if (t < 1) st.raf = requestAnimationFrame(run); else box.current?.classList.remove("is-walking");
    };
    st.raf = requestAnimationFrame(run);
  };
  useEffect(() => {
    place(); const ro = new ResizeObserver(() => place()); ro.observe(box.current);
    const t = setTimeout(() => setMore(true), 900); // pictures further back load after the first ones
    return () => { ro.disconnect(); clearTimeout(t); cancelAnimationFrame(s.current.raf); };
  }, []);
  useEffect(() => { place(); }, [more]);

  // The walk itself: a short looping video per person. Only those near the front are loaded and playing.
  useEffect(() => {
    if (reduceMotion() || !more) return;
    const el = box.current; let raf = 0, vis = true, lastPos = s.current.pos, lastT = 0;
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(loop); el.parentElement.classList.toggle("is-off", !vis); }, { threshold: 0.02 });
    const loop = (now) => {
      raf = 0; const { pos } = s.current, dt = Math.max(1, now - lastT), v = Math.abs(pos - lastPos) / dt * 1000; lastPos = pos; lastT = now;
      const on = vis && !document.hidden && walking.current, r = v > 0.12 ? 1.15 : 1, ahead = isSmall() ? 1.6 : 2.6;
      PRODUCTS.forEach((q, k) => {
        let d = mod(k - pos); if (d > N - 1.001) d -= N;
        const near = d > -1 && d < ahead, w = walkers.current[k];
        if (near && !w && cans.current[k] && walkSrc(q.id)) walkers.current[k] = createWalker(walkSrc(q.id), cans.current[k], () => { els.current[k]?.classList.add("has-film"); });
        else if (w) { w.play(on && near, r); if (near) w.draw(); }
      });
      if (vis) raf = requestAnimationFrame(loop);
    };
    io.observe(el);
    return () => { cancelAnimationFrame(raf); vis = false; io.disconnect(); walkers.current.forEach((w) => w?.destroy()); walkers.current = []; };
  }, [more]);
  const walking = useRef(play); walking.current = play;

  // Next model every few seconds, only while the ramp is on screen and nobody is using it.
  useEffect(() => {
    if (!play) return;
    const el = box.current; let vis = true, t = 0;
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { threshold: 0.4 }); io.observe(el);
    const tick = () => { if (vis && !document.hidden && !el.parentElement.querySelector(".ramp-tag:hover,:focus-visible")) go(1); t = setTimeout(tick, WALK + STAY); };
    t = setTimeout(tick, STAY + (!nudge && wantsIntro && performance.now() < 4000 ? 1900 : 0));
    return () => { clearTimeout(t); io.disconnect(); };
  }, [play, nudge]);

  const drag = useRef(null);
  const user = (d) => { go(d); setNudge((n) => n + 1); };
  return (
    <section className={"ramp" + (play ? " is-live" : "")} style={{ background: paperOf(PRODUCTS[prev]) }} aria-label="Our styles on the ramp"
      onPointerDown={(e) => { drag.current = e.target.closest("a,button") ? null : [e.clientX, e.clientY]; }}
      onPointerUp={(e) => { const a = drag.current; drag.current = null; if (!a) return; const dx = e.clientX - a[0]; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - a[1])) user(dx < 0 ? 1 : -1); }}
      onPointerCancel={() => { drag.current = null; }}>
      <i className="ramp-paper" key={"b" + i} style={{ background: paperOf(p) }} />
      <div className="ramp-name wrap" key={"n" + i}>
        {isSmall() ? [p.name.split(" ")[0], p.name.split(" ").slice(1).join(" ")].filter(Boolean).map((l) => <FitText key={l} text={l} max={0.19} />) : <FitText text={p.name} max={0.44} />}
      </div>
      <div className="ramp-floor"><i /></div>
      <div className="ramp-stage" ref={box}>
        {PRODUCTS.map((q, k) => {
          const on = more || k < 3;
          return (
            <span key={q.id} className="ramp-model" ref={(m) => { els.current[k] = m; }} data-step="stand" data-vt={k === i ? q.id : undefined}>
              {on && <img className="rm-stand" src={wornSrc(q.id, 0)} alt={k === i ? q.name + " worn by a model" : ""} draggable="false" />}
              {on && wornSrc(q.id, "walk") && <img className="rm-walk" src={wornSrc(q.id, "walk")} alt="" draggable="false" />}
              {on && walkSrc(q.id) && <canvas className="rm-film" ref={(c) => { cans.current[k] = c; }} aria-hidden="true" />}
            </span>
          );
        })}
      </div>
      <div className="wrap ramp-front">
        <div className="ramp-copy">{children}</div>
        <div className="ramp-side">
          <div className="ramp-tag" key={"t" + i}>
            <a href={"#/product/" + p.id}><strong>{p.name}</strong><span>Sizes {p.sizes[0]}–{p.sizes[p.sizes.length - 1]} · Min. {p.moq}</span></a>
            <button className={"tag-add" + (inList ? " is-on" : "")} onClick={() => toggle(p.id)} aria-label={(inList ? "Remove " : "Enquire about ") + p.name}>{inList ? <Check size={20} strokeWidth={2.6} /> : <Plus size={20} strokeWidth={2.6} />}</button>
          </div>
          <div className="ramp-ctrl">
            <button onClick={() => user(-1)} aria-label="Previous style"><ArrowLeft size={20} /></button>
            <button onClick={() => setPlay(!play)} aria-label={play ? "Pause the ramp" : "Play the ramp"}>{play ? <Pause size={18} /> : <Play size={18} />}</button>
            <button onClick={() => user(1)} aria-label="Next style"><ArrowRight size={20} /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
