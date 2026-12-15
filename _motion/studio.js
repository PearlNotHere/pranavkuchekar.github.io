/* Studio: the two cursors still build the page (assets/live.js). This adds what a canvas
   in a design tool would have: a surface that gives under the pointer, light that follows
   it, and a bio that comes into focus as it is read. */
import { gsap, ScrollTrigger, $, $$, TOUCH, LITE, smoothScroll, pressable, island, layer } from "./core.js";
import "./studio.css";

export default function studio() {
  smoothScroll();
  pressable(".btn, .tb-btn, .sb-opt, .chip");

  if (!LITE) {
    const bg = $(".bg-live.studio");
    if (bg) import("./react-bits/DotGrid.jsx").then(({ default: DotGrid }) => {
      const host = layer("st-grid", bg);
      bg.classList.add("has-grid");
      return island(host, (h) => h(DotGrid, {
        dotSize: 2.4, gap: 26, baseColor: "#3d3d3d", activeColor: "#8fb0ff", proximity: 150, strength: 0.9,
        shockRadius: 260, shockStrength: 3.2, swell: 1.1, glow: 0.25, returnDuration: 0.9, dpr: 1.5,
      }));
    }).catch(() => bg.classList.remove("has-grid"));
  }

  // one light for a whole grid of cards: borders nearest the pointer catch it first
  if (!TOUCH) $$(".work-grid, .skills, .hero-meta").forEach((grid) => {
    const cells = grid.matches(".hero-meta") ? [grid] : [...grid.children];
    cells.forEach((c) => c.classList.add("st-lit"));
    let rects = null, x = 0, y = 0, queued = false;
    const paint = () => {
      queued = false;
      rects = cells.map((c) => c.getBoundingClientRect());
      cells.forEach((c, i) => { c.style.setProperty("--lx", Math.round(x - rects[i].left) + "px"); c.style.setProperty("--ly", Math.round(y - rects[i].top) + "px"); });
    };
    grid.addEventListener("pointermove", (e) => { x = e.clientX; y = e.clientY; if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
    grid.addEventListener("pointerenter", () => cells.forEach((c) => c.classList.add("lit")));
    grid.addEventListener("pointerleave", () => cells.forEach((c) => c.classList.remove("lit")));
  });

  // no pointer on a phone: the card crossing the middle of the screen catches the light instead
  if (TOUCH) {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("lit", e.isIntersecting)), { rootMargin: "-42% 0px -42% 0px" });
    $$(".work-grid > *, .skills > *, .hero-meta").forEach((c) => {
      c.classList.add("st-lit");
      c.style.setProperty("--lx", "50%");
      c.style.setProperty("--ly", "18%");
      io.observe(c);
    });
  }

  // the bio lights up word by word at reading pace, once the cursors have typed it
  const bio = $(".about-big");
  if (bio) {
    const focus = () => {
      const words = $$(".u", bio).filter((u) => !u.closest("em"));
      gsap.fromTo(words, { color: "#5c5c59" }, { color: "#f3f3f1", stagger: 0.5, duration: 1, ease: "none", scrollTrigger: { trigger: bio, start: "top 78%", end: "bottom 52%", scrub: 0.4 } });
    };
    if (bio.classList.contains("is-built")) focus();
    else {
      const mo = new MutationObserver(() => { if (bio.classList.contains("is-built")) { mo.disconnect(); focus(); } });
      mo.observe(bio, { attributes: true, attributeFilter: ["class"] });
    }
  }
  ScrollTrigger.refresh();
}
