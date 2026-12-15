/* Entry for the motion layer. Claims the page only when motion is wanted, then loads
   the one chunk the current style needs. If anything fails to load, styles.js takes
   back over with its plain CSS reveals, so content is never left hidden. */
const root = document.documentElement;
const style = root.dataset.style || "studio";
const active =
  !window.__pkMotion &&
  root.classList.contains("lb") && // not ?final, not a bot (set by the inline head script)
  !matchMedia("(prefers-reduced-motion: reduce)").matches;

if (active) {
  const claim = (window.__pkMotion = { style, fallback: null });
  root.classList.add("mx");
  const giveUp = (err) => {
    console.warn("motion layer unavailable, using CSS reveals", err);
    root.classList.remove("mx");
    window.__pkMotion = null;
    if (claim.fallback) claim.fallback();
  };
  const load = { studio: () => import("./studio.js"), sketch: () => import("./sketch.js"), brutal: () => import("./brutal.js") }[style];
  const chunk = load();
  chunk.catch(() => {});
  // styles.js runs after this file; wait for it so fonts, the dock and the switch screen are ready
  const ready = () => Promise.all([chunk, window.__pkFonts, window.__pkSwitched]).then(([m]) => m.default()).catch(giveUp);
  if (document.readyState === "complete") ready();
  else document.addEventListener("DOMContentLoaded", ready, { once: true });
}
