import React, { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { useScrub, clamp01 } from "../motion.js";

/* Pictures: src/assets/cards/<name>.webp */
const files = import.meta.glob(["../assets/cards/f*.webp", "../assets/cards/truck.webp"], { eager: true, import: "default" });
const src = (k) => files[`../assets/cards/${k}.webp`];
const PICS = ["frolls", "fcut", "fsew", "fcheck", "firon", "fsend"];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const smooth = (t) => t * t * (3 - 2 * t);

/* Production line: goods ride a conveyor belt from step to step while you scroll.
   steps = [[title, text], …six], papers = one background colour (#rrggbb) for each. */
export function Factory({ steps, papers, onJump }) {
  const outer = useRef(null), pin = useRef(null), bar = useRef(null), [step, setStep] = useState(0), [seen, setSeen] = useState(false);
  const last = steps.length - 1;
  useScrub(outer, (p) => {
    const q = p * steps.length, i = Math.min(last, Math.floor(q)), pos = i === last ? last : i + smooth(clamp01((q - i - 0.5) / 0.5)); // each stop rests, then the belt moves on
    const a = rgb(papers[Math.floor(pos)]), b = rgb(papers[Math.min(last, Math.ceil(pos))]), f = pos % 1, s = pin.current.style;
    s.setProperty("--x", pos.toFixed(4)); s.backgroundColor = `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f))})`;
    bar.current.style.transform = `scaleX(${((pos + 1) / steps.length).toFixed(4)})`;
    setStep(Math.round(pos));
  });
  useEffect(() => { const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.12 / steps.length }); io.observe(outer.current); return () => io.disconnect(); }, []);
  const jump = (i) => { const el = outer.current; onJump(window.scrollY + el.getBoundingClientRect().top + ((i + 0.25) / steps.length) * (el.offsetHeight - window.innerHeight)); };
  return (
    <section className="factory" ref={outer}>
      <div className="line-pin" ref={pin} style={{ backgroundColor: papers[0] }}>
        <h2 className="wrap line-head">One roof. Six careful steps.</h2>
        <div className="line-belt" aria-hidden="true" />
        <ol className="line-track">
          {steps.map(([t, d], i) => (
            <li key={t} className={"stop stop-" + i + (seen && i === step ? " is-on" : "")} style={{ "--i": i }}>
              <div className="stop-copy"><span className="line-num">{i + 1}</span><h3>{t}</h3><p>{d}</p></div>
              <div className="stop-pic">
                {i === 5 && <img className="stop-van" src={src("truck")} alt="" />}
                <img className="stop-main" src={src(PICS[i])} alt="" draggable="false" />
                {i === 3 && <b className="stop-ok"><Check strokeWidth={3.4} /></b>}
                {i === 4 && <span className="stop-steam"><i /><i /><i /><i /></span>}
              </div>
            </li>
          ))}
        </ol>
        <div className="line-body">
          <div className="line-rollers" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} />)}</div>
          <div className="wrap line-nav">
            <div className="line-bar"><i ref={bar} /></div>
            <div className="line-steps">{steps.map(([t], i) => <button key={t} className={i === step ? "is-on" : i < step ? "is-past" : ""} aria-current={i === step ? "step" : undefined} onClick={() => jump(i)}><b>{i + 1}</b><span>{t}</span></button>)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
