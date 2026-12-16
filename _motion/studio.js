/* Studio: the two cursors still build the page (assets/live.js). This adds what a canvas
   in a design tool would have: a surface that gives under the pointer, light that follows
   it, and a bio that comes into focus as it is read. */
import { smoothScroll } from "./scroll.js";
import { $, $$, TOUCH, LITE, clamp, pressable, layer } from "./util.js";
import "./studio.css";

export default function studio() {
  smoothScroll();
  pressable(".btn, .tb-btn, .sb-opt, .chip");

  if (!LITE) {
    const bg = $(".bg-live.studio");
    if (bg) import("./dotgrid.js").then(({ default: dotGrid }) => {
      const canvas = document.createElement("canvas");
      layer("st-grid", bg).append(canvas);
      if (dotGrid(canvas, {
        dotSize: 2.4, gap: 26, baseColor: "#3d3d3d", activeColor: "#8fb0ff", proximity: 150, strength: 0.9,
        shockRadius: 260, shockStrength: 3.2, swell: 1.1, glow: 0.25, returnDuration: 0.9, dpr: 1.5,
      })) bg.classList.add("has-grid");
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
      const FROM = [92, 92, 89], TO = [243, 243, 241], span = 0.5 * (words.length - 1) + 1;
      const seen = [];
      let now = -1, last = 0, raf = 0;
      const step = (t) => {
        const r = bio.getBoundingClientRect(), H = innerHeight;
        const goal = clamp((0.78 * H - r.top) / (0.26 * H + r.height), 0, 1);
        const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
        last = t;
        now = now < 0 ? goal : now + (goal - now) * (1 - Math.exp(-dt / 0.12));
        if (Math.abs(goal - now) < 0.001) now = goal;
        words.forEach((w, i) => {
          const k = Math.round(clamp(now * span - i * 0.5, 0, 1) * 50) / 50;
          if (seen[i] === k) return;
          seen[i] = k;
          w.style.color = `rgb(${FROM.map((v, c) => Math.round(v + (TO[c] - v) * k)).join(" ")})`;
        });
        raf = now === goal ? 0 : requestAnimationFrame(step);
        if (!raf) last = 0;
      };
      const wake = () => { if (!raf) raf = requestAnimationFrame(step); };
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) addEventListener("scroll", wake, { passive: true });
        else window.removeEventListener("scroll", wake);
        wake();
      }).observe(bio);
    };
    if (bio.classList.contains("is-built")) focus();
    else {
      const mo = new MutationObserver(() => { if (bio.classList.contains("is-built")) { mo.disconnect(); focus(); } });
      mo.observe(bio, { attributes: true, attributeFilter: ["class"] });
    }
  }
}
