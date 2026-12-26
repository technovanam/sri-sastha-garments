/* Garment drawings used across the site. Types can be combined as "top+bottom" for sets. */

export const SHAPES = {
  tshirt: "M32 18 L42 13 Q50 21 58 13 L68 18 L84 32 L75 42 L68 37 L68 88 L32 88 L32 37 L25 42 L16 32 Z",
  shirt: "M32 18 L42 12 L50 20 L58 12 L68 18 L84 34 L75 42 L68 37 L68 88 L32 88 L32 37 L25 42 L16 34 Z",
  top: "M34 20 L43 14 Q50 21 57 14 L66 20 Q78 22 77 36 L67 36 L66 82 Q50 86 34 82 L33 36 L23 36 Q22 22 34 20 Z",
  frock: "M38 12 L44 12 Q50 19 56 12 L62 12 L64 18 Q72 20 71 28 L63 29 L62 40 L84 86 Q50 92 16 86 L38 40 L37 29 L29 28 Q28 20 36 18 Z",
  shorts: "M26 24 L74 24 L79 72 L56 75 L50 46 L44 75 L21 72 Z",
  pants: "M30 12 L70 12 L74 90 L57 90 L50 36 L43 90 L26 90 Z",
  leggings: "M34 12 L66 12 L65 90 L55 90 L50 38 L45 90 L35 90 Z",
  skirt: "M33 22 L67 22 L83 80 Q50 85 17 80 Z",
  trackpant: "M30 10 L70 10 L73 88 Q72 92 68 92 L57 92 L50 34 L43 92 L32 92 Q28 92 27 88 Z",
  threequarter: "M29 14 L71 14 L74 72 L56 72 L50 36 L44 72 L26 72 Z",
  bermuda: "M26 18 L74 18 L79 66 L55 68 L50 38 L45 68 L21 66 Z",
  ladiestop: "M37 10 L44 8 Q50 17 56 8 L63 10 L80 24 L73 34 L66 29 L69 92 Q50 95 31 92 L34 29 L27 34 L20 24 Z",
  ladiespant: "M33 8 L67 8 L75 92 L55 92 L50 30 L45 92 L25 92 Z",
};

function Details({ type }) {
  const s = { stroke: "rgba(0,0,0,.22)", strokeWidth: 1, fill: "none", strokeLinecap: "round" };
  switch (type) {
    case "tshirt":
      return <path d="M42 13 Q50 21 58 13" {...s} strokeWidth="2" />;
    case "shirt":
      return (
        <g>
          <path d="M42 12 L46 24 L50 20 L54 24 L58 12" {...s} />
          <line x1="50" y1="22" x2="50" y2="88" {...s} />
          {[34, 48, 62, 76].map((y) => <circle key={y} cx="53" cy={y} r="1.3" fill="rgba(255,255,255,.85)" />)}
        </g>
      );
    case "top":
      return <path d="M34 36 Q50 40 66 36" {...s} strokeDasharray="2 2" />;
    case "frock":
      return (
        <g>
          <path d="M38 40 Q50 44 62 40" {...s} strokeWidth="2.5" stroke="rgba(255,255,255,.7)" />
          <path d="M30 70 L27 86 M42 62 L40 88 M58 62 L60 88 M70 70 L73 86" {...s} />
        </g>
      );
    case "shorts":
      return <path d="M26 30 L74 30 M46 30 L46 36 M54 30 L54 36" {...s} />;
    case "pants":
      return <path d="M30 19 L70 19 M47 19 Q46 26 44 28 M53 19 Q54 26 56 28 M28 84 L44 84 M56 84 L72 84" {...s} />;
    case "leggings":
      return <path d="M34 18 L66 18" {...s} />;
    case "skirt":
      return <path d="M33 28 L67 28 M42 28 L36 82 M50 28 L50 84 M58 28 L64 82" {...s} />;
    case "trackpant":
      return <path d="M30 17 L70 17 M47 17 Q47 24 45 27 M53 17 Q53 24 55 27 M30 86 L44 86 M56 86 L71 86 M71.5 22 L72.6 84" {...s} />;
    case "threequarter":
      return <path d="M29 21 L71 21 M31 28 Q36 34 38 28 M69 28 Q64 34 62 28 M27 66 L44 66 M56 66 L73 66" {...s} />;
    case "bermuda":
      return <path d="M26 25 L74 25 M30 31 Q35 37 37 31 M70 31 Q65 37 63 31 M49 25 L49 34" {...s} />;
    case "ladiestop":
      return (
        <g>
          <path d="M44 8 Q50 17 56 8 M50 15 L50 26" {...s} strokeWidth="1.5" />
          {[[40, 40], [58, 48], [44, 62], [60, 72], [40, 82], [52, 86]].map(([x, y]) => <circle key={x + "-" + y} cx={x} cy={y} r="2" fill="rgba(255,255,255,.35)" />)}
        </g>
      );
    case "ladiespant":
      return <path d="M33 15 L67 15 M50 15 L50 22" {...s} />;
    default:
      return null;
  }
}

export const topColor = (c) => String(c).split("|")[0];
export const swatchBg = (c) => { const [a, b] = String(c).split("|"); return b ? "linear-gradient(135deg," + a + " 50%," + b + " 50%)" : a; };

function Piece({ type, color }) {
  return (
    <g>
      <path d={SHAPES[type]} fill={color} stroke="rgba(0,0,0,.18)" strokeWidth="1" strokeLinejoin="round" />
      <Details type={type} />
    </g>
  );
}

export function Garment({ type, color, className }) {
  const [t1, t2] = type.split("+");
  const [c1, c2] = String(color).split("|");
  return (
    <svg viewBox="0 0 100 100" className={className || "garment"} aria-hidden="true">
      {t2 ? (
        <>
          <g transform="translate(34 24) scale(.7)"><Piece type={t2} color={c2 || c1} /></g>
          <g transform="translate(-2 2) scale(.68)"><Piece type={t1} color={c1} /></g>
        </>
      ) : (
        <Piece type={t1} color={c1} />
      )}
    </svg>
  );
}
