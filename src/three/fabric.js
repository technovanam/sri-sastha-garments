/* Cloth material: woven/knitted surface, prints, seams, stitching and a gentle sway. */
import * as THREE from "three";

const S = 256, fr = (v) => v - Math.floor(v), TAU = Math.PI * 2;
const WEAVES = {
  jersey: (u, v) => { const x = fr(u * 16), y = fr(v * 20 + Math.abs(x - 0.5) * 1.1), leg = Math.abs(Math.sin(x * TAU)); return Math.pow(leg, 0.6) * (0.35 + 0.65 * Math.sin(y * Math.PI)); },
  twill: (u, v) => { const d = fr(u * 20 + v * 20), c = fr(u * 20 - v * 20); return Math.pow(Math.sin(d * Math.PI), 0.7) * (0.75 + 0.25 * Math.sin(c * Math.PI)); },
  cambric: (u, v) => { const x = u * 28, y = v * 28, over = (Math.floor(x) + Math.floor(y)) % 2, a = Math.sin(fr(x) * Math.PI), b = Math.sin(fr(y) * Math.PI); return over ? a * (0.5 + 0.5 * b) : b * (0.5 + 0.5 * a) * 0.85; },
  stretch: (u, v) => Math.pow(Math.abs(Math.sin(u * 24 * Math.PI)), 0.7) * (0.8 + 0.2 * Math.sin(v * 40 * TAU)),
  fleece: (u, v) => { let n = 0; for (const [a, b, p] of [[17, 23, 0], [29, -31, 1.7], [41, 13, 4.1], [-37, 47, 2.2], [53, 59, 5]]) n += Math.sin((u * a + v * b) * TAU + p + Math.sin((u * 7 - v * 5) * TAU) * 1.4); return 0.5 + n / 10; },
};
WEAVES.check = WEAVES.cambric;
const SCALE = { jersey: 7.5, twill: 8, cambric: 8, stretch: 8, fleece: 5, check: 6 };
const DEPTH = { jersey: 0.62, twill: 0.6, cambric: 0.38, stretch: 0.5, fleece: 0.7, check: 0.5 };

const texCache = new Map();
function weaveTexture(kind) {
  if (texCache.has(kind)) return texCache.get(kind);
  const h = new Float32Array(S * S), d = new Uint8Array(S * S * 4), f = WEAVES[kind];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] = f(x / S, y / S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, dx = h[y * S + ((x + 1) % S)] - h[y * S + ((x + S - 1) % S)], dy = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x];
    d[i * 4] = 128 - Math.max(-1, Math.min(1, dx * 1.6)) * 127; d[i * 4 + 1] = 128 - Math.max(-1, Math.min(1, dy * 1.6)) * 127; d[i * 4 + 2] = 255; d[i * 4 + 3] = h[i] * 255;
  }
  return keep(kind, new THREE.DataTexture(d, S, S));
}
function keep(key, t) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  texCache.set(key, t); return t;
}
function printTexture(kind) {
  const key = "print-" + kind;
  if (texCache.has(key)) return texCache.get(key);
  const n = 512, c = document.createElement("canvas"); c.width = c.height = n;
  const x = c.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, n, n);
  if (kind === "check") {
    x.fillStyle = "rgba(255,255,255,.42)"; for (let i = 0; i < 2; i++) { x.fillRect(i * 256, 0, 96, n); x.fillRect(0, i * 256, n, 96); }
    x.fillStyle = "rgba(255,255,255,.8)"; for (let i = 0; i < 2; i++) { x.fillRect(i * 256 + 168, 0, 10, n); x.fillRect(0, i * 256 + 168, n, 10); }
  } else if (kind === "cambric") {
    const bloom = (cx, cy, r, a) => {
      x.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { const t = a + (i * TAU) / 5; x.beginPath(); x.ellipse(cx + Math.cos(t) * r, cy + Math.sin(t) * r, r * 0.78, r * 0.5, t, 0, TAU); x.fill(); }
      x.fillStyle = "#000"; x.beginPath(); x.arc(cx, cy, r * 0.32, 0, TAU); x.fill();
      x.strokeStyle = "rgba(255,255,255,.75)"; x.lineWidth = r * 0.16; x.beginPath(); x.moveTo(cx + r * 1.5, cy + r); x.quadraticCurveTo(cx + r * 2.6, cy + r * 1.2, cx + r * 2.9, cy + r * 2.4); x.stroke();
    };
    bloom(110, 110, 30, 0.2); bloom(366, 366, 30, 1.1); bloom(366, 120, 17, 0.7); bloom(120, 366, 17, 2);
    x.fillStyle = "rgba(255,255,255,.8)"; for (const [a, b] of [[240, 60], [250, 250], [60, 250], [450, 240], [240, 450], [470, 470], [40, 460]]) { x.beginPath(); x.arc(a, b, 6, 0, TAU); x.fill(); }
  }
  const t = new THREE.CanvasTexture(c); return keep(key, t);
}

/* Arcade-maze chest print, drawn here from scratch. */
export function mazePrint() {
  if (texCache.has("maze")) return texCache.get("maze");
  const c = document.createElement("canvas"); c.width = 1024; c.height = 1184; const x = c.getContext("2d");
  x.lineJoin = x.lineCap = "round"; x.textAlign = "center";
  const text = (t, px, y, size, fill) => { x.font = "800 " + size + "px 'Courier New', monospace"; x.lineWidth = 20; x.strokeStyle = "#fff"; x.strokeText(t, px, y); x.fillStyle = fill; x.fillText(t, px, y); };
  text("1UP", 120, 52, 62, "#c23a5e"); text("2750", 120, 112, 54, "#1a6fa0"); text("HIGH SCORE", 512, 52, 66, "#c23a5e"); text("41620", 512, 112, 54, "#1a6fa0"); text("L1", 920, 52, 62, "#2f9a72");
  const T = 160, H = 1000, tube = (pts, col = "#ffffff", w = 26) => { for (const [lw, st] of [[w + 14, col], [w - 10, "#2f8fc4"]]) { x.lineWidth = lw; x.strokeStyle = st; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, T + b) : x.moveTo(a, T + b))); x.stroke(); } };
  const both = (pts, col, w) => { tube(pts, col, w); tube(pts.map(([a, b]) => [1024 - a, b]), col, w); };
  x.fillStyle = "#e9f4b8";
  for (let a = 104; a < 960; a += 34) for (const b of [66, 214, 330, 640, 760, 884, 946]) x.fillRect(a - 6, T + b - 6, 12, 12);
  for (const a of [104, 240, 376, 648, 784, 920]) for (let b = 66; b < 950; b += 34) if (a > 200 && a < 830 || b < 300 || b > 640) x.fillRect(a - 6, T + b - 6, 12, 12);
  tube([[512, 14], [36, 14], [36, 330], [186, 330], [186, 430], [24, 430]], undefined, 30); tube([[512, 14], [988, 14], [988, 330], [838, 330], [838, 430], [1000, 430]], undefined, 30);
  tube([[24, 520], [186, 520], [186, 620], [36, 620], [36, 986], [512, 986]], undefined, 30); tube([[1000, 520], [838, 520], [838, 620], [988, 620], [988, 986], [512, 986]], undefined, 30);
  tube([[512, 14], [512, 150]]);
  const tile = (a, b, w, h, col) => both([[a, b], [a + w, b], [a + w, b + h], [a, b + h], [a, b]], col, 22);
  tile(120, 110, 70, 56, "#7fd8c4"); tile(284, 110, 120, 56, "#9fe3b0");
  both([[110, 262], [196, 262]], "#cfe9f5"); both([[300, 246], [300, 470]]); both([[300, 356], [408, 356]]);
  tube([[392, 252], [632, 252]], "#b79be0"); tube([[512, 252], [512, 376]], "#d98fc0");
  tube([[400, 440], [624, 440], [624, 590], [400, 590], [400, 440]], "#ffffff", 28);
  for (const [a, col] of [[456, "#ffd23c"], [512, "#ff7a59"], [568, "#7de0a0"]]) { x.fillStyle = col; x.beginPath(); x.arc(a, T + 515, 21, 0, 7); x.fill(); }
  both([[300, 548], [300, 664]]); tube([[392, 690], [632, 690]], "#b79be0"); tube([[512, 690], [512, 790]], "#f0b07a");
  both([[262, 746], [404, 746]]); both([[116, 716], [186, 716], [186, 820]], "#d98fc0"); tube([[392, 838], [632, 838]]); tube([[512, 838], [512, 930]]);
  both([[112, 916], [400, 916]], "#9fe3b0"); both([[270, 822], [270, 916]], "#9fe3b0");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texCache.set("maze", t); return t;
}
export const clock = { value: 0 };
const lum = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;

/* detail: 0 plain cloth, 1 T-shirt, 2 pants, 3 ladies top, 4 band/rib, 5 pants with side stripe */
export function clothMaterial({ color = "#ffffff", accent = "#ffffff", weave = "jersey", detail = 0, print = false, art = false, pair = false, sway = 0, rib = 0, yOff = 0 } = {}) {
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: weave === "stretch" ? 0.72 : 0.92, sheen: 0.55, sheenRoughness: 0.45, side: THREE.DoubleSide, envMapIntensity: 1 });
  const U = {
    uTime: clock, uSway: { value: sway }, uYOff: { value: yOff },
    uWeave: { value: weaveTexture(weave) }, uScale: { value: SCALE[weave] }, uDepth: { value: DEPTH[weave] },
    uPrint: { value: printTexture(weave === "check" ? "check" : "cambric") }, uPrintMix: { value: print ? 1 : 0 }, uPrintScale: { value: weave === "check" ? 1.6 : 2.3 },
    uAccent: { value: new THREE.Color(accent) }, uInk: { value: new THREE.Color("#fff") },
    uDetail: { value: detail }, uRib: { value: rib }, uCut: { value: new THREE.Vector4(0, 1, 0, 99) }, uRipple: { value: 0 }, uCutInk: { value: 1 }, uArt: { value: art ? mazePrint() : null }, uArtOn: { value: art ? 1 : 0 }, uPair: { value: pair ? 1 : 0 },
  };
  mat.userData.u = U;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>
        attribute float aEdge; attribute float aPart; attribute float aAO; attribute vec3 aRest; attribute vec3 aRestN; varying float vAO; varying vec3 vO; varying vec3 vN; varying float vEdge; varying float vPart; varying vec2 vB;
        uniform float uTime, uSway, uYOff, uRipple;`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        if (uRipple > 0.) { float a = position.x*3.2 + position.y*1.3 + uTime*1.7, b = position.y*4.1 - position.x*1.2 + uTime*1.1; objectNormal = normalize(objectNormal + vec3(-cos(a)*3.2*.09 + cos(b)*1.2*.05, -cos(a)*1.3*.09 - cos(b)*4.1*.05, 0.)*uRipple); }`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        bool baked = dot(aRestN, aRestN) > .01; vO = baked ? aRest : position; vN = baked ? aRestN : normal; vAO = baked ? aAO : 1.; vEdge = aEdge; vPart = aPart;
        #ifdef USE_UV
          vB = uv;
        #else
          vB = vec2(0.);
        #endif
        float yy = position.y + uYOff; float hang = smoothstep(-.2, -3., yy);
        transformed.x += sin(uTime*1.1 + yy*1.8) * uSway * hang;
        transformed.z += sin(uTime*1.45 + yy*2.4 + position.x*2.6) * uSway * hang * 1.3;
        if (uRipple > 0.) transformed.z += (sin(position.x*3.2 + position.y*1.3 + uTime*1.7)*.09 + sin(position.y*4.1 - position.x*1.2 + uTime*1.1)*.05) * uRipple;`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vO; varying vec3 vN; varying float vEdge; varying float vPart; varying vec2 vB; varying float vAO;
        uniform sampler2D uWeave, uPrint, uArt; uniform float uArtOn, uPair; uniform float uScale, uDepth, uPrintMix, uPrintScale, uRib; uniform int uDetail; uniform vec3 uAccent, uInk; uniform vec4 uCut; uniform float uCutInk; uniform mat3 normalMatrix;
        float ln(float d, float w){ float a = fwidth(d) + 1e-5; return 1. - smoothstep(w - a, w + a, abs(d)); }
        float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p-a, e = b-a; return length(q - e*clamp(dot(q,e)/dot(e,e),0.,1.)); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float cutD = dot(vO, uCut.xyz) - uCut.w; if (cutD > 0.) discard;
        vec3 tw = pow(abs(normalize(vN)), vec3(5.)); tw /= tw.x + tw.y + tw.z;
        vec4 wx = texture2D(uWeave, vO.zy*uScale), wy = texture2D(uWeave, vO.xz*uScale), wz = texture2D(uWeave, vO.xy*uScale);
        float near = 1. - smoothstep(.012, .05, max(length(dFdx(vO)), length(dFdy(vO)))*uScale);
        float ht = mix(.62, wx.a*tw.x + wy.a*tw.y + wz.a*tw.z, near);
        vec3 base = diffuseColor.rgb;
        if (uPrintMix > 0.) { vec3 pn = abs(normalize(vN)); float pr = pn.x > .86 ? texture2D(uPrint, vO.zy*uPrintScale).r : texture2D(uPrint, vO.xy*uPrintScale).r; base = mix(base, uInk, pr*uPrintMix*.82); }
        float seam = 0.;
        float dash = smoothstep(.25, .4, abs(fract((vO.x + vO.z)*28.) - .5)*2.);
        if (uDetail == 1) {
          float body = 1. - smoothstep(-.02, .02, vPart);
          float b1 = 1. - smoothstep(.0, fwidth(vO.y)*1.5, abs(vO.y + .56) - .075), b2 = ln(vO.y + .675, .012);
          base = mix(base, uAccent, b1*body); base = mix(base, uInk, b2*body);
        }
        if (uDetail == 6) {
          float body = 1. - smoothstep(-.02, .02, vPart), aa = fwidth(vO.y)*1.2;
          float yoke = smoothstep(-.505 - aa, -.505 + aa, vO.y), line = 1. - smoothstep(.013, .013 + aa, abs(vO.y + .445));
          base = mix(base, uAccent, yoke*(1. - line)*body);
          seam = max(seam, ln(vO.y + .507, .003)*body);
          vec2 a = vec2(vO.x/.5 + .5, (vO.y + 1.16)/.578);
          if (uArtOn > 0. && vN.z > .15 && a.x > 0. && a.x < 1. && a.y > 0. && a.y < 1.) { vec4 ink = texture2D(uArt, a); base = mix(base, ink.rgb, ink.a*.97*body); }
        }
        if (uDetail == 1 || uDetail == 3 || uDetail == 6) { seam = max(seam, ln(vPart, .02)*step(vO.y, -.02)); seam = max(seam, ln(vO.z, .0035)*step(.6, abs(vN.x))*.8); }
        if (uDetail == 2 || uDetail == 5) {
          float outer = step(.35, vN.x*sign(vO.x));
          if (uDetail == 5) { float zz = abs(vO.z); vec3 trim = mix(uInk, uAccent, uPair); float cuff = step(vO.y, -1.43);
            base = mix(base, trim, outer*(1. - cuff)*(1. - smoothstep(.0105, .0105 + fwidth(vO.z)*1.5, abs(zz - .034))));
            float ang = atan(vO.z, abs(vO.x) - .28); base = mix(base, mix(base*.9, uAccent, uPair)*(.86 + .14*sin(ang*64.)), cuff); seam = max(seam, ln(vO.y + 1.43, .004)); }
          else seam = max(seam, ln(vO.z, .0035)*outer);
          seam = max(seam, ln(vO.x, .0035)*step(-.62, vO.y)*step(.3, abs(vN.z)));
          vec2 q = vec2(abs(vO.x), vO.y);
          if (vN.z > -.2) { float pk = seg(q, vec2(.25,-.05), vec2(.40,-.33)); seam = max(seam, ln(pk, .004)); seam = max(seam, ln(seg(q, vec2(.235,-.05), vec2(.385,-.34)), .0025)*dash*.7); }
        }
        if (uDetail == 3 && vN.z > .3) seam = max(seam, ln(abs(vO.x) - .034, .003)*step(-.62, vO.y)*step(vO.y, -.2));
        if (uDetail > 0 && uDetail != 4 && !(uDetail == 5 && vO.y < -1.25)) { seam = max(seam, ln(vEdge - .058, .0028)*dash*.8); if (uDetail != 3) seam = max(seam, ln(vEdge - .046, .0028)*dash*.8); }
        base *= mix(1., .58, seam);
        base *= mix(.8, 1.08, mix(.72, ht, .6));
        if (uRib > 0.) base *= .84 + .16*sin(vB.x*uRib);
        float fold = clamp(vAO, 0., 1.); base *= mix(vec3(.42), vec3(1.), pow(fold, 1.25)); base = mix(base, base*base*1.15 + base*.1, (1. - fold)*.35);
        if (!gl_FrontFacing) base *= .5;
        if (uCutInk > 0. && cutD > -.022) base = vec3(.8, .008, .012);
        diffuseColor.rgb = base;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 o = vec3(0., wx.g-.5, wx.r-.5)*tw.x + vec3(wy.r-.5, 0., wy.g-.5)*tw.y + vec3(wz.r-.5, wz.g-.5, 0.)*tw.z;
          normal = normalize(normal + normalMatrix*o*uDepth*2.*near*(gl_FrontFacing ? 1. : -1.)); }`);
  };
  mat.customProgramCacheKey = () => "ssg-cloth";
  mat.userData.setColor = (c, a) => {
    mat.color.set(c); if (a) U.uAccent.value.set(a);
    mat.sheenColor = mat.color.clone().lerp(new THREE.Color("#fff"), 0.5);
    refreshInk(mat);
  };
  mat.userData.setColor(color, accent);
  return mat;
}
export function refreshInk(mat) {
  const u = mat.userData.u, d = u.uDetail.value;
  if (d === 5 || d === 1 || d === 6) u.uInk.value.set(lum(mat.color) > 0.6 ? "#20242e" : "#f4f4f2");
  else u.uInk.value.set(lum(mat.color) > 0.5 ? "#c2554a" : "#fff6ea");
}
