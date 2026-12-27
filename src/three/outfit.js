/* Builds a full garment (or a top + bottom set) ready to drop into a scene. */
import * as THREE from "three";
import { pieceGeometry } from "./garments.js";
import { clothMaterial, refreshInk } from "./fabric.js";

export const WEAVE_OF = { tshirt: "jersey", trackpant: "jersey", threequarter: "jersey", bermuda: "twill", ladiestop: "cambric", ladiespant: "stretch" };
const DETAIL = { tshirt: 1, trackpant: 5, threequarter: 2, bermuda: 2, ladiestop: 3, ladiespant: 0 };
const isTop = (t) => t === "tshirt" || t === "ladiestop";
const _a = new THREE.Color();

export function buildOutfit(type, color, { sway = 0.012, shadows = true, sporty = type === "tshirt+trackpant" } = {}) {
  const types = type.split("+"), group = new THREE.Group(), inner = new THREE.Group(), pieces = [];
  group.add(inner);
  types.forEach((t, i) => {
    const { geo, bands, front } = pieceGeometry(t), y = i ? (types[0] === "ladiestop" ? -1.3 : -1.18) : 0;
    const g = new THREE.Group(); g.position.y = y;
    if (i) g.scale.set(0.93, 0.97, 0.9);
    const cloth = clothMaterial({ weave: WEAVE_OF[t], detail: sporty && t === "tshirt" ? 6 : DETAIL[t], art: sporty && t === "tshirt", pair: types.length > 1, print: t === "ladiestop", sway, yOff: y });
    const plain = clothMaterial({ weave: WEAVE_OF[t], detail: 4, sway, yOff: y });
    const ribbed = clothMaterial({ weave: WEAVE_OF[t], detail: 4, sway, yOff: y, rib: 330 });
    const mats = [cloth, plain, ribbed], trims = [];
    const add = (geom, mat) => { const m = new THREE.Mesh(geom, mat); m.castShadow = m.receiveShadow = shadows; m.frustumCulled = false; g.add(m); return m; };
    add(geo, cloth);
    let trimPlain = null;
    const hemCuff = t === "trackpant" && types.length > 1 ? clothMaterial({ weave: "jersey", detail: 4, sway, yOff: y }) : null;
    if (hemCuff) { trims.push(hemCuff); mats.push(hemCuff); }
    bands.forEach((b, bi) => {
      if (i && !bi) return; // waistband is hidden under the top
      let mat = b.rib ? ribbed : plain;
      if (b.trim && t === "tshirt" && !sporty) { if (b.rib) trims.push(ribbed); else { trimPlain ||= clothMaterial({ weave: "jersey", detail: 4, sway, yOff: y }); mat = trimPlain; if (!trims.includes(mat)) { trims.push(mat); mats.push(mat); } } }
      add(b.geo, hemCuff || mat);
    });
    if (t === "ladiestop") {
      const btn = new THREE.MeshStandardMaterial({ color: "#f7f1e6", roughness: 0.35 }), disc = new THREE.CylinderGeometry(0.0135, 0.0135, 0.009, 20).rotateX(Math.PI / 2);
      for (const by of [-0.29, -0.39, -0.49, -0.59]) { const m = new THREE.Mesh(disc, btn); m.position.set(0, by, front(0, by) + 0.004); m.castShadow = shadows; g.add(m); }
    }
    if (!i && !isTop(t) && t !== "ladiespant") {
      const cord = new THREE.MeshStandardMaterial({ color: "#f1efe9", roughness: 0.8 });
      for (const s of [-1, 1]) {
        const pts = [[0.02, -0.02], [0.035, -0.1], [0.045, -0.2], [0.04 + (s > 0 ? 0.012 : 0), s > 0 ? -0.33 : -0.29]].map(([x, yy]) => new THREE.Vector3(x * s, yy, front(x * s, yy) + 0.012));
        const c = new THREE.CatmullRomCurve3(pts), m = new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.0075, 8), cord); m.castShadow = shadows; g.add(m);
        const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.03, 4, 8), cord); tip.position.copy(pts[3]); g.add(tip);
      }
    }
    if (i) mats.forEach((m) => { m.userData.u.uCut.value.set(0, 1, 0, types[0] === "ladiestop" ? -0.17 : -0.08); m.userData.u.uCutInk.value = 0; });
    inner.add(g);
    pieces.push({ type: t, group: g, mats, trims, cloth, cur: new THREE.Color("#fff"), to: new THREE.Color("#fff"), acc: new THREE.Color(), accTo: new THREE.Color() });
  });

  const box = new THREE.Box3();
  types.forEach((t, i) => { const b = pieceGeometry(t).geo.boundingBox.clone(); if (i) b.applyMatrix4(new THREE.Matrix4().compose(pieces[i].group.position, new THREE.Quaternion(), pieces[i].group.scale)); box.union(b); });

  const paint = () => pieces.forEach((p) => {
    p.mats.forEach((m) => {
      const trim = p.trims.includes(m);
      m.color.copy(trim ? p.acc : p.cur); m.sheenColor.copy(m.color).lerp(_a.set("#fff"), 0.5);
      m.userData.u.uAccent.value.copy(p.acc); refreshInk(m);
    });
  });
  const api = {
    group, inner, pieces, box, height: box.max.y - box.min.y, centerY: (box.max.y + box.min.y) / 2,
    setColor(c, now = false) {
      const [a, b] = String(c).split("|");
      pieces.forEach((p, i) => {
        p.to.set(i ? b || a : a);
        if (b) p.accTo.set(i ? a : b); else p.accTo.set(a).multiplyScalar(0.55);
      });
      if (now) { pieces.forEach((p) => { p.cur.copy(p.to); p.acc.copy(p.accTo); }); paint(); }
    },
    update(dt) {
      let moved = false; const k = 1 - Math.exp(-dt * 6);
      pieces.forEach((p) => { if (Math.abs(p.cur.r - p.to.r) + Math.abs(p.cur.g - p.to.g) + Math.abs(p.cur.b - p.to.b) > 0.002) { p.cur.lerp(p.to, k); p.acc.lerp(p.accTo, k); moved = true; } });
      if (moved) paint();
    },
    setCut(x, y, z, w) { pieces.forEach((p) => p.mats.forEach((m) => m.userData.u.uCut.value.set(x, y, z, w))); },
  };
  api.setColor(color, true);
  return api;
}
