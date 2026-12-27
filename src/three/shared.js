/* One hidden renderer draws every card, page header and fabric sample into ordinary 2D canvases,
   so a page full of garments costs a single WebGL context. */
import * as THREE from "three";
import { makeRenderer, studio, floorShadow, reduced } from "./stage.js";
import { buildOutfit } from "./outfit.js";
import { clothMaterial, clock } from "./fabric.js";

let R = null;
function boot() {
  if (R) return R;
  const canvas = document.createElement("canvas"), renderer = makeRenderer(canvas, 1), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
  studio(renderer, scene, { reach: 2 });
  const shadow = floorShadow(2.1, 1, 0.36); scene.add(shadow);
  return (R = { canvas, renderer, scene, camera, shadow, objs: new Map(), w: 0, h: 0 });
}
function object(spec) {
  const key = spec.kind + ":" + (spec.type || spec.weave);
  if (R.objs.has(key)) return R.objs.get(key);
  let o;
  if (spec.kind === "cloth") {
    const mat = clothMaterial({ weave: spec.weave, color: spec.color, print: spec.weave === "cambric" || spec.weave === "check" }), mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4, 110, 110), mat);
    mesh.receiveShadow = true; o = { group: new THREE.Group(), mat, cloth: true }; o.group.add(mesh);
  } else { o = buildOutfit(spec.type, spec.color); o.group.position.y = -o.centerY; const g = new THREE.Group(); g.add(o.group); o = { ...o, root: g }; }
  R.scene.add(o.root || o.group); R.objs.set(key, o); return o;
}
export function draw(target, spec, { rot = 0.42, amp = 0 } = {}) {
  boot();
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(target.clientWidth * dpr), h = Math.round(target.clientHeight * dpr);
  if (!w || !h) return false;
  if (target.width !== w || target.height !== h) { target.width = w; target.height = h; }
  if (w > R.w || h > R.h) { R.w = Math.max(w, R.w); R.h = Math.max(h, R.h); R.renderer.setSize(R.w, R.h, false); }
  const o = object(spec), cam = R.camera;
  R.objs.forEach((k) => { (k.root || k.group).visible = k === o; });
  cam.aspect = w / h; const tan = Math.tan((cam.fov * Math.PI) / 360);
  R.scene.environmentIntensity = o.cloth ? 1.7 : 0.72;
  if (o.cloth) {
    o.mat.userData.setColor(spec.color); o.mat.userData.u.uRipple.value = 0.75 + amp * 0.75; o.group.rotation.set(-0.12, 0.2, 0.06);
    cam.position.set(0, 0, 1.25 / tan / 2); R.shadow.visible = false;
  } else {
    o.setColor(spec.color, true); o.root.rotation.y = rot;
    const wide = /top|tshirt/.test(spec.type) ? 1.9 : 1.2;
    cam.position.set(0, 0.12, Math.max((o.height * 1.16) / 2 / tan, wide / 2 / tan / cam.aspect) + 0.3); R.shadow.visible = true; R.shadow.position.y = -o.height / 2 - 0.07;
  }
  cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  R.renderer.setViewport(0, 0, w, h); R.renderer.setScissor(0, 0, w, h); R.renderer.setScissorTest(true);
  R.renderer.render(R.scene, cam);
  const x = target.getContext("2d"); x.clearRect(0, 0, w, h); x.drawImage(R.canvas, 0, R.h - h, w, h, 0, 0, w, h);
  return true;
}
/* Still pictures are drawn one per frame so scrolling stays smooth. */
const queue = new Map(); let ticking = false;
const pump = () => { const [k] = queue; if (!k) { ticking = false; return; } queue.delete(k[0]); k[1](); requestAnimationFrame(pump); };
export function enqueue(key, fn) { queue.set(key, fn); if (!ticking) { ticking = true; requestAnimationFrame(pump); } }
export const cancel = (key) => queue.delete(key);
export const tick = (now) => { if (!reduced()) clock.value = now / 1000; };
