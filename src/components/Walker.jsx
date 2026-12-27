import React, { useEffect, useRef, useState } from "react";
import { reduceMotion } from "../motion.js";

/* Walking videos, src/assets/models/<product id>-walk.mp4.
   Each frame holds the picture on the left and its outline (white = visible) on the right,
   so the person can walk over any background colour in every browser. */
const files = import.meta.glob("../assets/models/*-walk.mp4", { eager: true, import: "default" });
export const walkSrc = (id) => files[`../assets/models/${id}-walk.mp4`];

/* One hidden WebGL canvas joins picture and outline for every video on the page. */
let joiner = null;
function getJoiner() {
  if (joiner !== null) return joiner;
  const c = document.createElement("canvas"), gl = c.getContext("webgl", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return (joiner = false);
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}"));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 v;uniform sampler2D t;void main(){float x=clamp(v.x,.004,.996);vec3 c=texture2D(t,vec2(x*.5,v.y)).rgb;float a=smoothstep(.07,.93,texture2D(t,vec2(.5+x*.5,v.y)).g);gl_FragColor=vec4(c*a,a);}"));
  gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  return (joiner = { c, gl });
}

/* Plays one video into a canvas. onReady runs once the first frame is drawn. */
export function createWalker(src, canvas, onReady) {
  const j = getJoiner(); if (!src || !j) return null;
  const v = document.createElement("video"), ctx = canvas.getContext("2d");
  v.muted = v.loop = v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.preload = "auto"; v.src = src;
  let last = -1, ready = false, want = false;
  const api = {
    draw() {
      if (v.readyState < 2 || v.currentTime === last) return; last = v.currentTime;
      const { c, gl } = j, w = v.videoWidth / 2, h = v.videoHeight;
      if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v); } catch { return; }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      ctx.clearRect(0, 0, w, h); ctx.drawImage(c, 0, 0);
      if (!ready) { ready = true; onReady?.(); }
    },
    play(on, rate = 1) {
      if (v.playbackRate !== rate) v.playbackRate = rate;
      if (on === want && on === !v.paused) return; want = on;
      if (on) v.play().catch(() => {}); else v.pause();
    },
    destroy() { v.pause(); v.removeAttribute("src"); v.load(); },
  };
  return api;
}

/* A walking person inside a <Worn> picture. Plays while `on` and in view; the still picture shows until it is ready. */
export function Film({ id, on = true }) {
  const ref = useRef(null), live = useRef(on), kick = useRef(null), [ready, setReady] = useState(false); live.current = on;
  const src = walkSrc(id);
  useEffect(() => { kick.current?.(); }, [on]);
  useEffect(() => {
    if (!src || reduceMotion()) return;
    let w = null, raf = 0, vis = false;
    const loop = () => { raf = 0; const go = vis && live.current && !document.hidden; if (go && !w) w = createWalker(src, ref.current, () => setReady(true)); w?.play(go); if (go) { w?.draw(); raf = requestAnimationFrame(loop); } };
    kick.current = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; kick.current(); }); io.observe(ref.current.parentElement);
    const back = () => kick.current(); document.addEventListener("visibilitychange", back);
    return () => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", back); w?.destroy(); };
  }, [src]);
  return src ? <canvas ref={ref} className={"film" + (ready && on ? " is-ready" : "")} aria-hidden="true" /> : null;
}
