import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { smoothScroll as makeScroll } from "./scroll.js";

import { root, TOUCH, LITE, $, $$ } from "./util.js";
export * from "./util.js";

gsap.registerPlugin(SplitText);
export { gsap, SplitText };

/* ---------- smooth scroll: Lenis, with its own frame loop that rests when the page is still ---------- */
export let lenis = null;
export function smoothScroll() {
  lenis = makeScroll();
  return lenis;
}

/* ---------- easing ---------- */
/* "on twos": hand-drawn animation holds every drawing for two frames, about 12 a second */
export const onTwos = (ease, duration, fps = 12) => {
  const f = gsap.parseEase(ease), n = Math.max(2, Math.round(duration * fps));
  return (t) => (t >= 1 ? 1 : f(Math.floor(t * n) / n));
};

/* ---------- reveal on scroll ---------- */
const CLEAR = "transform,opacity,clipPath,filter,boxShadow,transition,transformOrigin,willChange";
/* every reveal ends by handing the element back to the stylesheet, so hover states keep working */
export const release = (el, extra) => () => { gsap.set(el, { clearProps: CLEAR }); if (extra) extra(); };

const SPLITTABLE = ".h-xl, .h-lg, .h-md, .lead, .body, .about-big, h3";
export const canSplit = (el) => el.matches(SPLITTABLE);
export const isHeading = (el) => el.matches(".h-xl, .h-lg");

export function reveals({ step, max = 900, enter }) {
  const items = $$("[data-b]");
  items.forEach((el, i) => (el.__i = i));
  const pending = new Set();
  let timer = 0;
  const flush = () => {
    const batch = [...pending].sort((a, b) => a.__i - b.__i);
    pending.clear();
    batch.forEach((el, k) => {
      if (el.classList.contains("is-built")) return;
      el.classList.add("is-built");
      try { enter(el, Math.min(k * step, max) / 1000); } catch (e) { gsap.set(el, { clearProps: CLEAR }); }
    });
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { pending.add(e.target); io.unobserve(e.target); } });
    clearTimeout(timer);
    timer = setTimeout(flush, 20);
  }, { rootMargin: "0px 0px -7% 0px" });
  items.forEach((el) => io.observe(el));
}

/* ---------- React islands: always in new, empty, decorative nodes ---------- */
export async function island(host, render) {
  const [{ createElement }, { createRoot }] = await Promise.all([import("react"), import("react-dom/client")]);
  createRoot(host, { onUncaughtError: () => host.remove() }).render(render(createElement));
}
