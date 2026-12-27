import React, { useEffect, useRef } from "react";
import logo from "../assets/logo.png";
import cloth from "../assets/fabric/cloth.webp";
import { reduceMotion } from "../motion.js";

const SEW = 6500, REST = 5000; // milliseconds to sew the logo, and to show it before it is sewn again

/* Works out every stitch from the logo picture itself, so a new logo.png is sewn without other changes.
   Returns [x1, y1, x2, y2] in picture pixels: the outer ring first, then the parts inside it. */
function plan(img) {
  const W = 460, H = Math.round((W * img.naturalHeight) / img.naturalWidth), c = document.createElement("canvas");
  c.width = W; c.height = H; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
  const px = g.getImageData(0, 0, W, H).data, on = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) on[i] = px[i * 4 + 3] > 120 && px[i * 4 + 1] < 140 ? 1 : 0;
  // separate the parts
  const part = new Int32Array(W * H), size = [0]; let n = 0;
  for (let i = 0; i < W * H; i++) {
    if (!on[i] || part[i]) continue; n++; size[n] = 0; const st = [i]; part[i] = n;
    while (st.length) { const k = st.pop(), x = k % W; size[n]++; for (const m of [k - W, k + W, x ? k - 1 : -1, x < W - 1 ? k + 1 : -1]) if (m >= 0 && m < W * H && on[m] && !part[m]) { part[m] = n; st.push(m); } }
  }
  const at = (x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= W || y >= H ? 0 : part[y * W + x]; };
  let ring = 0; for (let x = 0; x < W && !ring; x++) ring = at(x, H / 2);
  const out = [], cx = W / 2, cy = H / 2;
  for (let k = 0; k < 760; k++) { // ring: stitches across the band
    const a = -Math.PI / 2 + (k / 760) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a) * (H / W); let r0 = 0, r1 = 0;
    for (let r = W / 2 + 2; r > 40; r -= 0.5) { const h = at(cx + dx * r, cy + dy * r) === ring; if (h && !r1) r1 = r; if (!h && r1) { r0 = r; break; } }
    if (r1 && r0) out.push(k % 2 ? [cx + dx * r0, cy + dy * r0, cx + dx * r1, cy + dy * r1] : [cx + dx * r1, cy + dy * r1, cx + dx * r0, cy + dy * r0]);
  }
  const ax = Math.cos(-0.5), ay = Math.sin(-0.5), max = 26; // inside: slanted rows, long rows split like real filling stitches
  for (let p = 1; p <= n; p++) {
    if (p === ring || size[p] < 60) continue; let row = 0;
    for (let v = -W; v < W; v += 1.7, row++) {
      const line = []; let from = null;
      for (let u = -W; u <= W; u += 0.7) {
        const x = cx + ax * u - ay * v, y = cy + ay * u + ax * v, h = at(x, y) === p;
        if (h && from === null) from = u;
        if (from !== null && (!h || u - from > max - (row % 3) * 7)) { if (u - from > 1.2) line.push([cx + ax * from - ay * v, cy + ay * from + ax * v, x, y]); from = h ? u : null; }
      }
      out.push(...(row % 2 ? line.reverse().map(([a, b, c2, d]) => [c2, d, a, b]) : line));
    }
  }
  return { W, H, list: out };
}

export function StitchLogo({ alt }) {
  const box = useRef(null), sewn = useRef(null), top = useRef(null);
  useEffect(() => {
    const el = box.current, a = sewn.current, b = top.current, g = a.getContext("2d"), o = b.getContext("2d"), img = new Image();
    let raf = 0, vis = false, dead = false, p = null, done = 0, t0 = 0, held = 0, S = 1, size = 0;
    const fit = () => {
      const d = Math.min(2, window.devicePixelRatio || 1), n = Math.round(el.clientWidth * d); if (!n || n === size) return; size = n;
      a.width = a.height = b.width = b.height = n; S = (n * 0.72) / p.W; const k = done; done = 0; sew(k);
    };
    const place = (x, y) => [x * S + (size - p.W * S) / 2, y * S + (size - p.H * S) / 2];
    const sew = (to) => {
      g.lineCap = "round";
      for (; done < to; done++) {
        const [x1, y1, x2, y2] = p.list[done], [ax, ay] = place(x1, y1), [bx, by] = place(x2, y2), w = S * 1.9, tone = (done * 37) % 5;
        g.lineWidth = w * 1.25; g.strokeStyle = "rgba(70,0,4,.5)"; g.beginPath(); g.moveTo(ax + w * 0.25, ay + w * 0.5); g.lineTo(bx + w * 0.25, by + w * 0.5); g.stroke();
        const s = g.createLinearGradient(ax, ay, bx, by); s.addColorStop(0, "#a3060d"); s.addColorStop(0.45, ["#ee1a22", "#f4262c", "#e8141c", "#f8343a", "#ea1820"][tone]); s.addColorStop(1, "#ad070f");
        g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
        g.lineWidth = w * 0.22; g.strokeStyle = "rgba(255,190,185,.5)"; g.beginPath(); g.moveTo(ax * 0.7 + bx * 0.3, ay * 0.7 + by * 0.3 - w * 0.2); g.lineTo(ax * 0.35 + bx * 0.65, ay * 0.35 + by * 0.65 - w * 0.2); g.stroke();
      }
    };
    const needle = (now) => { // thread and needle, on their own layer
      const k = Math.min(p.list.length - 1, done), [x1, y1, x2, y2] = p.list[k], u = 0.5 + 0.5 * Math.sin(now / 42), [x, y] = place(x1 + (x2 - x1) * u, y1 + (y2 - y1) * u);
      const lift = (0.5 + 0.5 * Math.sin(now / 84)) * size * 0.022, L = size * 0.2, ang = -0.95, dx = Math.cos(ang), dy = Math.sin(ang), tx = x + dx * lift, ty = y + dy * lift, ex = tx + dx * L, ey = ty + dy * L;
      o.clearRect(0, 0, size, size); o.lineCap = "round";
      o.strokeStyle = "rgba(22,19,28,.16)"; o.lineWidth = size * 0.01; o.beginPath(); o.moveTo(x + size * 0.01, y + size * 0.012); o.lineTo(ex + size * 0.035, ey + size * 0.07); o.stroke();
      o.strokeStyle = "#d50d15"; o.lineWidth = Math.max(1.5, S * 1.7); o.beginPath(); o.moveTo(x, y); o.bezierCurveTo(x - size * 0.09, y - size * 0.14, ex - size * 0.16, ey - size * 0.06, ex - dx * L * 0.07, ey - dy * L * 0.07); o.bezierCurveTo(ex + size * 0.08, ey + size * 0.02, size * 0.86, size * 0.3, size * 0.93, size * 0.12); o.stroke();
      const m = o.createLinearGradient(tx - dy * 4, ty + dx * 4, tx + dy * 4, ty - dx * 4); m.addColorStop(0, "#7d828b"); m.addColorStop(0.5, "#fff"); m.addColorStop(1, "#8a8f99"); const w = size * 0.0062;
      o.fillStyle = m; o.beginPath(); o.moveTo(tx, ty); o.lineTo(tx + dx * L * 0.3 - dy * w, ty + dy * L * 0.3 + dx * w); o.lineTo(ex - dy * w, ey + dx * w); o.arc(ex, ey, w, ang + Math.PI / 2, ang - Math.PI / 2, true); o.lineTo(tx + dx * L * 0.3 + dy * w, ty + dy * L * 0.3 - dx * w); o.fill();
      o.strokeStyle = "#3a3d44"; o.lineWidth = w * 0.7; o.beginPath(); o.moveTo(ex - dx * L * 0.03, ey - dy * L * 0.03); o.lineTo(ex - dx * L * 0.12, ey - dy * L * 0.12); o.stroke();
    };
    const loop = (now) => {
      raf = 0; if (!vis || dead) return;
      const t = now - t0;
      if (t < SEW) { sew(Math.floor((t / SEW) * p.list.length)); needle(now); el.classList.remove("is-done", "is-out"); }
      else if (t < SEW + REST) { sew(p.list.length); o.clearRect(0, 0, size, size); el.classList.add("is-done"); }
      else if (t < SEW + REST + 500) el.classList.add("is-out");
      else { g.clearRect(0, 0, size, size); done = 0; t0 = now; }
      raf = requestAnimationFrame(loop);
    };
    const wake = () => { if (p && vis && !raf && !reduceMotion()) { t0 = performance.now() - held; raf = requestAnimationFrame(loop); } };
    const io = new IntersectionObserver(([e]) => { if (vis && !e.isIntersecting) { held = performance.now() - t0; cancelAnimationFrame(raf); raf = 0; } vis = e.isIntersecting; wake(); }, { threshold: 0.25 });
    let ro = null;
    img.onload = () => {
      if (dead) return;
      try { p = plan(img); } catch { return; } // the plain logo stays
      el.classList.add("is-sewing"); if (reduceMotion()) done = 0;
      fit(); if (reduceMotion()) sew(p.list.length); ro = new ResizeObserver(fit); ro.observe(el); wake();
    };
    img.src = logo; io.observe(el);
    return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); ro?.disconnect(); };
  }, []);
  return (
    <div className="hoop">
      <i className="hoop-screw" />
      <div className="hoop-cloth" ref={box} style={{ backgroundImage: `url(${cloth})` }}>
        <img src={logo} alt={alt} />
        <canvas ref={sewn} className="hoop-sewn" aria-hidden="true" />
        <canvas ref={top} aria-hidden="true" />
      </div>
    </div>
  );
}
