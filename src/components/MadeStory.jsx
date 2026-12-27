import React, { useRef, useState } from "react";
import { Scissors } from "lucide-react";
import { useScrub, clamp01 } from "../motion.js";

const WORDS = [["Cut", "cut,"], ["Stitch", "stitch,"], ["Check", "check"], ["Pack", "pack"]];
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const TILT = [-16, 11, -7, 18, -12];

/* Pinned scene after the ramp: each word does what it says while you scroll. */
export function MadeStory() {
  const outer = useRef(null), els = useRef([]), [on, setOn] = useState(0);
  useScrub(outer, (p) => {
    const q = p * WORDS.length, now = Math.min(WORDS.length - 1, Math.floor(q));
    els.current.forEach((el, i) => {
      if (!el) return;
      const t = q - i, enter = i ? smooth(-0.14, 0.12, t) : 1, leave = i < WORDS.length - 1 ? smooth(0.88, 1.12, t) : 0;
      el.style.visibility = enter > 0 && leave < 1 ? "visible" : "hidden";
      el.style.transform = `translateY(${((1 - enter) * 105 - leave * 105).toFixed(2)}svh)`;
      el.style.setProperty("--t", smooth(0.16, 0.74, t).toFixed(4));
      el.style.setProperty("--late", smooth(0.56, 0.8, t).toFixed(4));
    });
    setOn(now);
  });
  const halves = (w) => <><span className="mw-half up">{w}</span><span className="mw-half low" aria-hidden="true">{w}</span></>;
  return (
    <section className="made" ref={outer} id="intro">
      <div className="made-pin">
        <div className="made-words" aria-hidden="true">
          <div className="mw mw-cut" ref={(e) => { els.current[0] = e; }}><b>{halves("Cut")}<i className="mw-chalk" /><Scissors className="mw-tool" strokeWidth={1.6} /></b></div>
          <div className="mw mw-stitch" ref={(e) => { els.current[1] = e; }}><b>{halves("Stitch")}<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path pathLength="1" className="mw-thread" d="M0 86 L1000 14" /><path pathLength="1" className="mw-cover" d="M0 86 L1000 14" /></svg><i className="mw-needle" /></b></div>
          <div className="mw mw-check" ref={(e) => { els.current[2] = e; }}><b>{[..."Check"].map((c, i) => <span key={i} style={{ "--r": TILT[i], "--n": i }}>{c}</span>)}<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" /><path pathLength="1" d="M27 52 L44 68 L74 34" /></svg></b></div>
          <div className="mw mw-pack" ref={(e) => { els.current[3] = e; }}><b><i className="mw-box" /><i className="mw-flap l" /><i className="mw-flap r" /><i className="mw-tape" /><span>Pack</span></b></div>
        </div>
        <div className="wrap made-copy">
          <h2>We {WORDS.map(([w, l], i) => <React.Fragment key={w}>{i === 3 && "and "}<em className={i === on ? "is-on" : i < on ? "is-past" : ""}>{l}</em>{" "}</React.Fragment>)}every piece in our own unit in Tiruppur.</h2>
          <p>So the quality you see in the sample is exactly the quality that reaches your shop.</p>
        </div>
      </div>
    </section>
  );
}
