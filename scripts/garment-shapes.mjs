/* Garment geometry, generated in code.
   Each piece is described as a smooth distance field (body + sleeves or legs), turned
   into a mesh, then cut open at the neck, cuffs, waist and hem and finished with bands. */
import * as THREE from "three";

const CELL = 0.0205;

/* ---------- maths ---------- */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let u = x - X, v = y - Y, w = z - Z;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(X, Y, Z), hash(X + 1, Y, Z), u), l(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
    l(l(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), l(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1;
}

/* Body: stacked rounded cross-sections. keys are [y, halfWidth, halfDepth], top to bottom. */
function loft(keys) {
  const top = keys[0][0], bot = keys[keys.length - 1][0], N = 256;
  const A = new Float32Array(N + 1), B = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) {
    const y = top + ((bot - top) * i) / N;
    let k = 0; while (k < keys.length - 2 && y < keys[k + 1][0]) k++;
    const t = clamp((y - keys[k][0]) / (keys[k + 1][0] - keys[k][0]), 0, 1);
    A[i] = keys[k][1] + (keys[k + 1][1] - keys[k][1]) * t;
    B[i] = keys[k][2] + (keys[k + 1][2] - keys[k][2]) * t;
  }
  for (let pass = 0; pass < 14; pass++) for (const L of [A, B]) for (let i = 1; i < N; i++) L[i] = (L[i - 1] + L[i] * 2 + L[i + 1]) / 4;
  return (x, y, z) => {
    const f = clamp(((y - top) / (bot - top)) * N, 0, N - 0.001), i = f | 0, t = f - i;
    const a = A[i] + (A[i + 1] - A[i]) * t, b = B[i] + (B[i + 1] - B[i]) * t;
    const k = Math.pow(Math.pow(Math.abs(x) / a, 2.35) + Math.pow(Math.abs(z) / b, 2.35), 1 / 2.35);
    return (k - 1) * Math.min(a, b);
  };
}

let cap = 0.045; // how far limbs run past their opening: short for cutting, long while draping
export const setCap = (v) => { cap = v; };
/* Sleeve or leg, mirrored left and right. Runs a little past its end so it can be cut clean. */
function limb(A, B, radii, depth) {
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  return (x, y, z) => {
    const px = Math.abs(x) - A[0], py = y - A[1];
    const s = clamp(px * ux + py * uy, 0, L + cap), t = Math.min(s / L, 1) * (radii.length - 1);
    const i = Math.min(t | 0, radii.length - 2), r = radii[i] + (radii[i + 1] - radii[i]) * (t - i);
    const qx = px - ux * s, qy = py - uy * s, qz = z / depth;
    return Math.sqrt(qx * qx + qy * qy + qz * qz) - r;
  };
}

/* ---------- piece definitions ---------- */
function topPiece({ body, sleeve, hem, neck, fold }) {
  const trunk = loft(body), arm = limb(sleeve.a, sleeve.b, sleeve.r, 0.95);
  const dx = sleeve.b[0] - sleeve.a[0], dy = sleeve.b[1] - sleeve.a[1], L = Math.hypot(dx, dy);
  const cuff = (sx) => ({
    f: (x, y) => ((x * sx - sleeve.b[0]) * dx + (y - sleeve.b[1]) * dy) / L,
    near: [sx * sleeve.b[0], sleeve.b[1], 0, 0.2], band: sleeve.band, limb: true,
  });
  return {
    box: [[-sleeve.b[0] - 0.3, hem - 0.08, -0.42], [sleeve.b[0] + 0.3, 0.1, 0.42]],
    parts: (x, y, z) => [trunk(x, y, z), arm(x, y, z)],
    sdf: (x, y, z) => {
      const d = smin(trunk(x, y, z), arm(x, y, z), 0.06);
      return d;
    },
    cuts: [
      { f: neck, near: [0, 0, 0, 0.5], band: { w: 0.034, t: 0.01, rib: true, trim: true, tuck: 0.35 }, quiet: true },
      cuff(1), cuff(-1),
      { f: (x, y) => hem - y, band: { w: 0.008, t: 0.0045 } },
    ],
  };
}

function bottomPiece({ body, leg, crotch, cuffBand, bunch }) {
  const hip = loft(body), legs = limb(leg.a, leg.b, leg.r, 1.1), end = leg.b[1];
  const cuff = (sx) => ({ f: (x, y) => end - y, near: [sx * leg.b[0], end, 0, 0.36], band: cuffBand, limb: true });
  return {
    box: [[-0.64, end - 0.08, -0.4], [0.64, 0.08, 0.4]],
    parts: (x, y, z) => [hip(x, y, z), legs(x, y, z)],
    sdf: (x, y, z) => {
      const h = -smin(-hip(x, y, z), y - crotch, 0.16);
      const d = smin(h, legs(x, y, z), 0.075);
      return d;
    },
    cuts: [
      { f: (x, y) => y, near: [0, 0, 0, 0.6], band: { w: 0.055, t: 0.012, rib: true, trim: false, inset: 0 } },
      cuff(1), cuff(-1),
    ],
  };
}

const HIPS = [[0.1, 0.345, 0.2], [0, 0.345, 0.2], [-0.15, 0.375, 0.216], [-0.35, 0.4, 0.232], [-0.6, 0.405, 0.23]];
const PLAIN = { w: 0.008, t: 0.0045 };
/* round neck opening, set slightly forward so the front sits lower than the back */
const roundNeck = (w, d, zc) => (x, y, z) => (1 - Math.pow(Math.pow(Math.abs(x / w), 2.7) + Math.pow(Math.abs((z - zc) / d), 2.7), 1 / 2.7)) * d;

const DEFS = {
  tshirt: () => topPiece({
    body: [[0.08, 0.1, 0.09], [0.0, 0.12, 0.1], [-0.05, 0.215, 0.135], [-0.12, 0.335, 0.16], [-0.22, 0.378, 0.19], [-0.45, 0.385, 0.222], [-0.85, 0.386, 0.224], [-1.46, 0.418, 0.24]],
    sleeve: { a: [0.3, -0.2], b: [0.575, -0.62], r: [0.132, 0.138, 0.13], band: { w: 0.02, t: 0.007, trim: true } },
    hem: -1.38, fold: 1.25, neck: roundNeck(0.19, 0.153, 0.03),
  }),
  ladiestop: () => topPiece({
    body: [[0.08, 0.1, 0.09], [0.0, 0.115, 0.1], [-0.05, 0.2, 0.13], [-0.12, 0.305, 0.155], [-0.24, 0.352, 0.19], [-0.5, 0.368, 0.25], [-0.86, 0.328, 0.202], [-1.2, 0.395, 0.24], [-1.68, 0.442, 0.265]],
    sleeve: { a: [0.28, -0.2], b: [0.545, -0.72], r: [0.118, 0.12, 0.113], band: PLAIN },
    hem: -1.6, fold: 1.7,
    neck: (x, y, z) => Math.max(roundNeck(0.185, 0.15, 0.03)(x, y, z), Math.min((y + 0.37) * 0.52 - Math.abs(x), z)),
  }),
  trackpant: () => bottomPiece({ body: HIPS, crotch: -0.5, leg: { a: [0.198, -0.38], b: [0.285, -1.56], r: [0.206, 0.2, 0.19, 0.18, 0.172, 0.165, 0.158, 0.15, 0.142, 0.126, 0.108, 0.108] }, bunch: 1, cuffBand: { ...PLAIN, snug: 0.13 } }),
  threequarter: () => bottomPiece({ body: HIPS, crotch: -0.5, leg: { a: [0.198, -0.38], b: [0.262, -1.16], r: [0.206, 0.196, 0.178, 0.164] }, bunch: 0.55, cuffBand: { w: 0.01, t: 0.005 } }),
  bermuda: () => bottomPiece({ body: HIPS, crotch: -0.5, leg: { a: [0.2, -0.36], b: [0.25, -0.96], r: [0.207, 0.203, 0.196] }, bunch: 0.3, cuffBand: { w: 0.01, t: 0.005 } }),
  ladiespant: () => bottomPiece({ body: [[0.1, 0.325, 0.19], [0, 0.325, 0.19], [-0.15, 0.365, 0.218], [-0.35, 0.402, 0.24], [-0.6, 0.404, 0.236]], crotch: -0.5, leg: { a: [0.198, -0.38], b: [0.232, -1.9], r: [0.206, 0.182, 0.156, 0.142, 0.138] }, bunch: 0.45, cuffBand: PLAIN }),
};

/* ---------- meshing (surface nets) ---------- */
function gradient(sdf, x, y, z, out) {
  const e = 0.006;
  const gx = sdf(x + e, y, z) - sdf(x - e, y, z), gy = sdf(x, y + e, z) - sdf(x, y - e, z), gz = sdf(x, y, z + e) - sdf(x, y, z - e);
  const l = Math.hypot(gx, gy, gz) || 1;
  out[0] = gx / l; out[1] = gy / l; out[2] = gz / l; out[3] = l / (2 * e);
  return out;
}

function mesh({ box, sdf }) {
  const [lo, hi] = box;
  const nx = Math.ceil((hi[0] - lo[0]) / CELL) + 1, ny = Math.ceil((hi[1] - lo[1]) / CELL) + 1, nz = Math.ceil((hi[2] - lo[2]) / CELL) + 1;
  const V = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[at(i, j, k)] = sdf(lo[0] + i * CELL, lo[1] + j * CELL, lo[2] + k * CELL);
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], I = [], g = [0, 0, 0, 0];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) if (V[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) mask |= 1 << c;
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) {
      if (c & b) continue;
      const d = c | b;
      if (((mask >> c) & 1) === ((mask >> d) & 1)) continue;
      const va = V[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))], vb = V[at(i + (d & 1), j + ((d >> 1) & 1), k + (d >> 2))], t = va / (va - vb);
      sx += (c & 1) + (b === 1 ? t : 0); sy += ((c >> 1) & 1) + (b === 2 ? t : 0); sz += (c >> 2) + (b === 4 ? t : 0); n++;
    }
    let x = lo[0] + (i + sx / n) * CELL, y = lo[1] + (j + sy / n) * CELL, z = lo[2] + (k + sz / n) * CELL;
    gradient(sdf, x, y, z, g);
    const step = clamp(sdf(x, y, z) / Math.max(g[3], 0.3), -CELL * 0.5, CELL * 0.5);
    x -= g[0] * step; y -= g[1] * step; z -= g[2] * step;
    id[at(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(g[0], g[1], g[2]);
  }
  let odd = 0; // alternate the diagonals so the cloth stretches evenly in both directions
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (odd) [a, b, c, d] = [b, c, d, a]; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[at(i, j, k)] < 0; odd = (i + j + k) & 1;
    if (s !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  return { P, N, I };
}

/* Trim everything where cut.f > 0 and return the open edge as a loop of points. */
function slice(m, cut) {
  const { P, N } = m, out = [], links = new Map(), made = new Map();
  const F = new Float32Array(P.length / 3);
  for (let i = 0; i < F.length; i++) F[i] = cut.f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  const inside = (a, b, c) => {
    if (!cut.near) return true;
    const [nx, ny, nz, r] = cut.near;
    const x = (P[a * 3] + P[b * 3] + P[c * 3]) / 3 - nx, y = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3 - ny, z = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3 - nz;
    return x * x + y * y + z * z < r * r;
  };
  const mid = (a, b) => {
    const key = a < b ? a + "_" + b : b + "_" + a;
    if (made.has(key)) return made.get(key);
    const t = F[a] / (F[a] - F[b]), n = P.length / 3;
    for (let c = 0; c < 3; c++) P.push(P[a * 3 + c] + (P[b * 3 + c] - P[a * 3 + c]) * t);
    for (let c = 0; c < 3; c++) N.push(N[a * 3 + c] + (N[b * 3 + c] - N[a * 3 + c]) * t);
    made.set(key, n); return n;
  };
  const link = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { if (!links.has(p)) links.set(p, []); links.get(p).push(q); } };
  for (let i = 0; i < m.I.length; i += 3) {
    const T = [m.I[i], m.I[i + 1], m.I[i + 2]];
    if (!inside(...T)) { out.push(...T); continue; }
    const keep = T.map((v) => F[v] <= 0), n = keep.filter(Boolean).length;
    if (n === 3) out.push(...T);
    else if (n) {
      const s = n === 1 ? keep.indexOf(true) : keep.indexOf(false), a = T[s], b = T[(s + 1) % 3], c = T[(s + 2) % 3], ab = mid(a, b), ac = mid(a, c);
      if (n === 1) out.push(a, ab, ac); else out.push(ab, b, c, ab, c, ac);
      link(ab, ac);
    }
  }
  m.I = out;
  let best = [];
  const seen = new Set();
  for (const start of links.keys()) {
    if (seen.has(start)) continue;
    const loop = []; let cur = start;
    while (cur !== undefined && !seen.has(cur)) { seen.add(cur); loop.push(cur); cur = links.get(cur).find((q) => !seen.has(q)); }
    if (loop.length > best.length) best = loop;
  }
  return best;
}

/* Ribbed or folded band sewn along an open edge. */
export function band(points, normals, cut) {
  const { w, t, tuck = 0 } = cut.band, M = 140;
  let L = points;
  for (let k = 0; k < 10; k++) L = L.map((p, i) => p.clone().multiplyScalar(2).add(L[(i + 1) % L.length]).add(L[(i + L.length - 1) % L.length]).multiplyScalar(0.25));
  const curve = new THREE.CatmullRomCurve3(L.filter((_, i) => i % 3 === 0), true), pts = curve.getSpacedPoints(M).slice(0, M);
  const ring = [[-w * 0.55, -t], [-w * 0.6, 0], [-w * 0.5, t], [0, t * 1.15], [w * 0.8, t], [w, t * 0.35], [w, -t * 0.35], [w * 0.8, -t], [0, -t]];
  const P = [], UV = [], I = [], e = 0.004, K = ring.length, len = curve.getLength();
  const T = new THREE.Vector3(), Nn = new THREE.Vector3(), W = new THREE.Vector3();
  // which way is "out" of the opening: decided once for the whole loop so the band never flips
  let vote = 0, side = 1;
  const frame = (i) => {
    const p = pts[i % M]; T.subVectors(pts[(i + 1) % M], pts[(i + M - 1) % M]).normalize();
    let bd = 1e9, b = 0; for (let q = 0; q < points.length; q++) { const d = points[q].distanceToSquared(p); if (d < bd) { bd = d; b = q; } }
    Nn.set(0, 0, 0); for (let q = -14; q <= 14; q++) Nn.add(normals[(b + q + points.length) % points.length]); Nn.normalize(); W.crossVectors(T, Nn).normalize(); return p;
  };
  for (let i = 0; i < M; i++) { const p = frame(i); vote += Math.sign(cut.f(p.x + W.x * e, p.y + W.y * e, p.z + W.z * e) - cut.f(p.x, p.y, p.z)); }
  if (vote < 0) side = -1;
  for (let i = 0; i <= M; i++) {
    const p = frame(i);
    W.multiplyScalar(side);
    ring.forEach(([a, b], k) => {
      const o = b - Math.max(0, a) * tuck;
      P.push(p.x + W.x * a + Nn.x * o, p.y + W.y * a + Nn.y * o, p.z + W.z * a + Nn.z * o); UV.push((i / M) * len, k / K);
    });
  }
  for (let i = 0; i < M; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + ((k + 1) % K), c = a + K, d = b + K; I.push(a, b, c, b, d, c); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
  geo.setIndex(I); geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let k = 0; k < K; k++) { const a = k, b = M * K + k; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  // make sure normals point out of the band
  const c0 = new THREE.Vector3().fromBufferAttribute(geo.attributes.position, 3).sub(pts[0]);
  if (c0.dot(new THREE.Vector3().fromBufferAttribute(n, 3)) < 0) { for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); for (let i = 0; i < I.length; i += 3) { const s = I[i]; I[i] = I[i + 1]; I[i + 1] = s; } geo.setIndex(I); }
  return geo;
}

export function pattern(type) {
  const def = DEFS[type](), m = mesh(def), loops = def.cuts.map((cut) => slice(m, cut));
  const map = new Int32Array(m.P.length / 3).fill(-1), P = [], N = [], E = [], S = [], I = [];
  for (const v of m.I) {
    if (map[v] < 0) {
      map[v] = P.length / 3;
      const x = m.P[v * 3], y = m.P[v * 3 + 1], z = m.P[v * 3 + 2], [a, b] = def.parts(x, y, z);
      P.push(x, y, z); N.push(m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]);
      let e = 1;
      for (const c of def.cuts) if (!c.quiet && (!c.limb || b < a) && (!c.near || Math.hypot(x - c.near[0], y - c.near[1], z - c.near[2]) < c.near[3])) e = Math.min(e, -c.f(x, y, z));
      E.push(e); S.push(clamp((a - b) * 5, -1, 1));
    }
    I.push(map[v]);
  }
  return { def, P, N, E, S, I, loops: loops.map((l) => l.map((v) => map[v]).filter((v) => v >= 0)) };
}
export { gradient, noise, ss, clamp };
