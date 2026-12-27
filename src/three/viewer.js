/* Product viewer: drag to turn, pinch or buttons to zoom, preset angles, live colour. */
import * as THREE from "three";
import { createStage, dragSpin, damp, floorShadow, small } from "./stage.js";
import { buildOutfit } from "./outfit.js";

export function viewer(canvas, { type, color, onInteract }) {
  let o, drag, off = () => {}, yaw = -0.45, pitch = 0.06, zoom = 1, tYaw = 0.42, tPitch = 0.06, tZoom = 1, focus = 0, tFocus = 0, touched = false, fit = 6;
  const touch = () => { if (!touched) { touched = true; onInteract?.(); } };
  const s = createStage(canvas, {
    fov: 26,
    setup(st) {
      o = buildOutfit(type, color); o.group.position.y = -o.centerY; st.scene.add(o.group);
      const sh = floorShadow(2.3, 1.2, 0.42); sh.position.y = -o.height / 2 - 0.1; st.scene.add(sh);
      drag = dragSpin(canvas, (d) => { touch(); tYaw += d * 0.0085; });
      // vertical tilt with a mouse, pinch zoom with two fingers, ctrl/trackpad-pinch zoom
      let ly = null, pts = new Map(), pd = 0;
      const dn = (e) => { if (e.pointerType === "mouse") ly = e.clientY; pts.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; };
      const mv = (e) => {
        if (ly !== null && e.buttons) { tPitch = Math.min(0.75, Math.max(-0.35, tPitch + (e.clientY - ly) * 0.005)); ly = e.clientY; }
        if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) { touch(); api.zoom(d / pd); } pd = d; }
      };
      const up = (e) => { ly = null; pts.delete(e.pointerId); pd = 0; };
      const wh = (e) => { if (!e.ctrlKey) return; e.preventDefault(); touch(); api.zoom(Math.exp(-e.deltaY * 0.01)); };
      canvas.addEventListener("pointerdown", dn); canvas.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up); canvas.addEventListener("wheel", wh, { passive: false });
      off = () => { drag.off(); canvas.removeEventListener("pointerdown", dn); canvas.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); canvas.removeEventListener("wheel", wh); };
      st.layout = (w, h) => {
        const tan = Math.tan((st.camera.fov * Math.PI) / 360), wide = type.includes("top") || type.includes("tshirt") ? 1.95 : 1.25;
        fit = Math.max((o.height * 1.34) / 2 / tan, wide / 2 / tan / (w / h)) + 0.35;
      };
      st.frame = (dt, t) => {
        o.update(dt);
        tYaw += drag.inertia() * 0.0085;
        if (!touched && !st.still) tYaw = 0.1 + Math.sin(t * 0.55) * 0.55;
        yaw = damp(yaw, tYaw, 9, dt); pitch = damp(pitch, tPitch, 7, dt); zoom = damp(zoom, tZoom, 6, dt); focus = damp(focus, tFocus, 6, dt);
        o.group.rotation.y = yaw;
        const d = fit / zoom;
        st.camera.position.set(0, focus + Math.sin(pitch) * d, Math.cos(pitch) * d); st.camera.lookAt(0, focus, 0); if (zoom < 1.6) st.camera.translateY(-o.height * 0.035);
      };
      return { off: () => off() };
    },
  });
  const turn = (a) => { const k = Math.round((tYaw - a) / (Math.PI * 2)); tYaw = a + k * Math.PI * 2; };
  const api = {
    dispose: s.dispose,
    color: (c) => o.setColor(c, s.stage.still),
    zoom: (f) => { tZoom = Math.min(4.2, Math.max(0.85, tZoom * f)); if (tZoom <= 1.05) tFocus = 0; },
    view: (v) => {
      touch();
      if (v === "front") { turn(0); tZoom = 1; tFocus = 0; tPitch = 0.06; }
      if (v === "back") { turn(Math.PI); tZoom = 1; tFocus = 0; tPitch = 0.06; }
      if (v === "side") { turn(-Math.PI / 2 + 0.25); tZoom = 1; tFocus = 0; tPitch = 0.06; }
      if (v === "fabric") { turn(0.35); tPitch = 0.02; tZoom = small() ? 3 : 3.8; tFocus = o.height / 2 - (type.includes("top") || type.includes("tshirt") ? 0.4 : 0.2); }
    },
  };
  return api;
}
