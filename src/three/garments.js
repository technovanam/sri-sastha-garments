/* Loads the pre-draped garments (made by scripts/bake-garments.mjs). */
import * as THREE from "three";
import url from "./garments.bin?url";

let buf, head, base;
export const ready = fetch(url).then((r) => { if (!r.ok) throw new Error("garments " + r.status); return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }).then((b) => {
  buf = b; const n = new DataView(b).getUint32(0, true); head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); base = 4 + n;
});
const Q = 1 / 12000, cache = new Map();
export function pieceGeometry(type) {
  if (cache.has(type)) return cache.get(type);
  const { at, bands } = head[type];
  const get = (k, T, s) => { const a = new T(buf, base + at[k][0], at[k][1] / T.BYTES_PER_ELEMENT); return s ? Float32Array.from(a, (v) => v * s) : a; };
  const set = (g, k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(a, n));
  const geo = new THREE.BufferGeometry(), pos = get("pos", Int16Array, Q);
  set(geo, "position", pos, 3); set(geo, "aRest", get("rest", Int16Array, Q), 3); set(geo, "aRestN", get("restN", Int8Array, 1 / 127), 3);
  set(geo, "aEdge", get("edge", Int16Array, Q), 1); set(geo, "aPart", get("part", Int8Array, 1 / 127), 1); set(geo, "aAO", get("ao", Uint8Array, 1 / 255), 1);
  geo.setIndex(new THREE.BufferAttribute(get("idx", Uint16Array), 1)); geo.computeVertexNormals(); geo.computeBoundingBox();
  const list = bands.map((b, i) => {
    const g = new THREE.BufferGeometry(), p = get("bp" + i, Int16Array, Q); set(g, "position", p, 3); set(g, "uv", get("bu" + i, Int16Array, 2 * Q), 2);
    g.setIndex(new THREE.BufferAttribute(get("bi" + i, Uint16Array), 1)); g.computeVertexNormals();
    set(g, "aRest", p, 3); set(g, "aRestN", g.attributes.normal.array, 3); set(g, "aAO", new Float32Array(p.length / 3).fill(1), 1);
    return { geo: g, ...b };
  });
  /* depth of the front surface at (x, y), for buttons and drawstrings */
  const front = (x, y) => { let z = -1, w = 1e9; for (let i = 0; i < pos.length; i += 3) if (pos[i + 2] > 0) { const d = (pos[i] - x) ** 2 + (pos[i + 1] - y) ** 2; if (d < w) { w = d; z = pos[i + 2]; } } return z; };
  const res = { geo, bands: list, front };
  cache.set(type, res); return res;
}
