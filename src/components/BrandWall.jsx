import React, { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { BRANDS } from "../data.js";
import { PAPERS } from "../theme.js";
import { reduceMotion } from "../motion.js";
import cloth from "../assets/fabric/cloth.webp";

const TINT = [1, 0, 2, 3, 5, 4];

/* Six lengths of cloth, each with its own sewn-in woven label. One is open at a time. */
export function BrandWall({ link, as: Head = "h2" }) {
  const box = useRef(null), [on, setOn] = useState(0), [auto, setAuto] = useState(!reduceMotion());
  useEffect(() => {
    if (!auto) return;
    let vis = false; const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; }, { threshold: 0.5 }); io.observe(box.current);
    const t = setInterval(() => { if (vis && !document.hidden) setOn((k) => (k + 1) % BRANDS.length); }, 3200);
    return () => { clearInterval(t); io.disconnect(); };
  }, [auto]);
  const open = (k) => { setAuto(false); setOn(k); };
  return (
    <section className="brands">
      <div className="wrap brands-head"><Head>Six labels, one standard.</Head>{link}</div>
      <div className="brand-wall" ref={box}>
        {BRANDS.map((b, k) => (
          <div key={b.name} className={"brand" + (k === on ? " is-on" : "")} style={{ "--bt": PAPERS[TINT[k % TINT.length]], backgroundImage: `url(${cloth})`, backgroundPosition: k * 23 + "% 40%" }} onPointerEnter={(e) => { if (e.pointerType === "mouse") open(k); }}>
            <button className="brand-hit" onClick={() => open(k)} onFocus={(e) => { if (e.target.matches(":focus-visible")) open(k); }} aria-expanded={k === on} aria-label={b.name} />
            <span className="woven" aria-hidden="true"><span className="woven-in"><strong style={{ "--len": Math.max(5, b.name.length) }}>{b.name}</strong><small>Made in Tiruppur</small></span></span>
            <div className="brand-more" inert={k === on ? undefined : ""}>
              <p>Cut, stitched and checked in our own unit.</p>
              <a className="btn btn-ink" href="#/shop">See the styles <ArrowRight className="arrow" strokeWidth={2} aria-hidden="true" /></a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
