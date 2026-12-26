import React, { useState, useEffect, useRef } from "react";
import { CONFIG, BRANDS, PRODUCTS, CATS } from "./data.js";
import { Garment, topColor, swatchBg } from "./components/Garment.jsx";
import logo from "./assets/logo.png";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { ArrowRight, ArrowUp, ArrowUpRight, Check, Plus, Minus, X, Trash2, Phone, Mail, MapPin, MessageCircle, ShoppingBag, BadgeCheck, Store } from "lucide-react";

/* ================================================================
   Sri Sastha Garments — "Loom" UI
   Indigo night, cotton white, and dyed-thread accents.
================================================================ */

const TYPES = [
  { key: "all", label: "All" },
  { key: "set", label: "Sets" },
  { key: "pant", label: "Pants" },
  { key: "threequarter", label: "3/4" },
  { key: "bermuda", label: "Bermudas" },
  { key: "top", label: "Tops" },
];

const FABRICS = [
  { key: "jersey", name: "Cotton hosiery", use: "Boys pant sets, 3/4 sets, pants", feel: "Soft knitted cotton that breathes and stretches as you move.", color: "#e9e4da" },
  { key: "fleece", name: "Brushed cotton", use: "Winter pants and sets", feel: "Brushed on the inside for extra warmth.", color: "#3a3f4a" },
  { key: "twill", name: "Cotton twill", use: "Bermudas", feel: "Strong diagonal weave that stands up to daily wear.", color: "#8a7757" },
  { key: "cambric", name: "Printed rayon", use: "Ladies tops and pant sets", feel: "Light and cool, with a soft drape.", color: "#e0667f" },
  { key: "stretch", name: "Cotton lycra", use: "Ladies pants", feel: "Stretches for comfort and returns to shape.", color: "#6a4bb0" },
  { key: "check", name: "Yarn-dyed cotton", use: "Seasonal styles", feel: "Colour is woven into the yarn, so it stays bright.", color: "#2f5d8a" },
];
const WEAVE = { 1: "jersey", 2: "jersey", 3: "jersey", 4: "jersey", 5: "twill", 6: "cambric", 7: "stretch", 8: "cambric" };
const THREADS = ["#e60c16", "#f5b400", "#7fb2e5", "#39a07a", "#f4f2ec", "#4b5fd1"];

const catLabel = (c) => (c === "boys" ? "Boys" : "Ladies");
const sizeRange = (p) => p.sizes[0] + "–" + p.sizes[p.sizes.length - 1];
const telHref = (n) => "tel:" + n.replace(/\s/g, "");
const waLink = (text) => "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(text);
const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Lenis smooth scroll — one shared instance, with native fallbacks when it isn't running. */
let lenis = null;
const scrollToTop = (immediate = true) => (lenis ? lenis.scrollTo(0, { immediate, force: true }) : window.scrollTo({ top: 0, behavior: immediate ? "auto" : "smooth" }));
const scrollToEl = (el) => (lenis ? lenis.scrollTo(el, { offset: -90 }) : el.scrollIntoView({ behavior: "smooth" }));
const lockScroll = (on) => { if (lenis) (on ? lenis.stop() : lenis.start()); document.body.style.overflow = on ? "hidden" : ""; };

/* ---------------- Motion helpers ---------------- */

function Weave({ className, rows = 18, cols = 26 }) {
  const H = [], V = [];
  for (let i = 0; i < rows; i++) {
    H.push(<line key={"h" + i} className="thr" x1="-40" x2="1240" y1={i * 48 + 20} y2={i * 48 + 20} stroke={THREADS[i % THREADS.length]} strokeWidth={i % 3 === 0 ? 11 : 4} style={{ animationDelay: (i * 0.05).toFixed(2) + "s" }} />);
  }
  for (let j = 0; j < cols; j++) {
    V.push(<line key={"v" + j} className="thr" y1="-40" y2="900" x1={j * 48 + 20} x2={j * 48 + 20} stroke={THREADS[(j + 2) % THREADS.length]} strokeWidth={j % 4 === 0 ? 11 : 4} style={{ animationDelay: (0.35 + j * 0.04).toFixed(2) + "s" }} />);
  }
  return (
    <svg className={"weave " + (className || "")} viewBox="0 0 1200 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g className="weave-h">{H}</g>
      <g className="weave-v">{V}</g>
    </svg>
  );
}

function Lines({ text, as = "h1", className }) {
  const Tag = as;
  return (
    <Tag className={"lines " + (className || "")}>
      {text.split("\n").map((l, i) => (
        <span className="line" key={i}><span className="line-in" style={{ transitionDelay: 0.08 * i + "s", animationDelay: 0.25 + 0.1 * i + "s" }}>{l}</span></span>
      ))}
    </Tag>
  );
}

function Counter({ to, suffix = "" }) {
  const ref = useRef(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    if (reduceMotion() || !("IntersectionObserver" in window)) { setV(to); return; }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / 1500);
        setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{v}{suffix}</span>;
}

function Tilt({ children, className }) {
  const ref = useRef(null);
  const move = (e) => {
    const el = ref.current, r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", (-y * 7).toFixed(2) + "deg");
    el.style.setProperty("--ry", (x * 9).toFixed(2) + "deg");
    el.style.setProperty("--mx", (x * 100 + 50).toFixed(1) + "%");
    el.style.setProperty("--my", (y * 100 + 50).toFixed(1) + "%");
  };
  const leave = () => { const el = ref.current; el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); };
  return <div ref={ref} className={"tilt " + (className || "")} onMouseMove={move} onMouseLeave={leave}>{children}</div>;
}

function Magnetic({ children, className }) {
  const ref = useRef(null);
  return (
    <span ref={ref} className={"magnetic " + (className || "")}
      onMouseMove={(e) => { const r = ref.current.getBoundingClientRect(); ref.current.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px)"; }}
      onMouseLeave={() => { ref.current.style.transform = ""; }}>
      {children}
    </span>
  );
}

function ScrollWords({ text }) {
  const ref = useRef(null);
  const words = text.split(" ");
  const [n, setN] = useState(reduceMotion() ? words.length : 0);
  useEffect(() => {
    if (reduceMotion()) return;
    const on = () => {
      const el = ref.current; if (!el) return;
      const r = el.getBoundingClientRect(), vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      setN(Math.round(p * words.length));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return <p ref={ref} className="scroll-words">{words.map((w, i) => <span key={i} className={i < n ? "on" : ""}>{w} </span>)}</p>;
}

function HScroll({ children, label }) {
  const outer = useRef(null), track = useRef(null), bar = useRef(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 901px)");
    const calc = () => {
      if (!mq.matches || reduceMotion()) { outer.current.style.height = ""; track.current.style.transform = ""; return; }
      outer.current.style.height = (track.current.scrollWidth - window.innerWidth + window.innerHeight) + "px";
    };
    const on = () => {
      if (!mq.matches || reduceMotion()) return;
      const r = outer.current.getBoundingClientRect();
      const max = track.current.scrollWidth - window.innerWidth;
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
      track.current.style.transform = "translate3d(" + (-p * max).toFixed(1) + "px,0,0)";
      if (bar.current) bar.current.style.transform = "scaleX(" + p.toFixed(3) + ")";
    };
    const re = () => { calc(); on(); };
    re();
    const t = setTimeout(re, 400);
    window.addEventListener("resize", re);
    window.addEventListener("scroll", on, { passive: true });
    return () => { clearTimeout(t); window.removeEventListener("resize", re); window.removeEventListener("scroll", on); };
  }, []);
  return (
    <div ref={outer} className="hs-outer">
      <div className="hs-sticky">
        <div ref={track} className="hs-track">{children}</div>
        <div className="hs-progress"><span>{label}</span><div className="hs-bar"><i ref={bar} /></div></div>
      </div>
    </div>
  );
}

function ThreadPath() {
  const wrap = useRef(null), path = useRef(null);
  useEffect(() => {
    const p = path.current; const len = p.getTotalLength();
    p.style.strokeDasharray = len; p.style.strokeDashoffset = reduceMotion() ? 0 : len;
    if (reduceMotion()) return;
    const on = () => {
      const r = wrap.current.getBoundingClientRect(), vh = window.innerHeight;
      const prog = Math.min(1, Math.max(0, (vh * 0.7 - r.top) / r.height));
      p.style.strokeDashoffset = (len * (1 - prog)).toFixed(1);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div ref={wrap} className="thread-path" aria-hidden="true">
      <svg viewBox="0 0 100 1000" preserveAspectRatio="none">
        <path d="M50 0 C 90 90, 10 170, 50 250 S 90 420, 50 500 S 10 670, 50 750 S 90 920, 50 1000" fill="none" stroke="rgba(12,19,48,.1)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <path ref={path} d="M50 0 C 90 90, 10 170, 50 250 S 90 420, 50 500 S 10 670, 50 750 S 90 920, 50 1000" fill="none" stroke="#f5b400" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

function Arrow() {
  return <ArrowRight className="arrow" strokeWidth={2} aria-hidden="true" />;
}

function Swatch({ weave, color, className }) {
  return <div className={"fabric fabric-" + weave + (className ? " " + className : "")} style={{ "--c": color }} />;
}

function Btn({ href, children, variant = "gold", external, onClick, block }) {
  const cls = "btn btn-" + variant + (block ? " btn-block" : "");
  const inner = <><span className="btn-fill" /><span className="btn-label">{children}</span></>;
  if (onClick) return <button className={cls} onClick={onClick}>{inner}</button>;
  return <a className={cls} href={href} target={external ? "_blank" : undefined} rel={external ? "noopener" : undefined}>{inner}</a>;
}

/* ---------------- Chrome ---------------- */

const NAV = [["shop", "Collection"], ["brands", "Brands"], ["fabrics", "Fabrics"], ["manufacturing", "Manufacturing"], ["story", "Our story"], ["wholesale", "Wholesale"], ["contact", "Contact"]];

function Preloader() {
  const [gone, setGone] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGone(true), reduceMotion() ? 0 : 2300); return () => clearTimeout(t); }, []);
  if (gone) return null;
  return (
    <div className="preloader" aria-hidden="true">
      <div className="pl-inner">
        <img className="pl-logo" src={logo} alt="" />
        <svg viewBox="0 0 600 120" className="pl-text">
          <text x="50%" y="92" textAnchor="middle">SRI SASTHA</text>
        </svg>
        <div className="pl-threads">{THREADS.slice(0, 5).map((c, i) => <i key={c} style={{ background: c, animationDelay: i * 0.08 + "s" }} />)}</div>
      </div>
    </div>
  );
}

function Header({ route, count, onOpen }) {
  const [menu, setMenu] = useState(false);
  const [state, setState] = useState({ solid: false, hidden: false });
  const prog = useRef(null);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setState({ solid: y > 40, hidden: y > 300 && y > last + 2 });
      last = y;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (prog.current) prog.current.style.transform = "scaleX(" + (max > 0 ? y / max : 0).toFixed(3) + ")";
    };
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setMenu(false); }, [route]);
  useEffect(() => { lockScroll(menu); }, [menu]);
  return (
    <>
      <div className="progress"><i ref={prog} /></div>
      <header className={"header" + (state.solid ? " is-solid" : "") + (state.hidden && !menu ? " is-hidden" : "") + (menu ? " menu-open" : "")}>
        <div className="header-inner">
          <a href="#/" className="logo" aria-label={CONFIG.name + " home"}>
            <img className="logo-img" src={logo} alt="" />
            <span className="logo-text">Sri Sastha<small>Garments · Tiruppur</small></span>
          </a>
          <nav className="nav" aria-label="Main">
            {NAV.map(([k, l]) => <a key={k} href={"#/" + k} className={route === k ? "is-on" : ""}>{l}</a>)}
          </nav>
          <div className="header-right">
            <button className="enq-btn" onClick={onOpen}><ShoppingBag size={17} strokeWidth={2.2} aria-hidden="true" />Enquiry<span className="enq-count">{count}</span></button>
            <button className="menu-btn" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu"><span /><span /></button>
          </div>
        </div>
      </header>
      <div className={"overlay-menu" + (menu ? " is-open" : "")} aria-hidden={!menu} data-lenis-prevent>
        <Weave className="om-weave" rows={10} cols={14} />
        <nav>
          {[["", "Home"], ...NAV].map(([k, l], i) => (
            <a key={k} href={"#/" + k} style={{ transitionDelay: menu ? 0.1 + i * 0.05 + "s" : "0s" }}><span className="om-num">{String(i + 1).padStart(2, "0")}</span>{l}</a>
          ))}
        </nav>
        <div className="om-foot">
          {CONFIG.phones.map((n) => <a key={n} href={telHref(n)}>{n}</a>)}
          <a href={"mailto:" + CONFIG.email}>{CONFIG.email}</a>
        </div>
      </div>
    </>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <Weave className="foot-weave" rows={8} cols={26} />
      <div className="wrap foot-inner">
        <div className="foot-top" data-reveal>
          <div className="foot-intro">
            <img className="foot-logo" src={logo} alt={CONFIG.name + " logo"} />
            <h2>Let's stock your shelves.</h2>
            <p>Wholesale boys' and ladies' wear, made in our own unit in Tiruppur and sold by the dozen.</p>
          </div>
          <Magnetic>
            <a className="big-circle" href={waLink("Hello Sri Sastha Garments, please share your catalogue and wholesale rates.")} target="_blank" rel="noopener">
              <MessageCircle size={30} strokeWidth={1.8} aria-hidden="true" />
              <span>Chat on<br />WhatsApp</span>
            </a>
          </Magnetic>
        </div>
        <div className="foot-grid">
          <div className="foot-card">
            <h4><MapPin size={16} aria-hidden="true" />Visit us</h4>
            <address>{CONFIG.address.map((l) => <span key={l}>{l}</span>)}</address>
          </div>
          <div className="foot-card">
            <h4><Phone size={16} aria-hidden="true" />Call or write</h4>
            {CONFIG.phones.map((n) => <a key={n} href={telHref(n)}>{n}</a>)}
            <a href={"mailto:" + CONFIG.email}>{CONFIG.email}</a>
          </div>
          <div className="foot-card">
            <h4><Store size={16} aria-hidden="true" />Explore</h4>
            {[["#/shop/boys", "Boys"], ["#/shop/ladies", "Ladies"], ["#/brands", "Our brands"], ["#/wholesale", "Wholesale terms"]].map(([h, l]) => (
              <a key={h} href={h} className="foot-link">{l}<ArrowUpRight size={14} aria-hidden="true" /></a>
            ))}
          </div>
          <div className="foot-card">
            <h4><BadgeCheck size={16} aria-hidden="true" />Registered</h4>
            <span className="gst">GSTIN {CONFIG.gst}</span>
            <span>Manufacturer and wholesaler</span>
          </div>
        </div>
        <div className="foot-mark" data-reveal aria-hidden="true">
          {"SRI SASTHA".split("").map((ch, i) => <span key={i} style={{ transitionDelay: i * 0.04 + "s" }}>{ch === " " ? "\u00a0" : ch}</span>)}
        </div>
        <div className="foot-bottom">
          <span>© {new Date().getFullYear()} {CONFIG.name}</span>
          <span>Wholesale only · Retail orders not accepted</span>
          <button className="to-top" onClick={() => scrollToTop(false)}>Back to top<ArrowUp size={16} aria-hidden="true" /></button>
        </div>
      </div>
    </footer>
  );
}

function PageHero({ title, intro, crumb, children }) {
  return (
    <section className="page-hero">
      <Weave className="ph-weave" />
      <div className="wrap ph-inner">
        <nav className="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span>/</span><span>{crumb || title.replace("\n", " ")}</span></nav>
        <Lines text={title} className="ph-title play" />
        {intro && <p className="ph-intro rise-in">{intro}</p>}
        {children}
      </div>
    </section>
  );
}

function ProductCard({ p, inList, onToggle, index }) {
  const [c, setC] = useState(0);
  return (
    <Tilt className="card">
      <a className="card-img" href={"#/product/" + p.id} aria-label={p.name} style={{ "--tint": topColor(p.colors[c]) }}>
        <span className="card-glow" />
        <Garment type={p.type} color={p.colors[c]} />
        <span className="stitch" />
        {index !== undefined && <span className="card-num">{String(index + 1).padStart(2, "0")}</span>}
        {p.group === "set" && <span className="badge">Set</span>}
      </a>
      <button className={"quick" + (inList ? " is-on" : "")} onClick={() => onToggle(p.id)} aria-label={(inList ? "Remove " : "Add ") + p.name}>
        {inList ? <><Check size={14} strokeWidth={3} aria-hidden="true" />Added</> : <><Plus size={14} strokeWidth={3} aria-hidden="true" />Enquire</>}
      </button>
      <div className="card-info">
        <div className="card-row"><h3><a href={"#/product/" + p.id}>{p.name}</a></h3><span className="card-cat">{catLabel(p.cat)}</span></div>
        <p className="card-meta">Sizes {sizeRange(p)} · Min. {p.moq}</p>
        <div className="swatches">
          {p.colors.map((col, i) => <button key={col} className={"swatch" + (i === c ? " is-on" : "")} style={{ background: swatchBg(col) }} onClick={() => setC(i)} aria-label={"Colour " + (i + 1)} aria-pressed={i === c} />)}
        </div>
      </div>
    </Tilt>
  );
}

/* ---------------- Home ---------------- */

function Home({ list, toggle }) {
  const heroRef = useRef(null);
  const onMove = (e) => {
    if (reduceMotion()) return;
    const r = heroRef.current.getBoundingClientRect();
    heroRef.current.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    heroRef.current.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const items = PRODUCTS.map((p) => p.name);
  return (
    <>
      <section className="hero" ref={heroRef} onMouseMove={onMove}>
        <Weave className="hero-weave" />
        <div className="hero-glow" />
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <span className="chip rise-in"><span className="pulse" />All items available · GST billing</span>
            <Lines text={"Woven in Tiruppur.\nWorn across India."} className="hero-title play" />
            <p className="hero-lead rise-in" style={{ animationDelay: ".7s" }}>Manufacturer and wholesaler of boys' pant sets, 3/4 sets and bermudas, and ladies' pant sets, pants and tops. Made in our own unit. Sold by the dozen.</p>
            <div className="hero-actions rise-in" style={{ animationDelay: ".85s" }}>
              <Magnetic><Btn href="#/shop">Explore the collection <Arrow /></Btn></Magnetic>
              <Btn variant="ghost" href={waLink("Hello Sri Sastha Garments, please share your catalogue and wholesale rates.")} external><MessageCircle size={18} aria-hidden="true" /> Get rates on WhatsApp</Btn>
            </div>
          </div>
          <div className="hero-stage" aria-hidden="true">
            <div className="stage-ring r1" /><div className="stage-ring r2" />
            <div className="stage-disc" />
            <div className="stage-item s-main"><Garment type="tshirt+trackpant" color="#7fb2e5|#1b2450" /></div>
            <div className="stage-item s-2"><Garment type="ladiestop+ladiespant" color="#d23a4a|#1f2328" /></div>
            <div className="stage-item s-3"><Garment type="bermuda" color="#8a7757" /></div>
            <div className="stage-tag t1"><b>8</b> product lines</div>
            <div className="stage-tag t2"><b>6</b> house brands</div>
          </div>
        </div>
        <a href="#intro" className="scroll-cue" onClick={(e) => { e.preventDefault(); scrollToEl(document.getElementById("intro")); }}><span>Scroll</span><i /></a>
      </section>

      <section className="tickers" aria-hidden="true">
        <div className="ticker t-gold"><div className="ticker-track">{[...items, ...items].map((m, i) => <span key={i}>{m}<em>✺</em></span>)}</div></div>
        <div className="ticker t-outline"><div className="ticker-track rev">{[...BRANDS, ...BRANDS].map((b, i) => <span key={i}>{b.name}<em>·</em></span>)}</div></div>
      </section>

      <section className="statement wrap" id="intro">
        <span className="eyebrow-thread" data-reveal>Who we are</span>
        <ScrollWords text="We are a garment manufacturer in Tiruppur. We cut, stitch, check and pack every piece in our own unit, so the quality you see in the sample is exactly the quality that reaches your shop." />
      </section>

      <section className="split-cats wrap">
        {[
          { k: "boys", t: "Boys", list: ["Pant sets", "3/4 sets", "Pants", "3/4", "Bermudas"], g: "tshirt+threequarter", c: "#39a07a|#1f2328", tone: "c-boys" },
          { k: "ladies", t: "Ladies", list: ["Pant sets", "Pants", "Tops"], g: "ladiestop+ladiespant", c: "#6a4bb0|#e8e3d9", tone: "c-ladies" },
        ].map((cat) => (
          <a key={cat.k} href={"#/shop/" + cat.k} className={"cat-panel " + cat.tone} data-reveal>
            <div className="cat-top">
              <span className="cat-count">{PRODUCTS.filter((p) => p.cat === cat.k).length} styles</span>
              <span className="cat-go"><Arrow /></span>
            </div>
            <Garment type={cat.g} color={cat.c} className="cat-g" />
            <div className="cat-bottom">
              <h2>{cat.t}</h2>
              <ul>{cat.list.map((l) => <li key={l}>{l}</li>)}</ul>
            </div>
          </a>
        ))}
      </section>

      <section className="showcase">
        <HScroll label="The collection">
          <div className="hs-intro">
            <span className="eyebrow-thread light">The collection</span>
            <h2>Eight lines. Every size. Ready to ship.</h2>
            <p>Scroll through the full range. Tap Enquire on anything you want rates for.</p>
            <Btn href="#/shop" variant="ghost">View as grid <Arrow /></Btn>
          </div>
          {PRODUCTS.map((p, i) => (
            <div className="hs-card" key={p.id}><ProductCard p={p} index={i} inList={list.includes(p.id)} onToggle={toggle} /></div>
          ))}
        </HScroll>
      </section>

      <section className="counters wrap">
        {[[8, "", "Product lines"], [6, "", "House brands"], [2, "", "Ranges: boys and ladies"], [100, "%", "Made in our own unit"]].map(([n, s, l], i) => (
          <div key={l} className="counter" data-reveal style={{ transitionDelay: i * 0.08 + "s" }}>
            <strong><Counter to={n} suffix={s} /></strong><span>{l}</span>
          </div>
        ))}
      </section>

      <section className="process wrap">
        <div className="process-head" data-reveal>
          <span className="eyebrow-thread">From yarn to your shelf</span>
          <h2>One roof. Six careful steps.</h2>
        </div>
        <div className="process-body">
          <ThreadPath />
          {[
            ["Fabric selection", "Rolls are checked for shade, weight and shrinkage before they're used."],
            ["Cutting", "Patterns graded for every size, cut in layers so each piece in a dozen matches."],
            ["Stitching", "Flatlock and overlock seams that are strong outside and soft against the skin."],
            ["Quality check", "Every piece checked for threads, measurements, print and stitching."],
            ["Ironing and packing", "Pressed, tagged, poly-bagged and bundled per dozen by style and size."],
            ["Dispatch", "Sent through the transport or courier you choose, with a GST invoice."],
          ].map(([t, d], i) => (
            <div key={t} className={"pstep " + (i % 2 ? "right" : "left")} data-reveal>
              <span className="pstep-num">{String(i + 1).padStart(2, "0")}</span>
              <h3>{t}</h3><p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="brands-sec">
        <div className="wrap">
          <div className="sec-head" data-reveal>
            <div><span className="eyebrow-thread light">Our brands</span><h2>Six labels, one standard.</h2></div>
            <a className="text-link light" href="#/brands">About our brands <Arrow /></a>
          </div>
          <BrandGrid />
        </div>
      </section>

      <section className="fabrics-sec wrap">
        <div className="sec-head" data-reveal>
          <div><span className="eyebrow-thread">Fabric library</span><h2>Feel the difference.</h2></div>
          <a className="text-link" href="#/fabrics">See all fabrics <Arrow /></a>
        </div>
        <div className="fabric-row">
          {FABRICS.map((f, i) => (
            <a key={f.key} href="#/fabrics" className="fab-item" data-reveal style={{ transitionDelay: i * 0.06 + "s" }}>
              <Swatch weave={f.key} color={f.color} />
              <span>{f.name}</span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}

/* ---------------- Brands ---------------- */

function BrandGrid() {
  return (
    <div className="brand-grid">
      {BRANDS.map((b, i) => (
        <a key={b.name} href="#/shop" className="brand-tile" data-reveal style={{ "--bt": b.tone, "--bi": b.ink, transitionDelay: i * 0.06 + "s" }}>
          <span className="bt-sub">Sri Sastha Garments</span>
          <span className="bt-name">{b.name}</span>
          <span className="bt-marquee" aria-hidden="true"><span>{(b.name + " · ").repeat(6)}</span></span>
          <span className="bt-go"><Arrow /></span>
        </a>
      ))}
    </div>
  );
}

function Brands() {
  return (
    <>
      <PageHero title={"Our\nbrands"} intro="Sri Sastha Garments makes and sells under six brands. Every brand is made in our own unit in Tiruppur, to the same fabric and stitching standard." />
      <section className="section dark-band"><div className="wrap"><BrandGrid /></div></section>
      <section className="section wrap note" data-reveal>
        <h2>Looking for a particular brand?</h2>
        <p>Tell us which brand and styles you need, and we'll share what's in stock with rates.</p>
        <Btn href={waLink("Hello, I'd like to know which styles are available under your brands.")} external variant="indigo">Ask on WhatsApp <Arrow /></Btn>
      </section>
    </>
  );
}

/* ---------------- Shop ---------------- */

function Shop({ initialCat, list, toggle }) {
  const [cat, setCat] = useState(initialCat || "all");
  const [type, setType] = useState("all");
  const [q, setQ] = useState("");
  useEffect(() => setCat(initialCat || "all"), [initialCat]);
  const shown = PRODUCTS.filter((p) => (cat === "all" || p.cat === cat) && (type === "all" || p.group === type) && (p.name + " " + p.fabric).toLowerCase().includes(q.trim().toLowerCase()));
  const reset = () => { setCat("all"); setType("all"); setQ(""); };
  return (
    <>
      <PageHero title={cat === "all" ? "The\ncollection" : catLabel(cat) + "\nrange"} crumb="Collection" intro="All items are available. Every style comes in assorted sizes per dozen. Tap Enquire on what you want, then send one list for rates." />
      <section className="shop wrap">
        <div className="shop-bar">
          <div className="seg">
            {CATS.map((c) => <button key={c.key} className={cat === c.key ? "is-on" : ""} onClick={() => setCat(c.key)}>{c.label}</button>)}
          </div>
          <div className="chips">
            {TYPES.map((t) => <button key={t.key} className={type === t.key ? "is-on" : ""} onClick={() => setType(t.key)}>{t.label}</button>)}
          </div>
          <input className="search" type="search" placeholder="Search styles" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search styles" />
        </div>
        <p className="count">{shown.length} {shown.length === 1 ? "style" : "styles"}</p>
        {shown.length ? (
          <div className="grid" key={cat + type + q}>
            {shown.map((p, i) => <div key={p.id} className="grid-item" style={{ animationDelay: i * 0.05 + "s" }}><ProductCard p={p} inList={list.includes(p.id)} onToggle={toggle} /></div>)}
          </div>
        ) : (
          <div className="empty"><p>No styles match these filters. We make more than what's listed, so ask us on WhatsApp.</p><Btn onClick={reset} variant="indigo">Clear filters</Btn></div>
        )}
      </section>
    </>
  );
}

/* ---------------- Product ---------------- */

function Product({ id, list, toggle, qty, setQty }) {
  const p = PRODUCTS.find((x) => String(x.id) === id);
  const [c, setC] = useState(0);
  const [tab, setTab] = useState("details");
  useEffect(() => { setC(0); setTab("details"); }, [id]);
  if (!p) return <PageHero title={"Style not\nfound"} intro="This style may have been removed."><div className="ph-actions"><Btn href="#/shop">Go to the collection</Btn></div></PageHero>;
  const f = FABRICS.find((x) => x.key === WEAVE[p.id]);
  const related = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id);
  const inList = list.includes(p.id);
  const n = qty[p.id] || parseInt(p.moq);
  return (
    <>
      <section className="pdp" style={{ "--tint": topColor(p.colors[c]) }}>
        <Weave className="pdp-weave" rows={10} cols={26} />
        <div className="wrap pdp-grid">
          <div className="pdp-stage">
            <nav className="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span>/</span><a href={"#/shop/" + p.cat}>{catLabel(p.cat)}</a><span>/</span><span>{p.name}</span></nav>
            <div className="pdp-visual">
              <div className="pdp-disc" />
              <Garment type={p.type} color={p.colors[c]} className="pdp-g" key={c} />
            </div>
            <div className="pdp-swatch"><Swatch weave={f.key} color={topColor(p.colors[c])} /><span>{f.name} · close-up</span></div>
          </div>
          <div className="pdp-panel">
            <span className="chip dark"><span className="pulse" />In stock</span>
            <Lines text={p.name} as="h1" className="pdp-title play" />
            <p className="pdp-desc">{p.desc}</p>
            <div className="pdp-meta"><span>{catLabel(p.cat)}</span><span>Sizes {sizeRange(p)}</span><span>Min. {p.moq}</span></div>
            <div className="pdp-block">
              <h4>Colour</h4>
              <div className="swatches lg">{p.colors.map((col, i) => <button key={col} className={"swatch" + (i === c ? " is-on" : "")} style={{ background: swatchBg(col) }} onClick={() => setC(i)} aria-label={"Colour " + (i + 1)} aria-pressed={i === c} />)}</div>
            </div>
            <div className="pdp-block">
              <h4>Quantity in dozens</h4>
              <div className="stepper">
                <button onClick={() => setQty(p.id, Math.max(1, n - 1))} aria-label="Fewer"><Minus size={16} strokeWidth={2.5} /></button>
                <span>{n}</span>
                <button onClick={() => setQty(p.id, n + 1)} aria-label="More"><Plus size={16} strokeWidth={2.5} /></button>
              </div>
            </div>
            <div className="pdp-actions">
              <Btn onClick={() => toggle(p.id)} block variant={inList ? "ghost" : "gold"}>{inList ? <><Check size={18} strokeWidth={2.6} aria-hidden="true" /> In your enquiry list</> : <><Plus size={18} strokeWidth={2.6} aria-hidden="true" /> Add to enquiry list</>}</Btn>
              <Btn href={waLink("Hello, I'd like the wholesale rate for " + p.name + " (" + catLabel(p.cat) + "), " + n + " dozen.")} external block variant="wa"><MessageCircle size={18} aria-hidden="true" /> Ask the rate on WhatsApp</Btn>
            </div>
            <div className="tabs" role="tablist">
              {[["details", "Details"], ["sizes", "Sizes"], ["care", "Care"]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "is-on" : ""} onClick={() => setTab(k)}>{l}</button>)}
            </div>
            <div className="tab-body" key={tab}>
              {tab === "details" && (
                <dl className="spec">
                  <div><dt>Fabric</dt><dd>{p.fabric}</dd></div>
                  <div><dt>Sizes</dt><dd>{sizeRange(p)}</dd></div>
                  <div><dt>Colours</dt><dd>{p.colors.length} options</dd></div>
                  <div><dt>Packing</dt><dd>Poly-bagged, bundled per dozen</dd></div>
                  <div><dt>Billing</dt><dd>GST invoice</dd></div>
                </dl>
              )}
              {tab === "sizes" && (
                <div>
                  <div className="size-chips">{p.sizes.map((z, i) => <span key={z} style={{ animationDelay: i * 0.04 + "s" }}>{z}</span>)}</div>
                  <p className="hint">Each dozen can be packed as an assorted size set or in a single size. Ask us for this style's measurement chart.</p>
                </div>
              )}
              {tab === "care" && (
                <ul className="care">
                  <li>Machine wash cold with similar colours</li>
                  <li>Wash inside out to protect prints</li>
                  <li>Dry in shade</li>
                  <li>Warm iron, avoid prints</li>
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="section wrap">
          <div className="sec-head" data-reveal><div><span className="eyebrow-thread">More in {catLabel(p.cat)}</span><h2>You may also stock</h2></div><a className="text-link" href={"#/shop/" + p.cat}>View all <Arrow /></a></div>
          <div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} inList={list.includes(r.id)} onToggle={toggle} />)}</div>
        </section>
      )}
    </>
  );
}

/* ---------------- Fabrics ---------------- */

function Fabrics() {
  return (
    <>
      <PageHero title={"Fabric\nlibrary"} intro="The fabrics behind our collection, sourced in and around Tiruppur. Chosen for comfort first, and strong enough for daily washing." />
      <section className="section wrap fabric-grid">
        {FABRICS.map((f, i) => (
          <article key={f.key} className="fabric-card" data-reveal style={{ transitionDelay: (i % 2) * 0.08 + "s" }}>
            <Swatch weave={f.key} color={f.color} className="fabric-lg" />
            <div className="fabric-info">
              <span className="fi-num">{String(i + 1).padStart(2, "0")}</span>
              <h3>{f.name}</h3>
              <p>{f.feel}</p>
              <span className="fi-use">Used for: {f.use}</span>
            </div>
          </article>
        ))}
      </section>
      <section className="section wrap note" data-reveal>
        <h2>Need a different fabric or colour?</h2>
        <p>For larger orders we can make any of our styles in a fabric or colour of your choice. Share a sample or photo and we'll quote.</p>
        <Btn href={waLink("Hello, I'd like a quote for a custom fabric or colour.")} external variant="indigo">Ask for a custom quote <Arrow /></Btn>
      </section>
    </>
  );
}

/* ---------------- Manufacturing ---------------- */

function Manufacturing() {
  const steps = [
    ["Fabric selection", "We buy fabric in bulk from trusted mills and check every roll for shade, weight and shrinkage before it's used.", "jersey", "#e9e4da"],
    ["Cutting", "Patterns are graded for every size in the range. Fabric is layered and cut so each piece in a dozen matches.", "twill", "#8a7757"],
    ["Stitching", "Our tailors use flatlock and overlock machines for strong seams that stay soft against the skin.", "check", "#2f5d8a"],
    ["Quality check", "Every piece is checked for loose threads, measurement, print and stitching before it moves on.", "cambric", "#e0667f"],
    ["Ironing and packing", "Pieces are pressed, tagged, poly-bagged and bundled per dozen by style, size and colour.", "fleece", "#3a3f4a"],
    ["Dispatch", "We send orders through the transport or courier you choose, with the GST invoice and packing list inside.", "stretch", "#6a4bb0"],
  ];
  return (
    <>
      <PageHero title={"How we\nmake it"} crumb="Manufacturing" intro="A manufacturing unit in Tiruppur, India's knitwear capital. From the first cut to the final bundle, every step happens under one roof." />
      <section className="section wrap mfg">
        {steps.map(([t, d, w, col], i) => (
          <article key={t} className={"mfg-row" + (i % 2 ? " flip" : "")} data-reveal>
            <div className="mfg-visual"><Swatch weave={w} color={col} /><span className="mfg-big">{String(i + 1).padStart(2, "0")}</span></div>
            <div className="mfg-copy"><span className="eyebrow-thread">Step {i + 1}</span><h3>{t}</h3><p>{d}</p></div>
          </article>
        ))}
      </section>
      <section className="section dark-band">
        <div className="wrap">
          <div className="sec-head" data-reveal><div><span className="eyebrow-thread light">Capabilities</span><h2>What we can make for you</h2></div></div>
          <div className="cap-grid">
            {[["Ready stock", "Our regular styles in assorted sizes, ready for quick dispatch."], ["Made to order", "Choose a style, fabric and colour mix, made for your order."], ["Your own label", "For bulk orders we stitch your shop's label and tags, or supply under our brands."], ["Repeat supply", "Steady supply for shops that reorder every season."]].map(([t, d], i) => (
              <div key={t} className="cap" data-reveal style={{ transitionDelay: i * 0.08 + "s" }}><span className="cap-dot" style={{ background: THREADS[i] }} /><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------------- Story ---------------- */

function Story() {
  return (
    <>
      <PageHero title={"Our\nstory"} intro="A family-run garment business in Tiruppur, making good everyday clothing at a fair price." />
      <section className="section wrap story">
        <div className="story-visual" data-reveal>
          <Weave className="sv-weave" rows={10} cols={12} />
          <img className="sv-logo" src={logo} alt={CONFIG.name + " logo"} />
        </div>
        <div className="story-copy" data-reveal>
          <p className="story-lead">Sri Sastha Garments is a manufacturer and wholesaler in Tiruppur. We make boys' pant sets, 3/4 sets and bermudas, and ladies' pant sets, pants and tops.</p>
          <p>We sell under our own brands: SSG, Ragendra Garments, Vanitha, Rohith, Ragendra and Kanishka. Every piece is made in our own unit, we know our retailers by name, and we keep our rates close to the cost of making the garment.</p>
          <p>Replace this paragraph with your own story: when you started, who founded the business, and what makes your work different.</p>
        </div>
      </section>
      <section className="section wrap values">
        {[["Comfort first", "Clothes people can work, play and rest in. We pick fabrics that feel soft and breathe."], ["Honest pricing", "Fair rates, clear terms and GST billing on every order."], ["Consistency", "The hundredth dozen should match the first: same patterns, shades and sizes."], ["Long relationships", "Most of our buyers reorder every season. We'd like you to be one of them."]].map(([t, d], i) => (
          <div key={t} className="value" data-reveal style={{ transitionDelay: i * 0.08 + "s", "--vc": THREADS[i] }}><span>{String(i + 1).padStart(2, "0")}</span><h3>{t}</h3><p>{d}</p></div>
        ))}
      </section>
    </>
  );
}

/* ---------------- Wholesale ---------------- */

function Faq({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={"faq" + (open ? " is-open" : "")}>
      <button onClick={() => setOpen(!open)} aria-expanded={open}>{q}<span className="faq-icon" aria-hidden="true" /></button>
      <div className="faq-a"><p>{a}</p></div>
    </div>
  );
}

function Wholesale() {
  const faqs = [
    ["What is the minimum order?", "We sell in dozens. The minimum is shown on each product, and you can mix sizes and colours within each dozen."],
    ["Do you sell single pieces?", "No. We supply only to shops, boutiques and resellers, in dozens."],
    ["Do you give a GST bill?", "Yes. Every order comes with a GST invoice. Our GSTIN is " + CONFIG.gst + "."],
    ["How do I get your rates?", "Add styles to your enquiry list and send it on WhatsApp, or ask for our full rate list."],
    ["How do I pay?", "We share the invoice once you confirm the order. Payment is by bank transfer or UPI before dispatch."],
    ["How long does delivery take?", "Ready stock is usually dispatched within a few working days of payment. We'll confirm the date when you order."],
    ["Can you put my shop's label on the clothes?", "Yes, for bulk orders. Tell us the style and quantity, send your label design, and we'll quote."],
  ];
  return (
    <>
      <PageHero title={"Buying\nwholesale"} crumb="Wholesale" intro="Everything you need to know about buying direct from the manufacturer." />
      <section className="section wrap terms">
        {[["Minimum order", "From 1 dozen per style"], ["Size mix", "Assorted within each dozen"], ["Billing", "GST invoice on every order"], ["Dispatch", "Transport or courier, all India"]].map(([t, d], i) => (
          <div key={t} className="term" data-reveal style={{ transitionDelay: i * 0.08 + "s", "--tc": THREADS[i] }}><span>{t}</span><strong>{d}</strong></div>
        ))}
      </section>
      <section className="section wrap">
        <div className="sec-head" data-reveal><div><span className="eyebrow-thread">Ordering</span><h2>Four steps to your shelf</h2></div></div>
        <ol className="steps">
          {[["Choose styles", "Browse the collection and tap Enquire on the styles you want."], ["Get rates", "Send your list on WhatsApp. We reply with rates, sizes and colours."], ["Confirm and pay", "Confirm quantities and we send the GST invoice."], ["Receive your goods", "Packed per dozen by style and size, sent the way you choose."]].map(([t, d], i) => (
            <li key={t} data-reveal style={{ transitionDelay: i * 0.1 + "s" }}><span className="step-num">{i + 1}</span><h3>{t}</h3><p>{d}</p></li>
          ))}
        </ol>
      </section>
      <section className="section wrap faq-wrap">
        <div data-reveal><span className="eyebrow-thread">Questions</span><h2>Asked by our buyers</h2></div>
        <div className="faqs">{faqs.map(([q, a]) => <Faq key={q} q={q} a={a} />)}</div>
      </section>
    </>
  );
}

/* ---------------- Contact ---------------- */

function Contact() {
  const [f, setF] = useState({ name: "", shop: "", city: "", msg: "" });
  const [err, setErr] = useState("");
  const send = () => {
    if (!f.name.trim() || !f.msg.trim()) return setErr("Enter your name and a message so we can reply.");
    setErr("");
    window.open(waLink("Name: " + f.name + (f.shop ? "\nShop: " + f.shop : "") + (f.city ? "\nCity: " + f.city : "") + "\n\n" + f.msg), "_blank", "noopener");
  };
  return (
    <>
      <PageHero title={"Let's\ntalk"} crumb="Contact" intro="Call, message or visit our unit in Tiruppur." />
      <section className="section wrap contact">
        <div className="contact-info" data-reveal>
          {[
            [<><MessageCircle size={16} />WhatsApp</>, <a href={waLink("Hello Sri Sastha Garments")} target="_blank" rel="noopener">{CONFIG.phones[0]}</a>],
            [<><Phone size={16} />Phone</>, <>{CONFIG.phones.map((n) => <a key={n} href={telHref(n)}>{n}</a>)}</>],
            [<><Mail size={16} />Email</>, <a href={"mailto:" + CONFIG.email}>{CONFIG.email}</a>],
            [<><MapPin size={16} />Address</>, <address>{CONFIG.address.map((l) => <span key={l}>{l}</span>)}</address>],
            [<><BadgeCheck size={16} />GSTIN</>, <span>{CONFIG.gst}</span>],
          ].map(([k, v], i) => <div key={i} className="ci-row"><span>{k}</span><div>{v}</div></div>)}
        </div>
        <div className="contact-form" data-reveal>
          <h2>Send a message</h2>
          <div className="fields two">
            <label><span>Your name</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label><span>Shop name</span><input value={f.shop} onChange={(e) => setF({ ...f, shop: e.target.value })} /></label>
            <label className="full"><span>City</span><input value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></label>
            <label className="full"><span>Message</span><textarea rows="5" value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} placeholder="Styles, quantities, sizes you need" /></label>
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <Btn onClick={send} variant="indigo"><MessageCircle size={18} aria-hidden="true" /> Send on WhatsApp</Btn>
        </div>
      </section>
    </>
  );
}

/* ---------------- Enquiry drawer ---------------- */

function EnquiryDrawer({ open, onClose, list, qty, setQty, remove }) {
  const [form, setForm] = useState({ name: "", shop: "", city: "" });
  const [err, setErr] = useState("");
  const items = PRODUCTS.filter((p) => list.includes(p.id));
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const send = () => {
    if (!items.length) return setErr("Add at least one style from the collection first.");
    if (!form.name.trim()) return setErr("Enter your name so we know who to reply to.");
    setErr("");
    const lines = items.map((p, i) => (i + 1) + ". " + p.name + " (" + catLabel(p.cat) + ") — " + (qty[p.id] || parseInt(p.moq)) + " dozen");
    window.open(waLink("Wholesale enquiry — " + CONFIG.name + "\n\n" + lines.join("\n") + "\n\nName: " + form.name + (form.shop ? "\nShop: " + form.shop : "") + (form.city ? "\nCity: " + form.city : "") + "\n\nPlease share rates and available sizes."), "_blank", "noopener");
  };
  return (
    <div className={"drawer-wrap" + (open ? " is-open" : "")} aria-hidden={!open}>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label="Enquiry list" data-lenis-prevent>
        <div className="drawer-head"><h2>Your enquiry<em>{items.length}</em></h2><button className="close" onClick={onClose} aria-label="Close"><X size={20} strokeWidth={2.4} /></button></div>
        {items.length === 0 ? (
          <div className="drawer-empty"><p>Your list is empty. Tap Enquire on any style to add it.</p><Btn variant="indigo" onClick={() => { onClose(); window.location.hash = "/shop"; }}>Browse the collection</Btn></div>
        ) : (
          <ul className="enq-items">
            {items.map((p) => {
              const n = qty[p.id] || parseInt(p.moq);
              return (
                <li key={p.id}>
                  <div className="enq-thumb" style={{ "--tint": topColor(p.colors[0]) }}><Garment type={p.type} color={p.colors[0]} /></div>
                  <div className="enq-info">
                    <strong>{p.name}</strong><span>{catLabel(p.cat)} · Min. {p.moq}</span>
                    <div className="enq-row">
                      <div className="stepper sm"><button onClick={() => setQty(p.id, Math.max(1, n - 1))} aria-label="Fewer"><Minus size={16} strokeWidth={2.5} /></button><span>{n} doz</span><button onClick={() => setQty(p.id, n + 1)} aria-label="More"><Plus size={16} strokeWidth={2.5} /></button></div>
                      <button className="remove" onClick={() => remove(p.id)}><Trash2 size={14} aria-hidden="true" />Remove</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <div className="fields">
          {[["name", "Your name"], ["shop", "Shop name (optional)"], ["city", "City (optional)"]].map(([k, l]) => <label key={k}><span>{l}</span><input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>)}
        </div>
        {err && <p className="err" role="alert">{err}</p>}
        <Btn onClick={send} variant="wa" block><MessageCircle size={18} aria-hidden="true" /> Send enquiry on WhatsApp</Btn>
        <p className="hint">Opens WhatsApp with your list filled in. Nothing is sent until you press send there.</p>
      </aside>
    </div>
  );
}

/* ---------------- App ---------------- */

const readRoute = () => (window.location.hash.replace(/^#\/?/, "") || "").split("/");

function App() {
  const [route, setRoute] = useState(readRoute);
  const [curtain, setCurtain] = useState("idle");
  const [list, setList] = useState([]);
  const [qty, setQtyState] = useState({});
  const [drawer, setDrawer] = useState(false);
  const [page, param] = route;

  useEffect(() => {
    const on = () => {
      if (reduceMotion()) { setRoute(readRoute()); scrollToTop(); return; }
      setCurtain("in");
      setTimeout(() => { setRoute(readRoute()); scrollToTop(); setCurtain("out"); }, 520);
      setTimeout(() => setCurtain("idle"), 1250);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  // Lenis smooth scrolling for the whole site (skipped for reduced motion).
  useEffect(() => {
    if (reduceMotion()) return;
    const l = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis = l;
    let id = requestAnimationFrame(function raf(t) { l.raf(t); id = requestAnimationFrame(raf); });
    return () => { cancelAnimationFrame(id); l.destroy(); if (lenis === l) lenis = null; };
  }, []);
  useEffect(() => { lockScroll(drawer); }, [drawer]);

  // Reveal-on-scroll for anything marked data-reveal, including elements added later.
  useEffect(() => {
    if (!("IntersectionObserver" in window) || reduceMotion()) {
      const all = () => document.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("in"));
      all(); const mo = new MutationObserver(all); mo.observe(document.body, { childList: true, subtree: true });
      return () => mo.disconnect();
    }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    const watched = new WeakSet();
    const scan = () => document.querySelectorAll("[data-reveal]:not(.in)").forEach((el) => { if (watched.has(el)) return; watched.add(el); io.observe(el); });
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, []);

  const toggle = (id) => setList((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const setQty = (id, n) => setQtyState((q) => ({ ...q, [id]: n }));
  const shared = { list, toggle };

  let view;
  switch (page) {
    case "shop": view = <Shop initialCat={param} {...shared} />; break;
    case "product": view = <Product id={param} qty={qty} setQty={setQty} {...shared} />; break;
    case "brands": view = <Brands />; break;
    case "fabrics": view = <Fabrics />; break;
    case "manufacturing": view = <Manufacturing />; break;
    case "story": view = <Story />; break;
    case "wholesale": view = <Wholesale />; break;
    case "contact": view = <Contact />; break;
    default: view = <Home {...shared} />;
  }

  return (
    <>
      <Preloader />
      <div className={"curtain c-" + curtain} aria-hidden="true">{THREADS.slice(0, 5).map((c, i) => <i key={c} style={{ background: c, transitionDelay: i * 0.05 + "s" }} />)}</div>
      <Header route={page} count={list.length} onOpen={() => setDrawer(true)} />
      <main key={page + (param || "")}>{view}</main>
      <Footer />
      <button className={"fab" + (list.length > 0 && !drawer ? " show" : "")} onClick={() => setDrawer(true)}>View enquiry<span>{list.length}</span></button>
      <EnquiryDrawer open={drawer} onClose={() => setDrawer(false)} list={list} qty={qty} setQty={setQty} remove={toggle} />
    </>
  );
}

export default App;
