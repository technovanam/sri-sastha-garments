/* Drapes every garment with a cloth simulation and saves the result to src/three/garments.bin.
   Run "npm run bake" after changing scripts/garment-shapes.mjs. */
import fs from "node:fs";
import { gzipSync } from "node:zlib";
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import * as THREE from "three";
import { setCap, pattern, band, gradient, noise, ss } from "./garment-shapes.mjs";

const TYPES = ["tshirt", "trackpant", "threequarter", "bermuda", "ladiestop", "ladiespant"];
/* ease: how loosely it hangs off the body. wide/long: extra fabric around and along. */
const FIT = {
  tshirt: { ease: 0.024, wide: 1.032, long: 1.02 }, ladiestop: { ease: 0.026, wide: 1.035, long: 1.02 },
  trackpant: { ease: 0.022, wide: 1.03, long: 1.035 }, threequarter: { ease: 0.022, wide: 1.032, long: 1.025 },
  bermuda: { ease: 0.022, wide: 1.032, long: 1.02 }, ladiespant: { ease: 0.02, wide: 1.028, long: 1.02 },
};

function drape(type) {
  const { def, P, N, E, S, I, loops } = (setCap(0.045), pattern(type)), fit = FIT[type], n = P.length / 3, top = /tshirt|top/.test(type);
  const X = Float64Array.from(P), V = new Float64Array(n * 3), O = new Float64Array(n * 3), W = new Float64Array(n).fill(1);
  const edges = new Map(), key = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a);
  for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k], b = I[t + ((k + 1) % 3)], c = I[t + ((k + 2) % 3)], q = key(a, b); edges.has(q) ? edges.get(q).push(c) : edges.set(q, [a, b, c]); }
  const A = [], B = [], L = [], K = [], len = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  const add = (a, b, k) => {
    const dy = Math.abs(P[a * 3 + 1] - P[b * 3 + 1]), l = len(a, b) || 1e-6, along = (dy / l) ** 2, y = (P[a * 3 + 1] + P[b * 3 + 1]) / 2;
    const free = top ? ss(-0.12, -0.5, y) * 0.85 + 0.15 : ss(0, -0.3, y) * (def.cuts[1].band.snug ? ss(-1.4, -0.95, y) : 1);                    // tight at shoulders and waist
    A.push(a); B.push(b); K.push(k); L.push(l * (1 + ((fit.wide - 1) * (1 - along) + (fit.long - 1) * along) * free));
  };
  for (const [a, b, c, d] of edges.values()) { add(a, b, 1); if (d !== undefined) add(c, d, 0.16); }
  // bands hold their size: neck and waist stay put, cuffs grip the wrist or ankle
  loops.forEach((loop, i) => { const c = def.cuts[i]; for (const v of loop) W[v] = i === 0 ? 0 : c.band.tuck ? 0 : 1; });
  const order = [...A.keys()]; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = order.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  for (let i = 0; i < n; i++) if (W[i]) { const j = noise(P[i * 3] * 9, P[i * 3 + 1] * 5, P[i * 3 + 2] * 9) * 0.012; for (let c = 0; c < 3; c++) X[i * 3 + c] += N[i * 3 + c] * j; }
  // trouser cloth stacks up on the ankle instead of falling past it
  const snug = def.cuts[1].band.snug, floor = snug ? def.cuts[1].f(0, 0) + snug : null; // top of a ribbed ankle cuff
  if (snug) for (let i = 0; i < n; i++) if (P[i * 3 + 1] < floor) W[i] = 0;
  setCap(0.6);
  const g = [0, 0, 0, 0], STEPS = 170, dt = 1 / 60;
  for (let s = 0; s < STEPS; s++) {
    for (let i = 0; i < n; i++) { if (!W[i]) continue; for (let c = 0; c < 3; c++) { O[i * 3 + c] = X[i * 3 + c]; V[i * 3 + c] *= 0.965; if (c === 1) V[i * 3 + 1] -= 2.6 * dt; X[i * 3 + c] += V[i * 3 + c] * dt; } }
    for (let it = 0; it < 14; it++) for (const e of order) {
      const a = A[e] * 3, b = B[e] * 3, wa = W[A[e]], wb = W[B[e]], w = wa + wb; if (!w) continue;
      const dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, f = ((l - L[e]) / l / w) * K[e];
      X[a] += dx * f * wa; X[a + 1] += dy * f * wa; X[a + 2] += dz * f * wa; X[b] -= dx * f * wb; X[b + 1] -= dy * f * wb; X[b + 2] -= dz * f * wb;
    }
    for (let i = 0; i < n; i++) {
      if (!W[i]) continue; const k = i * 3, y0 = P[k + 1];
      const room = 0.006 + fit.ease * (top ? ss(-0.14, -0.55, y0) * (1 - 0.72 * ss(-0.8, -1.15, y0)) : ss(-0.03, -0.4, y0) * (floor !== null ? 0.25 + 0.75 * ss(floor, floor + 0.35, y0) : 1)), d = def.sdf(X[k], X[k + 1], X[k + 2]);
      if (d < -room || d > 0.035) { gradient(def.sdf, X[k], X[k + 1], X[k + 2], g); const m = (d < -room ? -room - d : 0.035 - d) / Math.max(g[3], 0.5); for (let c = 0; c < 3; c++) X[k + c] += g[c] * m; }
      if (floor !== null && P[k + 1] > floor) { const h = P[k + 1] - floor, low = floor + Math.min(h * 0.8, 0.12); if (X[k + 1] < low) X[k + 1] = low; }
      for (let c = 0; c < 3; c++) V[k + c] = (X[k + c] - O[k + c]) / dt;
    }
  }
  // light smoothing removes solver grain and keeps the folds
  const nb = Array.from({ length: n }, () => []); for (const [a, b] of edges.values()) { nb[a].push(b); nb[b].push(a); }
  for (let q = 0; q < 6; q++) { const Y = S.slice(); for (let i = 0; i < n; i++) { let m = 0; for (const j of nb[i]) m += Y[j]; S[i] = (Y[i] + m / nb[i].length) / 2; } }
  const rim = new Set(loops.flat());
  for (const f of [0.5, -0.52, 0.5, -0.52, 0.5, -0.52, 0.5, -0.52, 0.5, -0.52, 0.5, -0.52, 0.4]) { const Y = X.slice(); for (let i = 0; i < n; i++) { if (rim.has(i)) continue; for (let c = 0; c < 3; c++) { let m = 0; for (const j of nb[i]) m += Y[j * 3 + c]; X[i * 3 + c] = Y[i * 3 + c] + (m / nb[i].length - Y[i * 3 + c]) * f; } } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(X, 3)); geo.setIndex(I); geo.computeVertexNormals();
  const M = geo.attributes.normal.array, pt = (i) => new THREE.Vector3(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]), nm = (i) => new THREE.Vector3(M[i * 3], M[i * 3 + 1], M[i * 3 + 2]);
  // shade in the folds: how far each point sits below its neighbourhood, at two sizes
  const cell = 0.05, H = new Map(), hk = (x, y, z) => ((x / cell + 50) | 0) * 1e6 + ((y / cell + 200) | 0) * 1e3 + ((z / cell + 50) | 0);
  for (let i = 0; i < n; i++) { const k = hk(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]); H.has(k) ? H.get(k).push(i) : H.set(k, [i]); }
  const AO = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let occ = 0, w = 0; const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2];
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) for (const j of H.get(hk(x + a * cell, y + b * cell, z + c * cell)) || []) {
      const dx = X[j * 3] - x, dy = X[j * 3 + 1] - y, dz = X[j * 3 + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < 1e-6 || d2 > 0.0121) continue;
      const q = Math.exp(-d2 / 0.003); occ += (Math.max(0, (dx * M[i * 3] + dy * M[i * 3 + 1] + dz * M[i * 3 + 2]) / Math.sqrt(d2) - 0.02)) * q; w += q;
    }
    AO[i] = Math.max(0, 1 - (occ / (w || 1)) * 4.2);
  }
  const bands = loops.map((l, i) => (l.length > 8 ? { b: band(l.map(pt), l.map(def.cuts[i].band.tuck ? (v) => new THREE.Vector3(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) : nm), def.cuts[i]), c: def.cuts[i].band } : null)).filter(Boolean);
  const i16 = (a) => Buffer.from(Int16Array.from(a, (v) => Math.round(v * 12000)).buffer), i8 = (a) => Buffer.from(Int8Array.from(a, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127)).buffer), u8 = (a) => Buffer.from(Uint8Array.from(a, (v) => Math.round(v * 255))), u16 = (a) => Buffer.from(Uint16Array.from(a).buffer);
  const parts = [["pos", i16(X)], ["rest", i16(P)], ["idx", u16(I)], ["edge", i16(E)], ["restN", i8(N)], ["part", i8(S)], ["ao", u8(AO)]];
  bands.forEach(({ b }, i) => parts.push(["bp" + i, i16(b.attributes.position.array)], ["bu" + i, i16(Array.from(b.attributes.uv.array, (v) => v / 2))], ["bi" + i, u16(b.index.array)]));
  return { type, n, tris: I.length / 3, bands: bands.map(({ c }) => ({ rib: !!c.rib, trim: !!c.trim })), parts };
}

if (!isMainThread) parentPort.postMessage(drape(workerData));
else {
  const t0 = Date.now(), res = new Array(TYPES.length); let next = 0;
  const lane = async () => { while (next < TYPES.length) { const i = next++; res[i] = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: TYPES[i] }); w.on("message", ok); w.on("error", no); }); } };
  await Promise.all([lane(), lane(), lane()]);
  const head = {}, chunks = []; let off = 0;
  for (const r of res) { head[r.type] = { bands: r.bands, at: {} }; for (const [k, b] of r.parts) { const buf = Buffer.from(b), pad = (4 - (buf.length % 4)) % 4; head[r.type].at[k] = [off, buf.length]; chunks.push(buf, Buffer.alloc(pad)); off += buf.length + pad; } console.log(r.type, r.n, "points", r.tris, "triangles"); }
  let h = JSON.stringify(head); while (Buffer.byteLength(h) % 4) h += " "; const hl = Buffer.alloc(4); hl.writeUInt32LE(Buffer.byteLength(h));
  const packed = gzipSync(Buffer.concat([hl, Buffer.from(h), ...chunks]), { level: 9 });
  fs.writeFileSync(new URL("../src/three/garments.bin", import.meta.url), packed);
  console.log("saved", (packed.length / 1e6).toFixed(2) + " MB in", (Date.now() - t0) / 1000 + "s");
}
