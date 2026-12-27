/* Movement helpers: scroll progress, pointer effects and page changes. */
import { useEffect } from "react";
import { flushSync } from "react-dom";

const mq = (q) => typeof window.matchMedia === "function" && window.matchMedia(q).matches;
export const reduceMotion = () => mq("(prefers-reduced-motion: reduce)");
export const isSmall = () => mq("(max-width: 900px)");
export const clamp01 = (v) => Math.min(1, Math.max(0, v));

/* Calls cb(0..1) while a tall section scrolls past its pinned content. At most once per frame. */
export function useScrub(ref, cb) {
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0; const el = ref.current; if (!el) return;
      const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
      cb(clamp01(-r.top / Math.max(1, r.height - window.innerHeight)), r);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    read(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, []);
}

/* Mouse effects, one listener for the whole site:
   [data-tilt] leans towards the mouse, .btn is pulled by it, [data-depth="12"] drifts by that many pixels. */
export function startPointerFx() {
  if (reduceMotion() || !mq("(hover:hover) and (pointer:fine)")) return () => {};
  let raf = 0, x = 0, y = 0, el = null, held = [];
  const free = (k) => k.style.cssText = k.style.cssText.replace(/--(rx|ry|gx|gy|tx|ty):[^;]+;?/g, "");
  const run = () => {
    raf = 0; const next = [], tilt = el?.closest?.("[data-tilt]"), pull = el?.closest?.(".btn,.enq-btn,.rail-btn");
    if (tilt) {
      const r = tilt.getBoundingClientRect(), u = (x - r.left) / r.width - 0.5, v = (y - r.top) / r.height - 0.5, s = tilt.style;
      s.setProperty("--ry", (u * 13).toFixed(2) + "deg"); s.setProperty("--rx", (-v * 9).toFixed(2) + "deg"); s.setProperty("--gx", (u * 100 + 50).toFixed(1) + "%"); s.setProperty("--gy", (v * 100 + 50).toFixed(1) + "%"); next.push(tilt);
    }
    if (pull) {
      const r = pull.getBoundingClientRect(), tx = parseFloat(pull.style.getPropertyValue("--tx")) || 0, ty = parseFloat(pull.style.getPropertyValue("--ty")) || 0;
      const lim = (n) => Math.max(-12, Math.min(12, n));
      pull.style.setProperty("--tx", lim((x - (r.left - tx) - r.width / 2) * 0.18).toFixed(1) + "px"); pull.style.setProperty("--ty", lim((y - (r.top - ty) - r.height / 2) * 0.3).toFixed(1) + "px"); next.push(pull);
    }
    held.forEach((k) => next.includes(k) || free(k)); held = next;
    const u = x / window.innerWidth - 0.5, v = y / window.innerHeight - 0.5;
    document.querySelectorAll("[data-depth]").forEach((k) => { const d = +k.dataset.depth; k.style.translate = (-u * d * 2).toFixed(1) + "px " + (-v * d).toFixed(1) + "px"; });
  };
  const move = (e) => { if (e.pointerType !== "mouse") return; x = e.clientX; y = e.clientY; el = e.target; if (!raf) raf = requestAnimationFrame(run); };
  const out = () => { held.forEach(free); held = []; };
  window.addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("pointerleave", out);
  return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", out); };
}

/* Colour last picked for a style, so its product page opens in the same colour. */
export const picked = {};

/* Page change. The tapped picture (data-vt="<product id>") grows into the next page;
   everything else opens as a circle from where the visitor tapped. */
const inView = (id) => id && [...document.querySelectorAll('[data-vt="' + id + '"]')].find((k) => { const r = k.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < window.innerHeight; });
let busy = null;
export function changePage({ from, to, tap, apply }) {
  if (reduceMotion() || !document.startViewTransition || document.hidden) { apply(); return; }
  busy?.skipTransition();
  const id = to[0] === "product" ? to[1] : from[0] === "product" ? from[1] : "", old = inView(id), root = document.documentElement;
  if (old) old.style.viewTransitionName = "model";
  root.style.setProperty("--cx", tap.x + "px"); root.style.setProperty("--cy", tap.y + "px");
  let now;
  const t = document.startViewTransition(() => {
    if (old) old.style.viewTransitionName = "";
    flushSync(apply);
    now = old && inView(id); if (now) now.style.viewTransitionName = "model";
  });
  busy = t; t.ready.catch(() => {});
  t.finished.catch(() => {}).finally(() => { if (now) now.style.viewTransitionName = ""; if (busy === t) busy = null; });
}
