import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Plus } from "lucide-react";
import { PRODUCTS } from "../data.js";
import { PAPERS } from "../theme.js";
import { reduceMotion, isSmall, picked } from "../motion.js";
import { swatchBg } from "./Garment.jsx";
import room from "../assets/room.webp";

/* Clothes on hangers: src/assets/hang/<product id>-<colour number, from 0>.webp.
   Every picture has the hook at the top centre. AI-made; real photos can replace them under the same name. */
const files = import.meta.glob("../assets/hang/*.webp", { eager: true, import: "default" });
export const hangSrc = (id, c = 0) => files[`../assets/hang/${id}-${c}.webp`];

const SPEED = 0.32; // styles per second while the rail moves by itself
const N = PRODUCTS.length, mod = (i) => ((i % N) + N) % N;
const near = (d) => { const m = mod(d + N / 2); return m - N / 2; }; // shortest way round
const sizes = (p) => p.sizes[0] + "–" + p.sizes[p.sizes.length - 1];

export function Rail({ list, toggle }) {
  const box = useRef(null), els = useRef([]), s = useRef({ pos: -1.2, to: 0, v: 0, raf: 0, last: 0, vis: false, drag: null, moved: 0, hold: false, rest: 0, mx: 0, my: 0, a: PRODUCTS.map(() => 0), w: PRODUCTS.map(() => 0) });
  const [i, setI] = useState(0), [cols, setCols] = useState(() => PRODUCTS.map((p) => picked[p.id] || 0));
  const p = PRODUCTS[i], inList = list.includes(p.id);

  const place = () => {
    const st = s.current, W = box.current?.clientWidth || 0, small = isSmall(), gap = small ? W * 0.62 : Math.min(W * 0.235, 420);
    els.current.forEach((el, k) => {
      if (!el) return;
      const d = near(k - st.pos), far = Math.abs(d), side = Math.min(1, far), z = 1 - 0.2 * side - 0.05 * Math.max(0, far - 1);
      el.style.visibility = Math.abs(d * gap) > W / 2 + 260 ? "hidden" : "visible";
      el.style.transform = `translate3d(${(d * gap).toFixed(1)}px,0,0) scale(${z.toFixed(3)})`;
      el.style.zIndex = Math.round(20 - far * 4);
      // turned a little on the rail, plus the swing from being moved
      el.firstChild.style.transform = `perspective(1100px) rotateY(${(Math.max(-1, Math.min(1, d)) * -34).toFixed(2)}deg) rotate(${st.a[k].toFixed(2)}deg)`;
    });
  };
  const run = (now) => {
    const st = s.current, dt = Math.min(0.034, (now - st.last) / 1000 || 0.016); st.last = now;
    if (!st.hold && !st.drag && now > st.rest) st.to += dt * SPEED;
    const was = st.pos, wasV = st.v;
    if (!st.drag) st.pos += (st.to - st.pos) * (1 - Math.exp(-dt * 5.5));
    st.v = (st.pos - was) / Math.max(dt, 0.001);
    const push = Math.max(-60, Math.min(60, (st.v - wasV) / Math.max(dt, 0.001))) * 3.2; // clothes lag behind, then swing back
    let busy = !st.hold || Math.abs(st.to - st.pos) > 0.0008 || !!st.drag;
    for (let k = 0; k < N; k++) {
      st.w[k] += (push - st.a[k] * (34 + k * 1.7) - st.w[k] * 2.1) * dt; st.a[k] = Math.max(-16, Math.min(16, st.a[k] + st.w[k] * dt));
      if (Math.abs(st.a[k]) > 0.03 || Math.abs(st.w[k]) > 0.1) busy = true;
    }
    place(); setI(mod(Math.round(st.pos)));
    st.raf = busy && st.vis ? requestAnimationFrame(run) : 0;
  };
  const wake = () => { const st = s.current; if (reduceMotion()) { st.pos = st.to; place(); setI(mod(Math.round(st.pos))); return; } if (!st.raf && st.vis) { st.last = performance.now(); st.raf = requestAnimationFrame(run); } };
  // The rail moves by itself. It stops while the mouse is on the clothes or the card, or the keyboard is used, and waits a little after a tap.
  const rest = () => { s.current.rest = performance.now() + 3500; };
  const hold = (on) => { const st = s.current; if (st.hold === on) return; st.hold = on; if (on) { if (performance.now() > st.rest) st.to = Math.round(st.pos); } else st.rest = Math.max(st.rest, performance.now() + 250); wake(); };
  const hover = (e) => {
    const st = s.current; if (e.pointerType !== "mouse" || (e.clientX === st.mx && e.clientY === st.my)) return; // clothes passing under a still mouse don't count
    st.mx = e.clientX; st.my = e.clientY; hold(!!e.target.closest(".rail-swing,.rail-card,.rail-btn"));
  };
  const step = (d) => { rest(); s.current.to = Math.round(s.current.to) + d; wake(); };
  const show = (k) => { const st = s.current; rest(); st.to = Math.round(st.pos) + near(k - Math.round(st.pos)); wake(); };

  useEffect(() => {
    const st = s.current; if (reduceMotion()) st.pos = 0; place();
    const io = new IntersectionObserver(([e]) => { st.vis = e.isIntersecting; if (st.vis) wake(); }, { threshold: 0.25 }); io.observe(box.current);
    const ro = new ResizeObserver(place); ro.observe(box.current);
    return () => { io.disconnect(); ro.disconnect(); cancelAnimationFrame(st.raf); st.raf = 0; };
  }, []);

  const down = (e) => { if (e.button) return; const st = s.current; st.drag = { x: e.clientX, pos: st.pos, id: e.pointerId }; st.moved = 0; };
  const move = (e) => {
    const st = s.current, g = st.drag; if (!g) return; const dx = e.clientX - g.x; st.moved = Math.max(st.moved, Math.abs(dx));
    if (st.moved > 6 && !g.held) { g.held = true; try { e.currentTarget.setPointerCapture(g.id); } catch {} }
    st.pos = g.pos - dx / (isSmall() ? box.current.clientWidth * 0.62 : Math.min(box.current.clientWidth * 0.235, 420)); if (reduceMotion()) place(); else wake();
  };
  const up = () => { const st = s.current; if (!st.drag) return; const far = st.pos - st.drag.pos; st.drag = null; rest(); st.to = Math.abs(far) > 0.18 && Math.round(st.pos) === Math.round(st.pos - far) ? Math.round(st.pos - far) + Math.sign(far) : Math.round(st.pos); wake(); };
  const pick = (c) => { rest(); s.current.to = Math.round(s.current.pos); picked[p.id] = c; setCols(cols.map((v, k) => (k === i ? c : v))); s.current.w[i] += 55; wake(); };

  return (
    <section className="rail" aria-label="The collection" onPointerMove={hover} onPointerLeave={() => hold(false)} onFocus={(e) => { if (e.target.matches(":focus-visible")) hold(true); }} onBlur={() => hold(false)} style={{ "--paper": PAPERS[i % PAPERS.length] }}>
      <div className="rail-room" style={{ backgroundImage: `url(${room})` }} />
      <div className="wrap rail-head">
        <h2>Eight lines. Every size. Ready to ship.</h2>
        <p>Point at the clothes to stop the rail, or drag it.</p>
      </div>
      <div className="rail-stage" ref={box} tabIndex={0} aria-label="Clothes rail. Use the left and right arrow keys." onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <i className="rail-bar" />
        {PRODUCTS.map((q, k) => (
          <div className="rail-item" key={q.id} ref={(e) => { els.current[k] = e; }} onClick={() => { if (s.current.moved < 7 && k !== i) show(k); }}>
            <div className="rail-swing"><img key={cols[k]} src={hangSrc(q.id, cols[k]) || hangSrc(q.id)} alt={k === i ? q.name + " on a hanger" : ""} draggable="false" decoding="async" /></div>
          </div>
        ))}
        <button className="rail-btn prev" onPointerDown={(e) => e.stopPropagation()} onClick={() => step(-1)} aria-label="Previous style"><ArrowLeft size={22} /></button>
        <button className="rail-btn next" onPointerDown={(e) => e.stopPropagation()} onClick={() => step(1)} aria-label="Next style"><ArrowRight size={22} /></button>
      </div>
      <div className="wrap rail-foot">
        <div className="rail-card">
          <div className="rail-name" key={p.id}><h3><a href={"#/product/" + p.id}>{p.name}</a></h3><p>{p.cat === "boys" ? "Boys" : "Ladies"} · Sizes {sizes(p)} · Min. {p.moq}</p></div>
          <div className="swatches">{p.colors.map((col, k) => <button key={col} className={"swatch" + (k === cols[i] ? " is-on" : "")} style={{ background: swatchBg(col) }} onClick={() => pick(k)} aria-label={"Colour " + (k + 1)} aria-pressed={k === cols[i]} />)}</div>
          <div className="rail-actions">
            <a className="text-link" href="#/shop">View as grid</a>
            <button className={"btn " + (inList ? "btn-line" : "btn-red")} onClick={() => toggle(p.id)}>{inList ? <><Check size={17} aria-hidden="true" /> Added</> : <><Plus size={17} aria-hidden="true" /> Enquire</>}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
