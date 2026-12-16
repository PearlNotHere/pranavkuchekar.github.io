/* Brutalist: everything has mass. Things wind up, hit, squash and settle; shadows land
   a beat after the block that casts them; colour slabs carry the pictures in. */
import { gsap, SplitText, $, $$, TOUCH, LITE, smoothScroll, lenis, reveals, release, canSplit, isHeading, pressable, island, layer, clamp } from "./core.js";
import "./brutal.css";

const SLABS = ["#ffd23f", "#3bceac", "#ee4266", "#b892ff", "#4cc9f0"];
let slab = 0;

function heading(el, delay) {
  const split = new SplitText(el, { type: "lines,chars", mask: "lines", linesClass: "br-l" });
  const heavy = split.chars;
  gsap.timeline({ delay, onComplete: () => split.revert() })
    .fromTo(heavy, { yPercent: 125, scaleY: 1.7 }, { yPercent: 0, scaleY: 1.12, transformOrigin: "50% 100%", duration: 0.34, stagger: 0.02, ease: "power4.out" }, 0)
    .to(heavy, { scaleY: 0.86, scaleX: 1.04, duration: 0.09, stagger: 0.02, ease: "power2.in" }, 0.3)
    .to(heavy, { scaleY: 1, scaleX: 1, duration: 0.5, stagger: 0.02, ease: "elastic.out(1.1, 0.45)" }, 0.39);
}
function lines(el, delay) {
  const split = new SplitText(el, { type: "lines", mask: "lines", linesClass: "br-l" });
  gsap.fromTo(split.lines, { yPercent: 110 }, { yPercent: 0, duration: 0.42, stagger: 0.045, delay, ease: "expo.out", onComplete: () => split.revert() });
}

function enter(el, delay) {
  const kind = el.dataset.b;
  if (kind === "type") {
    if (isHeading(el)) return heading(el, delay);
    if (canSplit(el)) return lines(el, delay);
    return gsap.fromTo(el, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.3, delay, ease: "expo.out", onComplete: release(el) });
  }
  if (kind === "rule") return gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, transformOrigin: "0 50%", duration: 0.45, delay, ease: "back.out(2.4)", onComplete: release(el) });
  if (kind === "img") {
    if (el.tagName === "IMG" || el.closest(".card")) return gsap.fromTo(el, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.5, delay: delay + 0.08, ease: "expo.inOut", onComplete: release(el) });
    // a slab of colour runs across, and the picture is there when it leaves
    const s = document.createElement("i");
    s.className = "br-slab"; s.style.background = SLABS[slab++ % SLABS.length];
    el.appendChild(s);
    return gsap.timeline({ delay, onComplete: release(el, () => s.remove()) })
      .fromTo(el, { clipPath: "inset(-4% 104% -6% -4%)" }, { clipPath: "inset(-4% -6% -6% -4%)", duration: 0.36, ease: "power4.in" })
      .to(s, { xPercent: 102, duration: 0.46, ease: "power4.out" }, "+=0.06")
      .fromTo(el, { scaleX: 1.025, scaleY: 0.975 }, { scaleX: 1, scaleY: 1, duration: 0.7, ease: "elastic.out(1, 0.4)" }, "<");
  }
  // blocks: hang for a moment, drop, squash on impact, recover; the hard shadow follows through
  const big = el.offsetHeight > 120;
  const shadow = getComputedStyle(el).boxShadow;
  const tl = gsap.timeline({ delay, onComplete: release(el) });
  gsap.set(el, { transition: "none", transformOrigin: "50% 100%" });
  tl.fromTo(el, { y: big ? -54 : -26, rotation: big ? -1.6 : -4, opacity: 0 }, { y: big ? -60 : -30, opacity: 1, duration: 0.12, ease: "power1.out" })
    .to(el, { y: 0, rotation: 0, duration: 0.17, ease: "power3.in" })
    .to(el, { scaleY: big ? 0.965 : 0.84, scaleX: big ? 1.014 : 1.07, duration: 0.07, ease: "power2.out" })
    .to(el, { scaleY: 1, scaleX: 1, duration: 0.62, ease: "elastic.out(1.2, 0.42)" });
  if (shadow !== "none") tl.fromTo(el, { boxShadow: "0px 0px 0px 0px #000" }, { boxShadow: shadow, duration: 0.34, ease: "back.out(3)" }, 0.34);
}

/* the margin shapes have momentum: scrolling drags them, then they swing back */
function shapes() {
  const els = $$(".bg-live.brutal .shape");
  if (!els.length) return;
  // the idle float uses translate/rotate, so it adds to the scroll swing (transform) instead of fighting it
  els.forEach((e) => (e.style.animationName = "br-bob"));
  const s = els.map((_, i) => ({ y: 0, v: 0, r: 0, w: 0, k: 70 + i * 22, m: 0.8 + i * 0.35 }));
  let raf = 0, last = 0;
  const swing = (now) => {
    const t = Math.min(last ? now - last : 16, 34) / 1000, push = clamp(lenis.velocity, -90, 90);
    last = now;
    els.forEach((e, i) => {
      const o = s[i];
      o.v += (-o.k * o.y - 5.5 * o.v - push * 46 * o.m) * t; o.y += o.v * t;
      o.w += (-o.k * 0.8 * o.r - 4.5 * o.w + push * 22 * o.m * (i % 2 ? 1 : -1)) * t; o.r += o.w * t;
      if (Math.abs(o.v) + Math.abs(o.w) + Math.abs(push) < 0.05 && o.still) return;
      o.still = Math.abs(o.v) + Math.abs(o.w) < 0.05;
      const sq = clamp(Math.abs(o.v) / 2600, 0, 0.16);
      e.style.transform = `translateY(${o.y.toFixed(2)}px) rotate(${((i === 1 ? 12 : 0) + o.r).toFixed(2)}deg) scale(${(1 - sq * 0.7).toFixed(3)}, ${(1 + sq).toFixed(3)})`;
    });
    raf = s.every((o) => o.still) && Math.abs(push) < 0.05 ? 0 : requestAnimationFrame(swing);
    if (!raf) last = 0;
  };
  lenis.on("scroll", () => { if (!raf) raf = requestAnimationFrame(swing); }); // rests once they hang still
}

async function marquee() {
  const hero = document.getElementById("top");
  if (!hero) return;
  const host = layer("br-marquee", hero, "after");
  const { default: ScrollVelocity } = await import("./react-bits/ScrollVelocity.jsx");
  await island(host, (h) => h(ScrollVelocity, { texts: ["INTERACTION ✦ PRODUCT ✦ INDUSTRIAL ✦ SERVICE ✦ "], velocity: 70, numCopies: 5, skewWithVelocity: 6, className: "br-run" }));
}

/* the tool chips fall into their box and can be thrown around */
function toolbox() {
  const chips = $(".skill-wide .chips");
  if (!chips) return;
  const names = $$(".chip", chips).map((c) => c.textContent.trim().replace(/\s/g, "\u00a0"));
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    try {
      const { default: FallingText } = await import("./react-bits/FallingText.jsx");
      const host = layer("br-pit", chips, "after");
      await island(host, (h) => h(FallingText, {
        text: names.join(" "), variant: "tiles", trigger: "auto", gravity: 1.15, bounciness: 0.35, scatter: 0.7, stagger: 0.05,
        draggable: !TOUCH, cursorPush: 0.35, fontSize: "1.15rem", theme: "light",
      }));
      chips.classList.add("br-hidden"); // still read out by screen readers
    } catch (err) { $(".br-pit")?.remove(); }
  }, { rootMargin: "0px 0px -22% 0px" });
  io.observe(chips);
}

export default function brutal() {
  smoothScroll();
  pressable(".btn, .tb-btn, .sb-opt, .chip", { squash: "1.04 0.84" });
  marquee().catch(() => $(".br-marquee")?.remove());
  reveals({ step: 48, max: 700, enter });
  toolbox();
  if (!LITE) shapes();
}
