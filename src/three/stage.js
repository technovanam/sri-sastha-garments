/* Shared studio: renderer, soft lighting, floor shadow, and a loop that sleeps off-screen. */
import * as THREE from "three";
import { clock } from "./fabric.js";

export const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const small = () => window.matchMedia("(max-width: 800px)").matches;
export const damp = (a, b, l, dt) => b + (a - b) * Math.exp(-l * dt);
export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function makeRenderer(canvas, dpr) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  r.setPixelRatio(dpr ?? Math.min(window.devicePixelRatio || 1, small() ? 1.6 : 2));
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  return r;
}
/* Photo studio: grey room, one large softbox at the left, a strip light behind on the right, a dim overhead. */
function softboxes() {
  const room = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const wall = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.205, 0.22), side: THREE.BackSide })); wall.scale.set(20, 14, 20); room.add(wall);
  const lamp = (x, y, z, w, h, power, tint = [1, 1, 1]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...tint).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  lamp(-7, 3, 5, 6, 8, 5.2, [1, 0.97, 0.92]); lamp(8, 2, -3, 2.4, 9, 7, [0.93, 0.97, 1]); lamp(0, 6.6, 0, 8, 6, 2.2); lamp(6, 0, 7, 4, 6, 0.9); lamp(0, -6.8, 2, 14, 12, 0.5);
  return room;
}
export function studio(renderer, scene, { reach = 2.6 } = {}) {
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(softboxes(), 0.03);
  scene.environment = rt.texture; scene.environmentIntensity = 0.72; pm.dispose();
  const key = new THREE.DirectionalLight("#fff6ea", 2.5); key.position.set(-4.6, 3.9, 3.6);
  key.castShadow = true; key.shadow.mapSize.set(small() ? 1024 : 2048, small() ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 16 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.014; key.shadow.radius = 6;
  const rim = new THREE.DirectionalLight("#e8f0ff", 1.5); rim.position.set(4.5, 2.4, -3.2);
  scene.add(key, key.target, rim);
  return { key, rim, dispose: () => rt.dispose() };
}
let blobTex;
export function floorShadow(w, d, opacity = 0.34) {
  if (!blobTex) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(20,24,36,1)"); g.addColorStop(0.35, "rgba(20,24,36,.55)"); g.addColorStop(0.7, "rgba(20,24,36,.13)"); g.addColorStop(1, "rgba(20,24,36,0)");
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false, toneMapped: false, fog: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = -1; return m;
}

export function createStage(canvas, { fov = 28, reach, setup }) {
  const renderer = makeRenderer(canvas), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 60), light = studio(renderer, scene, { reach });
  const host = canvas.parentElement, still = reduced();
  let raf = 0, last = 0, visible = false, dead = false;
  const st = { renderer, scene, camera, light, host, still, w: 1, h: 1, frame: () => {}, layout: () => {} };
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    st.w = w; st.h = h; renderer.setSize(w, h, false); camera.aspect = w / h; st.layout(w, h); camera.updateProjectionMatrix();
    if (last) draw(performance.now(), 0);
  };
  const draw = (now, dt) => { st.frame(dt, clock.value, now); renderer.render(scene, camera); };
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (!still) clock.value = now / 1000;
    draw(now, dt);
  };
  const sync = () => { const on = visible && !document.hidden && !dead; if (on && !raf) { last = 0; raf = requestAnimationFrame(loop); } if (!on && raf) { cancelAnimationFrame(raf); raf = 0; } };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { rootMargin: "80px" });
  const ro = new ResizeObserver(size);
  const cleanup = setup(st) || {};
  size(); io.observe(canvas); ro.observe(host); document.addEventListener("visibilitychange", sync);
  return {
    ...cleanup, stage: st,
    dispose() { dead = true; sync(); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", sync); cleanup.off?.(); light.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}

/* Horizontal drag with inertia. Vertical swipes still scroll the page. */
export function dragSpin(el, onDelta, { onTap } = {}) {
  let id = null, x = 0, sx = 0, v = 0, t0 = 0;
  const down = (e) => { if (e.button) return; id = e.pointerId; x = sx = e.clientX; v = 0; t0 = performance.now(); };
  const move = (e) => { if (e.pointerId !== id) return; const d = e.clientX - x; x = e.clientX; v = d; if (Math.abs(x - sx) > 5) { el.classList.add("is-dragging"); try { el.setPointerCapture(id); } catch {} } onDelta(d); };
  const up = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove("is-dragging"); if (Math.abs(x - sx) < 6 && performance.now() - t0 < 400) onTap?.(e); };
  const cancel = () => { id = null; el.classList.remove("is-dragging"); };
  el.style.touchAction = "pan-y";
  el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", cancel);
  return {
    get active() { return id !== null; },
    inertia() { if (id !== null) return 0; v *= 0.93; if (Math.abs(v) < 0.02) v = 0; return v; },
    off() { el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", cancel); },
  };
}
