import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger, SplitText);
export { gsap, ScrollTrigger, SplitText };

export const root = document.documentElement;
export const TOUCH = matchMedia("(pointer: coarse)").matches;
export const LITE = root.classList.contains("lite");
export const $ = (s, c = document) => c.querySelector(s);
export const $$ = (s, c = document) => [...c.querySelectorAll(s)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- smooth scroll: Lenis, driven by the GSAP ticker (the only driver) ---------- */
export let lenis = null;
export function smoothScroll(options = {}) {
  lenis = new Lenis({ autoRaf: false, lerp: 0.115, anchors: true, stopInertiaOnNavigate: true, ...options });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  addEventListener("popstate", () => lenis.reset());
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

/* ---------- press: squash on the way down, stretch and settle on release ---------- */
/* uses the standalone `scale` property, so it never fights hover transforms */
export function pressable(selector, { squash = "1.05 0.88", out = 620 } = {}) {
  const SPRING = "linear(0, 0.42 9%, 1.12 21%, 1.22 27%, 1.06 41%, 0.95 52%, 0.99 66%, 1.015 77%, 1)";
  addEventListener("pointerdown", (e) => {
    const el = e.target.closest && e.target.closest(selector);
    if (!el || e.button) return;
    const down = el.animate([{ scale: "1 1" }, { scale: squash }], { duration: 90, easing: "cubic-bezier(.3,0,.2,1)", fill: "forwards" });
    const up = () => {
      removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
      el.animate([{ scale: squash }, { scale: "1 1" }], { duration: out, easing: SPRING });
      down.cancel();
    };
    addEventListener("pointerup", up); addEventListener("pointercancel", up);
  }, { passive: true });
}

/* ---------- React islands: always in new, empty, decorative nodes ---------- */
export async function island(host, render) {
  const [{ createElement }, { createRoot }] = await Promise.all([import("react"), import("react-dom/client")]);
  createRoot(host, { onUncaughtError: () => host.remove() }).render(render(createElement));
}
export function layer(cls, parent = document.body, where = "append") {
  const d = document.createElement("div");
  d.className = cls;
  d.setAttribute("aria-hidden", "true");
  parent[where](d);
  return d;
}
