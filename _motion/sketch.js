/* Sketch: animated the way drawings are. Everything holds for two frames, outlines are
   drawn before they are filled, lines "boil" while you hold them, tape follows through. */
import { gsap, SplitText, $, $$, TOUCH, LITE, onTwos, smoothScroll, reveals, release, canSplit, isHeading, pressable, island, layer } from "./core.js";
import "./sketch.css";

const FRAMES = ".card, .case-media, .pslide, .portrait, .hero-meta";
const wob = (n) => (Math.random() - 0.5) * n;
const rough = () => {
  const P = [[wob(1.8), wob(1.8)], [100 + wob(1.8), wob(1.8)], [100 + wob(1.8), 100 + wob(1.8)], [wob(1.8), 100 + wob(1.8)]];
  const f = (v) => v.toFixed(1);
  let d = `M${f(P[0][0])} ${f(P[0][1])}`;
  for (let i = 1; i <= 4; i++) {
    const p = P[i % 4], q = P[i - 1];
    d += ` Q${f((p[0] + q[0]) / 2 + wob(1.8))} ${f((p[1] + q[1]) / 2 + wob(1.8))} ${f(p[0])} ${f(p[1])}`;
  }
  return d;
};
function outline(el) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "sk-line");
  svg.setAttribute("viewBox", "-2 -2 104 104");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<path pathLength="1" d="${rough()}"/><path pathLength="1" d="${rough()}"/>`;
  if (getComputedStyle(el).position === "static") el.style.position = "relative";
  el.appendChild(svg);
  return $$("path", svg);
}

function write(el, delay) {
  // handwriting: one line after another, and a longer line takes longer to write
  const split = new SplitText(el, { type: "lines", linesClass: "sk-l" });
  const tl = gsap.timeline({ delay, onComplete: () => split.revert() });
  const speed = isHeading(el) ? 620 : 1500;
  let at = 0;
  split.lines.forEach((line) => {
    const r = document.createRange(); r.selectNodeContents(line);
    const d = gsap.utils.clamp(0.22, 1.1, r.getBoundingClientRect().width / speed);
    tl.fromTo(line, { clipPath: "inset(-20% 100% -35% -2%)" }, { clipPath: "inset(-20% -4% -35% -2%)", duration: d, ease: onTwos("sine.inOut", d, isHeading(el) ? 24 : 20) }, at);
    at += d * (isHeading(el) ? 0.92 : 0.5);
  });
}

function enter(el, delay) {
  const kind = el.dataset.b;
  gsap.set(el, { transition: "none" });
  if (kind === "type") {
    if (canSplit(el)) return write(el, delay), gsap.set(el, { clearProps: "transition" });
    return gsap.fromTo(el, { clipPath: "inset(-20% 100% -30% 0)" }, { clipPath: "inset(-20% -4% -30% 0)", duration: 0.5, delay, ease: onTwos("sine.inOut", 0.5, 20), onComplete: release(el) });
  }
  if (kind === "rule") return gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, transformOrigin: "0 50%", duration: 0.5, delay, ease: onTwos("power2.out", 0.5), onComplete: release(el) });

  const big = el.matches(FRAMES);
  const tl = gsap.timeline({ delay, onComplete: release(el, () => el.classList.add("sk-in")) });
  if (big) {
    const lines = outline(el);
    tl.set(el, { opacity: 1 }, 0)
      .fromTo(lines, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.85, stagger: 0.14, ease: onTwos("power1.inOut", 0.85, 16) }, 0);
  }
  if (kind === "img") {
    // photo: pencil greys first, colour washed in after
    if (el.tagName === "IMG") tl.from(el, { opacity: 0, duration: 0.5, ease: onTwos("power1.out", 0.5) }, 0);
    else tl.fromTo(el, { filter: "grayscale(1) contrast(1.7) brightness(1.5)", opacity: 0 }, { opacity: 1, duration: 0.3, ease: "steps(3)" }, 0.1)
      .to(el, { filter: "grayscale(0) contrast(1) brightness(1)", duration: 0.9, ease: onTwos("power1.inOut", 0.9, 10) }, 0.4);
    return;
  }
  // paper: placed a touch crooked and high, overshoots straight, then rests
  tl.from(el, { y: big ? 34 : 14, rotation: wob(big ? 7 : 5), scale: big ? 0.96 : 0.9, duration: 0.62, ease: onTwos("back.out(2.2)", 0.62, 14) }, 0)
    .from(el, { opacity: 0, duration: 0.16, ease: "steps(2)" }, 0);
}

/* line boil: redraw the outline a few times a second while it is held */
function boil() {
  let on = null, timer = 0;
  const stop = () => { clearInterval(timer); on = null; };
  addEventListener("pointerover", (e) => {
    const card = e.target.closest && e.target.closest(".sk-in");
    if (card === on) return;
    stop();
    if (!card) return;
    const paths = $$(":scope > .sk-line path", card);
    if (!paths.length) return;
    on = card;
    timer = setInterval(() => paths.forEach((p) => p.setAttribute("d", rough())), 130);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", stop);
  // a finger lets go without leaving the card
  if (TOUCH) ["pointerup", "pointercancel"].forEach((t) => addEventListener(t, stop, { passive: true }));
}

const svgUrl = (s) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s);
const STAR = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" viewBox="0 0 180 180"><path id="s" d="M90 14 L111 62 L164 67 L124 102 L136 154 L90 127 L44 154 L56 102 L16 67 L69 62 Z" fill="#fff" stroke="#fff" stroke-width="22" stroke-linejoin="round"/><path d="M90 14 L111 62 L164 67 L124 102 L136 154 L90 127 L44 154 L56 102 L16 67 L69 62 Z" fill="#ffd93b" stroke="#2b2b2b" stroke-width="5" stroke-linejoin="round"/><path d="M76 80v11M103 79v11" stroke="#2b2b2b" stroke-width="7" stroke-linecap="round"/><path d="M73 104c9 11 25 11 34-1" fill="none" stroke="#2b2b2b" stroke-width="5.5" stroke-linecap="round"/></svg>`);

async function sticker() {
  const hero = $(".hero"), portrait = $(".hero .portrait");
  if (!portrait) return;
  const { default: StickerPeel } = await import("./react-bits/StickerPeel.jsx");
  const host = layer("sk-sticker", hero);
  // starts half over the corner of the portrait; it can be peeled and dragged anywhere in the hero
  // on a phone the portrait touches the margin, so a smaller sticker sits just inside its right corner
  const small = innerWidth <= 900, size = small ? 78 : 112;
  const x = portrait.offsetLeft + (small ? portrait.offsetWidth - 30 : 6) - hero.clientWidth / 2, y = portrait.offsetTop + 8 - hero.clientHeight / 2;
  await island(host, (h) => h(StickerPeel, { imageSrc: STAR, width: size, rotate: -14, peelDirection: 215, backColor: "#f4efe2", finish: "matte", shadowIntensity: 0.35, lightingIntensity: 0.25, initialPosition: { x, y } }));
}
async function sparks() {
  const { default: ClickSpark } = await import("./react-bits/ClickSpark.jsx");
  const { createRef } = await import("react");
  const host = layer("sk-sparks"), ref = createRef();
  await island(host, (h) => h(ClickSpark, { ref, sparkColor: "#2b2b2b", sparkCount: 7, sparkRadius: 26, sparkSize: 11, sparkWidth: 2.2, duration: 380 }));
  addEventListener("pointerdown", (e) => { if (!e.button && ref.current) ref.current.spark(e.clientX, e.clientY); }, { passive: true });
}

/* the margin doodles keep their CSS keyframes, but are turned like pages of a flip book:
   15 drawings a second instead of repainting on every screen refresh */
function doodles() {
  const list = $$(".bg-live.sketch svg, .bg-live.sketch path").flatMap((el) => el.getAnimations());
  if (!list.length) return;
  list.forEach((a) => a.pause());
  let last = performance.now();
  setInterval(() => {
    const now = performance.now(), dt = now - last;
    last = now;
    if (!document.hidden) list.forEach((a) => { a.currentTime += dt; });
  }, 66);
}

export default function sketch() {
  smoothScroll();
  pressable(".btn, .tb-btn, .sb-opt, .chip", { squash: "1.06 0.9" });
  reveals({ step: 85, enter });
  boil();
  doodles();
  if (!LITE) { sticker().catch(() => {}); sparks().catch(() => {}); }
}
