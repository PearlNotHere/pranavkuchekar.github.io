/* Small helpers with no dependencies, so Studio never has to load GSAP or React. */
export const root = document.documentElement;
export const TOUCH = matchMedia("(pointer: coarse)").matches;
export const LITE = root.classList.contains("lite");
export const $ = (s, c = document) => c.querySelector(s);
export const $$ = (s, c = document) => [...c.querySelectorAll(s)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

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

export function layer(cls, parent = document.body, where = "append") {
  const d = document.createElement("div");
  d.className = cls;
  d.setAttribute("aria-hidden", "true");
  parent[where](d);
  return d;
}
