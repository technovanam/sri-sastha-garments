import React, { useRef, useState } from "react";
import { PRODUCTS } from "../data.js";
import { MIX_PAPERS } from "../theme.js";
import { useScrub, clamp01 } from "../motion.js";
import { topColor } from "./Garment.jsx";
import { Worn } from "./Worn.jsx";

const BOY = PRODUCTS[0], LADY = PRODUCTS[5], N = BOY.colors.length;

/* Pinned scene: every bit of scrolling opens the next colour over the last one. */
export function MixStory({ scrollTo }) {
  const outer = useRef(null), layers = useRef([]), [on, setOn] = useState(0);
  useScrub(outer, (p) => {
    const q = p * (N - 0.55);
    layers.current.forEach((el, i) => {
      if (!el) return; const k = i ? clamp01((q - (i - 1) - 0.4) / 0.6) : 1, e = k * k * (3 - 2 * k);
      el.style.clipPath = k >= 1 ? "none" : `circle(${(e * 125).toFixed(2)}% at 66% 62%)`; el.style.visibility = k > 0 ? "visible" : "hidden";
      const ppl = el.firstChild; ppl.style.transform = `scale(${(1.16 - 0.16 * e).toFixed(4)})`;
    });
    setOn(Math.max(0, Math.min(N - 1, Math.floor(q + 0.3))));
  });
  const jump = (i) => { const el = outer.current; scrollTo(window.scrollY + el.getBoundingClientRect().top + (i / (N - 0.55)) * (el.offsetHeight - window.innerHeight)); };
  return (
    <section className="mix" ref={outer} aria-label="Mix colours in every dozen">
      <div className="mix-pin">
        {BOY.colors.map((c, i) => (
          <div className="mix-layer" key={c} ref={(el) => { layers.current[i] = el; }} style={{ background: MIX_PAPERS[i], visibility: i ? "hidden" : "visible" }}>
            <div className="mix-people">
              <Worn id={BOY.id} c={i} className="mix-boy" alt={i ? "" : "Boy wearing our boys' pant set"} />
              <Worn id={LADY.id} c={i % LADY.colors.length} className="mix-lady" alt={i ? "" : "Woman wearing our ladies' pant set"} />
            </div>
          </div>
        ))}
        <div className="wrap mix-copy">
          <h2>Mix colours in every dozen.</h2>
          <p>One dozen can carry several colours and sizes, so your shelf always has a choice.</p>
          <div className="mix-dots" role="group" aria-label="Colours">
            {BOY.colors.map((c, i) => <button key={c} className={i === on ? "is-on" : ""} onClick={() => jump(i)} aria-label={"Colour pair " + (i + 1)} aria-pressed={i === on} style={{ background: `linear-gradient(135deg,${topColor(c)} 50%,${topColor(LADY.colors[i % LADY.colors.length])} 50%)` }} />)}
          </div>
        </div>
      </div>
    </section>
  );
}
