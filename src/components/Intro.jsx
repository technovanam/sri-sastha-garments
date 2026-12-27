import React, { useEffect, useState } from "react";
import { reduceMotion } from "../motion.js";

/* Opening: the logo is stitched on like a garment label, then the page opens. Once per visit; a tap skips it. */
const seen = () => { try { return sessionStorage.getItem("ssg-intro") === "1"; } catch { return false; } };
export const wantsIntro = !seen() && !reduceMotion();
const EDGE = "M22 12H338A10 10 0 0 1 348 22V178A10 10 0 0 1 338 188H22A10 10 0 0 1 12 178V22A10 10 0 0 1 22 12Z";

export function Intro({ logo }) {
  const [state, setState] = useState(wantsIntro ? "sew" : "off");
  useEffect(() => {
    if (state === "off") return;
    try { sessionStorage.setItem("ssg-intro", "1"); } catch {}
    const t = setTimeout(() => setState(state === "sew" ? "open" : "off"), state === "sew" ? 1450 : 750);
    return () => clearTimeout(t);
  }, [state]);
  if (state === "off") return null;
  return (
    <div className={"intro is-" + state} onPointerDown={() => setState("open")} aria-hidden="true">
      <i className="intro-half" /><i className="intro-half low" />
      <div className="intro-label">
        <svg viewBox="0 0 360 200">
          <mask id="sewn"><path d={EDGE} pathLength="1" className="intro-draw" /></mask>
          <path d={EDGE} className="intro-stitch" mask="url(#sewn)" />
        </svg>
        <span className="intro-needle" style={{ offsetPath: `path("${EDGE}")` }} />
        <img src={logo} alt="" />
      </div>
    </div>
  );
}
