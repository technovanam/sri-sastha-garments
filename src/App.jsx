import React, { useState, useEffect, useRef } from "react";
import { CONFIG, BRANDS, PRODUCTS, CATS } from "./data.js";
import { Garment, topColor, swatchBg } from "./components/Garment.jsx";
import { Scene, Shot } from "./components/Scene.jsx";
import { Worn, wornSrc } from "./components/Worn.jsx";
import { Film, walkSrc } from "./components/Walker.jsx";
import { FitText } from "./components/FitText.jsx";
import { Intro, wantsIntro } from "./components/Intro.jsx";
import { Ramp } from "./components/Ramp.jsx";
import { MadeStory } from "./components/MadeStory.jsx";
import { Rail, hangSrc } from "./components/Rail.jsx";
import { BrandWall } from "./components/BrandWall.jsx";
import { Factory } from "./components/Factory.jsx";
import { StitchLogo } from "./components/StitchLogo.jsx";
import { MixStory } from "./components/MixStory.jsx";
import { PAPERS, paperOf } from "./theme.js";
import { reduceMotion, useScrub, startPointerFx, changePage, picked } from "./motion.js";
import logo from "./assets/logo.png";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, Check, Plus, Minus, X, Trash2, Phone, Mail, MapPin, MessageCircle, ShoppingBag, BadgeCheck, Store, Rotate3d } from "lucide-react";

/* ================================================================
   Sri Sastha Garments — bold colour UI
   One strong colour per style (src/theme.js), dark ink text, very large type.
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

const catLabel = (c) => (c === "boys" ? "Boys" : "Ladies");
const sizeRange = (p) => p.sizes[0] + "–" + p.sizes[p.sizes.length - 1];
const telHref = (n) => "tel:" + n.replace(/\s/g, "");
const waLink = (text) => "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(text);

/* Lenis smooth scroll — one shared instance, with native fallbacks when it isn't running. */
let lenis = null;
const scrollToTop = (immediate = true) => (lenis ? lenis.scrollTo(0, { immediate, force: true }) : window.scrollTo({ top: 0, behavior: immediate ? "auto" : "smooth" }));
const glideTo = (y) => (lenis ? lenis.scrollTo(y) : window.scrollTo({ top: y, behavior: reduceMotion() ? "auto" : "smooth" }));
const lockScroll = (on) => { if (lenis) (on ? lenis.stop() : lenis.start()); document.body.style.overflow = on ? "hidden" : ""; };

/* ---------------- Motion helpers ---------------- */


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




/* Text whose words rise one after another when it comes into view. */
function Words({ text, className = "" }) {
  const ref = useRef(null), [on, setOn] = useState(reduceMotion());
  useEffect(() => {
    if (on) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(ref.current); return () => io.disconnect();
  }, []);
  return <p ref={ref} className={"words " + className + (on ? " is-on" : "")}>{text.split(" ").map((w, i) => <React.Fragment key={i}><span><i style={{ "--i": i }}>{w}</i></span>{" "}</React.Fragment>)}</p>;
}

function Arrow() {
  return <ArrowRight className="arrow" strokeWidth={2} aria-hidden="true" />;
}


/* Fabric close-ups: src/assets/fabric/<key>.webp */
const fabricFiles = import.meta.glob("./assets/fabric/*.webp", { eager: true, import: "default" });
function Fabric({ k, className = "" }) {
  return <img className={"fab-pic " + className} src={fabricFiles[`./assets/fabric/${k}.webp`]} alt="" loading="lazy" decoding="async" draggable="false" />;
}

/* Pictures on the cards: src/assets/cards/<name>.webp, background removed. */
const cardFiles = import.meta.glob("./assets/cards/*.webp", { eager: true, import: "default" });
function Pic({ k }) {
  return <img className="card-pic" src={cardFiles[`./assets/cards/${k}.webp`]} alt="" loading="lazy" decoding="async" draggable="false" />;
}

/* A full-screen section in one colour. */
function Panel({ paper = "#fff", className = "", children }) {
  return <section className={"panel " + className} style={{ "--paper": paper }}><div className="wrap panel-in">{children}</div></section>;
}

function Btn({ href, children, variant = "red", external, onClick, block }) {
  const cls = "btn btn-" + variant + (block ? " btn-block" : "");
  if (onClick) return <button className={cls} onClick={onClick}>{children}</button>;
  return <a className={cls} href={href} target={external ? "_blank" : undefined} rel={external ? "noopener" : undefined}>{children}</a>;
}

/* ---------------- Chrome ---------------- */

const NAV = [["", "Home"], ["shop", "Collection"], ["about", "About us"], ["wholesale", "Wholesale"], ["contact", "Contact"]];


function Header({ route, count, onOpen }) {
  const [menu, setMenu] = useState(false);
  const [state, setState] = useState({ solid: false, hidden: false });
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setState({ solid: y > 40, hidden: y > 300 && y > last + 2 });
      last = y;
    };
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setMenu(false); }, [route]);
  useEffect(() => { lockScroll(menu); }, [menu]);
  return (
    <>
      <header className={"header" + (state.solid ? " is-solid" : "") + (state.hidden && !menu ? " is-hidden" : "") + (menu ? " menu-open" : "")}>
        <div className="header-inner">
          <a href="#/" className="logo" aria-label={CONFIG.name + " home"}>
            <span className="logo-mark" key={route}><img className="logo-img" src={logo} alt="" /></span>
            <span className="logo-text">Sri Sastha<small>Garments · Tiruppur</small></span>
          </a>
          <nav className="nav" aria-label="Main">
            {NAV.map(([k, l]) => <a key={k} href={"#/" + k} className={route === k || (k === "shop" && route === "product") ? "is-on" : ""}>{l}</a>)}
          </nav>
          <div className="header-right">
            <button className="enq-btn" onClick={onOpen}><ShoppingBag size={17} strokeWidth={2.2} aria-hidden="true" />Enquiry<span className="enq-count">{count}</span></button>
            <button className="menu-btn" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Menu"><span /><span /></button>
          </div>
        </div>
      </header>
      <div className={"overlay-menu" + (menu ? " is-open" : "")} aria-hidden={!menu} data-lenis-prevent>
        <nav>
          {NAV.map(([k, l], i) => (
            <a key={k} href={"#/" + k} style={{ transitionDelay: menu ? 0.1 + i * 0.05 + "s" : "0s" }}>{l}</a>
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
      <div className="wrap foot-inner">
        <div className="foot-top">
          <div className="foot-intro">
            <img className="foot-logo" src={logo} alt={CONFIG.name + " logo"} />
            <h2>Let's stock your shelves.</h2>
            <p>Wholesale boys' and ladies' wear, made in our own unit in Tiruppur and sold by the dozen.</p>
          </div>
          
            <a className="btn btn-wa foot-wa" href={waLink("Hello Sri Sastha Garments, please share your catalogue and wholesale rates.")} target="_blank" rel="noopener">
              <MessageCircle size={20} aria-hidden="true" />Chat on WhatsApp
            </a>
          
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
            {[["#/shop/boys", "Boys"], ["#/shop/ladies", "Ladies"], ["#/about", "About us"], ["#/wholesale", "Wholesale terms"]].map(([h, l]) => (
              <a key={h} href={h} className="foot-link">{l}<ArrowUpRight size={14} aria-hidden="true" /></a>
            ))}
          </div>
          <div className="foot-card">
            <h4><BadgeCheck size={16} aria-hidden="true" />Registered</h4>
            <span className="gst">GSTIN {CONFIG.gst}</span>
            <span>Manufacturer and wholesaler</span>
          </div>
        </div>
        <FitText text="Sri Sastha" className="foot-name" max={0.2} />
        <div className="foot-bottom">
          <span>© {new Date().getFullYear()} {CONFIG.name}</span>
          <span>Wholesale only · Retail orders not accepted</span>
          <span>Model and product pictures are AI-made</span>
          <button className="to-top" onClick={() => scrollToTop(false)}>Back to top<ArrowUp size={16} aria-hidden="true" /></button>
        </div>
        <p className="foot-by">Designed and maintained by <strong>Techno Vanam</strong></p>
      </div>
    </footer>
  );
}

function PageHero({ title, intro, crumb, children, worn, paper = PAPERS[0] }) {
  const ref = useRef(null);
  useScrub(ref, (_, r) => ref.current.style.setProperty("--gone", Math.min(1, Math.max(0, -r.top / r.height)).toFixed(3)));
  return (
    <section ref={ref} className={"page-hero" + (worn ? " has-worn" : "")} style={{ "--paper": paper }}>
      <div className="wrap ph-inner">
        <nav className="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span>/</span><span>{crumb || title.replace("\n", " ")}</span></nav>
        <Lines text={title} className="ph-title play" />
        {intro && <p className="ph-intro rise-in">{intro}</p>}
        {children}
      </div>
      {worn && <div className="ph-worn"><div data-depth="14"><Worn key={worn.join("-")} id={worn[0]} c={worn[1]} eager>{(worn[1] === 0 || worn[1] === "walk") && <Film id={worn[0]} />}</Worn></div></div>}
    </section>
  );
}

function ProductCard({ p, inList, onToggle }) {
  const [c, setC] = useState(picked[p.id] || 0);
  const pick = (i) => { picked[p.id] = i; setC(i); };
  const [over, setOver] = useState(false), film = c === 0 && walkSrc(p.id);
  return (
    <article className="card" data-spin onPointerEnter={(e) => { if (e.pointerType === "mouse") setOver(true); }} onPointerLeave={() => setOver(false)}>
      <a className="card-img" data-tilt href={"#/product/" + p.id} aria-label={p.name} style={{ "--paper": paperOf(p) }}>
        <span className="card-back" />
        {wornSrc(p.id, c) ? <Worn id={p.id} c={c} className="card-worn" data-vt={p.id}>{film ? <Film id={p.id} on={over} /> : c === 0 && wornSrc(p.id, "walk") && <img className="card-walk" src={wornSrc(p.id, "walk")} alt="" loading="lazy" decoding="async" draggable="false" />}</Worn> : hangSrc(p.id, c) ? <span className="card-hang"><img key={c} src={hangSrc(p.id, c)} alt="" loading="lazy" decoding="async" draggable="false" /></span> : <Shot type={p.type} color={p.colors[c]} />}
      </a>
      <div className="card-info">
        <h3><a href={"#/product/" + p.id}>{p.name}</a></h3>
        <p className="card-meta">{catLabel(p.cat)} · Sizes {sizeRange(p)} · Min. {p.moq}</p>
        <div className="card-foot">
          <div className="swatches">
            {p.colors.map((col, i) => <button key={col} className={"swatch" + (i === c ? " is-on" : "")} style={{ background: swatchBg(col) }} onClick={() => pick(i)} aria-label={"Colour " + (i + 1)} aria-pressed={i === c} />)}
          </div>
          <button className={"quick" + (inList ? " is-on" : "")} onClick={() => onToggle(p.id)} aria-label={(inList ? "Remove " : "Add ") + p.name}>
            {inList ? <><Check size={15} strokeWidth={2.6} aria-hidden="true" />Added</> : <><Plus size={15} strokeWidth={2.6} aria-hidden="true" />Enquire</>}
          </button>
        </div>
      </div>
    </article>
  );
}

/* ---------------- Home ---------------- */

const PROCESS = [
  ["Fabric selection", "Rolls are checked for shade, weight and shrinkage before they're used."],
  ["Cutting", "Patterns graded for every size, cut in layers so each piece in a dozen matches."],
  ["Stitching", "Flatlock and overlock seams that are strong outside and soft against the skin."],
  ["Quality check", "Every piece checked for threads, measurements, print and stitching."],
  ["Ironing and packing", "Pressed, tagged, poly-bagged and bundled per dozen by style and size."],
  ["Dispatch", "Sent through the transport or courier you choose, with a GST invoice."],
];

const STEP_PAPERS = [PAPERS[0], PAPERS[1], PAPERS[4], PAPERS[5], PAPERS[3], PAPERS[2]];

/* Boys and Ladies: two full screens, the second slides over the first. */
function Ranges() {
  const ref = useRef(null);
  useScrub(ref, (p) => ref.current.style.setProperty("--p", p.toFixed(3)));
  return (
    <section className="ranges" ref={ref}>
      {[
        { k: "boys", t: "Boys", list: ["Pant sets", "3/4 sets", "Pants", "3/4", "Bermudas"], a: [2, 0], b: [1, 2], paper: PAPERS[1] },
        { k: "ladies", t: "Ladies", list: ["Pant sets", "Pants", "Tops"], a: [6, 2], b: [8, 0], paper: PAPERS[4] },
      ].map((r) => (
        <a key={r.k} href={"#/shop/" + r.k} className={"range r-" + r.k} style={{ background: r.paper }}>
          <div className="wrap range-in">
            <h2><span className="sr">{r.t}</span><FitText text={r.t} max={0.92} /></h2>
            <div className="range-people" data-depth="10"><Worn id={r.b[0]} c={r.b[1]} className="rp-back" /><Worn id={r.a[0]} c={r.a[1]} className="rp-front" /></div>
            <div className="range-copy">
              <ul>{r.list.map((l) => <li key={l}>{l}</li>)}</ul>
              <span className="btn btn-ink">See {PRODUCTS.filter((p) => p.cat === r.k).length} styles <Arrow /></span>
            </div>
          </div>
        </a>
      ))}
    </section>
  );
}

function Home({ list, toggle }) {
  return (
    <>
      <Ramp list={list} toggle={toggle}>
        <h1 className="rise-in">Woven in Tiruppur. <br />Worn across India.</h1>
        <p className="ramp-lead rise-in">Boys' and ladies' wear from our own unit, sold by the dozen with GST billing.</p>
        <div className="ramp-actions rise-in">
          <Btn href="#/shop" variant="ink">Explore the collection <Arrow /></Btn>
          <Btn variant="line" href={waLink("Hello Sri Sastha Garments, please share your catalogue and wholesale rates.")} external><MessageCircle size={18} aria-hidden="true" /> Get rates on WhatsApp</Btn>
        </div>
      </Ramp>
      {/* The order tells one story: who it is for, the styles, the colours, the cloth, how it is made, the label. */}
      <Ranges />
      <Rail list={list} toggle={toggle} />
      <MixStory scrollTo={glideTo} />
      <section className="fabrics-home">
        <div className="wrap brands-head">
          <h2>Feel the difference.</h2>
          <a className="text-link" href="#/about">More about our fabrics <Arrow /></a>
        </div>
        <div className="fab-strips">
          {FABRICS.map((f) => <a key={f.key} href="#/about" className="fab-strip"><Fabric k={f.key} /><span><strong>{f.name}</strong><small>{f.feel}</small></span></a>)}
        </div>
      </section>
      <MadeStory />
      <BrandWall link={<a className="text-link" href="#/about">About us <Arrow /></a>} />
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
      <PageHero title={cat === "all" ? "The\ncollection" : catLabel(cat) + "\nrange"} crumb="Collection" paper={cat === "ladies" ? PAPERS[4] : cat === "boys" ? PAPERS[1] : PAPERS[0]} worn={cat === "ladies" ? [6, 2] : cat === "boys" ? [2, 0] : [6, 0]} intro="All items are available. Every style comes in assorted sizes per dozen. Tap Enquire on what you want, then send one list for rates." />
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
          <div className="empty"><p>No styles match these filters. We make more than what's listed, so ask us on WhatsApp.</p><Btn onClick={reset} variant="ink">Clear filters</Btn></div>
        )}
      </section>
    </>
  );
}

/* ---------------- Product ---------------- */

function Product({ id, list, toggle, qty, setQty }) {
  const p = PRODUCTS.find((x) => String(x.id) === id);
  const [c, setC] = useState(picked[id] || 0);
  const [tab, setTab] = useState("details");
  const [hint, setHint] = useState(true);
  const view = useRef(null);
  const [still, setStill] = useState(p && (wornSrc(p.id, c) ? "model" : hangSrc(p.id, c) ? "hang" : null)); // "model", "hang", "photo", or null for the 3D view
  const paint = (i) => { picked[p.id] = i; setC(i); setStill(!still ? null : still !== "hang" && wornSrc(p.id, i) ? "model" : hangSrc(p.id, i) ? "hang" : null); view.current?.color(p.colors[i]); };
  if (!p) return <PageHero title={"Style not\nfound"} intro="This style may have been removed."><div className="ph-actions"><Btn href="#/shop">Go to the collection</Btn></div></PageHero>;
  const related = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id);
  const inList = list.includes(p.id);
  const worn = still === "model" && wornSrc(p.id, c), photo = still === "photo" && p.photo, hang = still === "hang" && hangSrc(p.id, c);
  const n = qty[p.id] || parseInt(p.moq);
  return (
    <>
      <section className="pdp" style={{ "--paper": paperOf(p) }}>
        <FitText text={p.name} className="pdp-ghost" max={0.5} />
        <div className="wrap pdp-grid">
          <div className="pdp-stage">
            <nav className="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span>/</span><a href={"#/shop/" + p.cat}>{catLabel(p.cat)}</a><span>/</span><span>{p.name}</span></nav>
            <div className="pdp-visual">
              <Scene key={p.id} name="viewer" apiRef={view} options={{ type: p.type, color: p.colors[c], onInteract: () => setHint(false) }} label={p.name + " in 3D. Drag to turn it."} fallback={<Garment type={p.type} color={p.colors[c]} className="pdp-g" />} />
              {worn && <div className="pdp-photo"><Worn id={p.id} c={c} eager data-vt={p.id} alt={p.name + " worn by a model"} /></div>}
              {hang && <img key={c} className="pdp-photo pdp-hang" src={hang} alt={p.name + " on a hanger"} />}
              {photo && <img className="pdp-photo" src={p.photo} alt={p.name + ", product photo"} />}
              <span className={"drag-hint" + (hint && !photo && !worn && !hang ? "" : " is-off")}><Rotate3d size={18} aria-hidden="true" />Drag to turn</span>
              <div className="view-bar">
                <div className="seg">{wornSrc(p.id, c) && <button className={worn ? "is-on" : ""} aria-pressed={!!worn} onClick={() => setStill("model")}>On model</button>}{hangSrc(p.id, c) && <button className={hang ? "is-on" : ""} aria-pressed={!!hang} onClick={() => setStill("hang")}>Hanger</button>}{[["front", "Front"], ["side", "Side"], ["back", "Back"], ["fabric", "Fabric"]].map(([k, l]) => <button key={k} onClick={() => { setStill(null); view.current?.view(k); }}>{l}</button>)}{p.photo && <button className={photo ? "is-on" : ""} aria-pressed={!!photo} onClick={() => setStill("photo")}>Photo</button>}</div>
                {!worn && !photo && !hang && <div className="seg"><button onClick={() => view.current?.zoom(1 / 1.35)} aria-label="Zoom out"><Minus size={17} /></button><button onClick={() => view.current?.zoom(1.35)} aria-label="Zoom in"><Plus size={17} /></button></div>}
              </div>
            </div>
            <p className="viewer-note">{worn ? "AI-made model picture. The actual piece may differ slightly." : hang ? "AI-made product picture. The actual piece may differ slightly." : photo ? "Product photo." : "3D illustration."} Ask us on WhatsApp for photos of the actual stock.</p>
          </div>
          <div className="pdp-panel">
            <span className="stock"><i />In stock</span>
            <Lines text={p.name} as="h1" className="pdp-title play" />
            <p className="pdp-desc">{p.desc}</p>
            <div className="pdp-meta"><span>{catLabel(p.cat)}</span><span>Sizes {sizeRange(p)}</span><span>Min. {p.moq}</span></div>
            <div className="pdp-pair">
            <div className="pdp-block">
              <h4>Colour</h4>
              <div className="swatches lg">{p.colors.map((col, i) => <button key={col} className={"swatch" + (i === c ? " is-on" : "")} style={{ background: swatchBg(col) }} onClick={() => paint(i)} aria-label={"Colour " + (i + 1)} aria-pressed={i === c} />)}</div>
            </div>
            <div className="pdp-block">
              <h4>Quantity in dozens</h4>
              <div className="stepper">
                <button onClick={() => setQty(p.id, Math.max(1, n - 1))} aria-label="Fewer"><Minus size={16} strokeWidth={2.5} /></button>
                <span>{n}</span>
                <button onClick={() => setQty(p.id, n + 1)} aria-label="More"><Plus size={16} strokeWidth={2.5} /></button>
              </div>
            </div>
            </div>
            <div className="pdp-actions">
              <Btn onClick={() => toggle(p.id)} block variant={inList ? "line" : "red"}>{inList ? <><Check size={18} strokeWidth={2.6} aria-hidden="true" /> In your enquiry list</> : <><Plus size={18} strokeWidth={2.6} aria-hidden="true" /> Add to enquiry list</>}</Btn>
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
        <Panel className="related">
          <div className="sec-head" data-reveal><div><h2>You may also stock</h2></div><a className="text-link" href={"#/shop/" + p.cat}>View all <Arrow /></a></div>
          <div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} inList={list.includes(r.id)} onToggle={toggle} />)}</div>
        </Panel>
      )}
    </>
  );
}

/* ---------------- About us: story, factory, fabrics, values ---------------- */

function About() {
  return (
    <>
      <PageHero title={"Our\nstory"} crumb="About us" paper={PAPERS[2]} worn={[7, 0]} intro="A family-run garment business in Tiruppur, making good everyday clothing at a fair price." />
      <Panel paper={PAPERS[3]} className="story-panel"><div className="story">
        <StitchLogo alt={CONFIG.name + " logo"} />
        <div className="story-copy" data-story>
          <Words className="story-lead" text="Sri Sastha Garments is a manufacturer and wholesaler in Tiruppur. We make boys' pant sets, 3/4 sets and bermudas, and ladies' pant sets, pants and tops." />
          <p>We sell under our own brands:</p>
          <ul className="story-labels">{BRANDS.map((b, i) => <li key={b.name} style={{ "--i": i }}>{b.name}</li>)}</ul>
          <p>Every piece is made in our own unit, we know our retailers by name, and we keep our rates close to the cost of making the garment.</p>
          {/* Replace this text with your own story: when you started, who founded the business, and what makes your work different. */}
        </div>
      </div></Panel>
      <Factory steps={PROCESS} papers={STEP_PAPERS} onJump={glideTo} />
      <section className="fabric-wall">
        {FABRICS.map((f) => (
          <article key={f.key} className="fabric-tile">
            <Fabric k={f.key} />
            <div className="fabric-info"><h3>{f.name}</h3><p>{f.feel}</p><span className="fi-use">Used for: {f.use}</span></div>
          </article>
        ))}
      </section>
      <Panel paper={PAPERS[2]}><div className="values">
        {[["Comfort first", "Clothes people can work, play and rest in. We pick fabrics that feel soft and breathe."], ["Honest pricing", "Fair rates, clear terms and GST billing on every order."], ["Consistency", "The hundredth dozen should match the first: same patterns, shades and sizes."], ["Long relationships", "Most of our buyers reorder every season. We'd like you to be one of them."]].map(([t, d], i) => (
          <div key={t} className="value" data-reveal style={{ transitionDelay: i * 0.08 + "s" }}><Pic k={["soft", "price", "same", "bond"][i]} /><div><h3>{t}</h3><p>{d}</p></div></div>
        ))}
      </div></Panel>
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
      <PageHero title={"Buying\nwholesale"} paper={PAPERS[0]} worn={[5, "walk"]} crumb="Wholesale" intro="Everything you need to know about buying direct from the manufacturer." />
      <Panel paper={"#fff"}><div className="terms">
        {[["Minimum order", "From 1 dozen per style"], ["Size mix", "Assorted within each dozen"], ["Billing", "GST invoice on every order"], ["Dispatch", "Transport or courier, all India"]].map(([t, d], i) => (
          <div key={t} className="term" data-reveal style={{ transitionDelay: i * 0.08 + "s" }}><span>{t}</span><Pic k={["dozen", "sizes", "bill", "truck"][i]} /><strong>{d}</strong></div>
        ))}
      </div></Panel>
      <Panel paper={PAPERS[2]}>
          <div className="sec-head" data-reveal><div><h2>What we can make for you</h2></div></div>
          <div className="cap-grid">
            {[["Ready stock", "Our regular styles in assorted sizes, ready for quick dispatch."], ["Made to order", "Choose a style, fabric and colour mix, made for your order."], ["Your own label", "For bulk orders we stitch your shop's label and tags, or supply under our brands."], ["Repeat supply", "Steady supply for shops that reorder every season."]].map(([t, d], i) => (
              <div key={t} className="cap" data-reveal style={{ transitionDelay: i * 0.08 + "s" }}><div className="cap-pic"><Pic k={["stock", "custom", "label", "repeat"][i]} /></div><h3>{t}</h3><p>{d}</p></div>
            ))}
          </div>
      </Panel>
      <Panel paper={PAPERS[4]}>
        <div className="sec-head" data-reveal><div><h2>Four steps to your shelf</h2></div></div>
        <ol className="steps">
          {[["Choose styles", "Browse the collection and tap Enquire on the styles you want."], ["Get rates", "Send your list on WhatsApp. We reply with rates, sizes and colours."], ["Confirm and pay", "Confirm quantities and we send the GST invoice."], ["Receive your goods", "Packed per dozen by style and size, sent the way you choose."]].map(([t, d], i) => (
            <li key={t} data-reveal style={{ transitionDelay: i * 0.1 + "s" }}><div className="step-pic"><Pic k={["choose", "rates", "pay", "receive"][i]} /><span className="step-num">{i + 1}</span></div><h3>{t}</h3><p>{d}</p></li>
          ))}
        </ol>
      </Panel>
      <Panel paper={"#fff"}><div className="faq-wrap">
        <div data-reveal><h2>Asked by our buyers</h2></div>
        <div className="faqs">{faqs.map(([q, a]) => <Faq key={q} q={q} a={a} />)}</div>
      </div></Panel>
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
      <PageHero title={"Let's\ntalk"} paper={PAPERS[4]} worn={[8, "walk"]} crumb="Contact" intro="Call, message or visit our unit in Tiruppur." />
      <Panel paper={"#fff"}><div className="contact">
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
            <label className="full"><span>Message</span><textarea rows="4" value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} placeholder="Styles, quantities, sizes you need" /></label>
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <Btn onClick={send} variant="ink"><MessageCircle size={18} aria-hidden="true" /> Send on WhatsApp</Btn>
        </div>
      </div></Panel>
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
          <div className="drawer-empty"><p>Your list is empty. Tap Enquire on any style to add it.</p><Btn variant="ink" onClick={() => { onClose(); window.location.hash = "/shop"; }}>Browse the collection</Btn></div>
        ) : (
          <ul className="enq-items">
            {items.map((p) => {
              const n = qty[p.id] || parseInt(p.moq);
              return (
                <li key={p.id}>
                  <div className="enq-thumb" style={{ "--tint": topColor(p.colors[0]) }}><Shot type={p.type} color={p.colors[0]} /></div>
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

if (wantsIntro) document.documentElement.classList.add("has-intro");
// Links to pages that were merged still open the right place.
const MOVED = { brands: "", fabrics: "about", manufacturing: "about", story: "about" };
const readRoute = () => { const r = window.location.hash.replace(/^#\/?/, "").split("/"); return r[0] in MOVED ? [MOVED[r[0]]] : r; };

function App() {
  const [route, setRoute] = useState(readRoute);
  const [list, setList] = useState([]);
  const [qty, setQtyState] = useState({});
  const [drawer, setDrawer] = useState(false);
  const [page, param] = route;

  // Page changes. Links open the new page at the top; Back returns to where the visitor was.
  useEffect(() => {
    let now = readRoute(), linked = false, tap = { x: window.innerWidth / 2, y: window.innerHeight / 2 }, y = 0;
    const spots = {};
    const press = (e) => { if (e.clientX || e.clientY) tap = { x: e.clientX, y: e.clientY }; if (e.target.closest?.('a[href^="#/"]')) linked = true; };
    const mark = () => { y = window.scrollY; };
    const on = () => {
      const next = readRoute(), key = next.join("/"), back = !linked; spots[now.join("/")] = y; linked = false;
      changePage({ from: now, to: next, tap, apply: () => { setRoute(next); const to = back ? spots[key] || 0 : 0; lenis ? (lenis.resize(), lenis.scrollTo(to, { immediate: true, force: true })) : window.scrollTo(0, to); } });
      now = next;
    };
    document.addEventListener("click", press, true); window.addEventListener("scroll", mark, { passive: true }); window.addEventListener("hashchange", on);
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    return () => { document.removeEventListener("click", press, true); window.removeEventListener("scroll", mark); window.removeEventListener("hashchange", on); };
  }, []);
  useEffect(() => startPointerFx(), []);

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
    case "about": view = <About />; break;
    case "wholesale": view = <Wholesale />; break;
    case "contact": view = <Contact />; break;
    default: view = <Home {...shared} />;
  }

  return (
    <>
      <Intro logo={logo} />
      <Header route={page} count={list.length} onOpen={() => setDrawer(true)} />
      <main key={page + (param || "")} className="page">{view}</main>
      <Footer />
      <button className={"fab" + (list.length > 0 && !drawer ? " show" : "")} onClick={() => setDrawer(true)}>View enquiry<span>{list.length}</span></button>
      <EnquiryDrawer open={drawer} onClose={() => setDrawer(false)} list={list} qty={qty} setQty={setQty} remove={toggle} />
    </>
  );
}

export default App;
